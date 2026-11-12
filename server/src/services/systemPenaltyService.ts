import { prisma } from '../config/db';
import { createAuditLog } from '../utils/audit';
import { broadcastToAdmins } from '../ws/broadcaster';
import { droppedOff } from './collectionService';
import { configAmount, issue } from './penaltyService';

/**
 * The three penalties the system issues by itself (Phase 5E E11.21, docs/decisions/pickup-clock-and-collection.md; the fees are in
 * docs/decisions/penalties-and-manual-payments.md). Run by the hourly cron and by POST /api/subscriptions/admin/expire-overdue.
 * Every pass is safe to repeat: each charge is claimed by a conditional update or counted from the penalties already written.
 *
 *   NO_DROP_OFF       an approved (activated) listing nobody put anything in for 48 h: off sale, the penalty, the seller told.
 *   UNCOLLECTED_ITEM  an item left in a locker after its rental ended: one day's fee per full day, up to the cap.
 *   REPEAT_NO_SHOW    a buyer whose pickup deadline passed (order cancelled "not collected") 3 times in 30 days: on hold for review.
 */

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
export const NO_DROP_OFF_HOURS = 48;
export const NO_SHOW_WINDOW_DAYS = 30;

const log = (what: string, e: unknown) => console.error(`[system-penalty] ${what} failed`, e);

/**
 * An ACTIVE listing, approved at least 48 h ago (`activatedAt`; listings approved before the column existed have none and are never
 * charged), with no order and no drop-off evidence (a delivered seller opening or a placement photo). It comes off sale
 * (REMOVED, with the reason the seller reads), leaves the locker (which frees unless the seller still rents it) and the seller is
 * charged. Returns the listing ids charged.
 */
export async function chargeNoDropOffs(now = new Date()) {
  const cutoff = new Date(now.getTime() - NO_DROP_OFF_HOURS * HOUR);
  const due = await prisma.item.findMany({
    where: { status: 'ACTIVE', slotId: { not: null }, awaitingCollectionSince: null, activatedAt: { not: null, lt: cutoff }, orders: { none: {} } },
    select: { id: true, slotId: true, sellerId: true, title: true },
  });
  const charged: string[] = [];
  for (const item of due) {
    try {
      if (await droppedOff(prisma, item.id)) continue;
      const reason = `Not dropped off within ${NO_DROP_OFF_HOURS} hours of approval`;
      const claimed = await prisma.$transaction(async (tx) => {
        const r = await tx.item.updateMany({
          where: { id: item.id, status: 'ACTIVE', slotId: item.slotId, orders: { none: {} } },
          data: { status: 'REMOVED', slotId: null, removedReason: reason, removedAt: now },
        });
        if (r.count === 0) return false;
        const rented = await tx.lockerSubscription.count({ where: { activeSlotId: item.slotId! } });
        if (!rented) await tx.lockerSlot.updateMany({ where: { slotId: item.slotId! }, data: { status: 'EMPTY' } });
        return true;
      });
      if (!claimed) continue;
      charged.push(item.id);
      await createAuditLog('ORDER', 'SYSTEM', item.id, 'NO_DROP_OFF', { slotId: item.slotId, title: item.title });
      broadcastToAdmins({ type: 'ITEM_UPDATE', itemId: item.id, status: 'REMOVED', reason: 'NO_DROP_OFF' });
      await issue(null, {
        userId: item.sellerId,
        kind: 'NO_DROP_OFF',
        reason: `${item.title} was approved but not dropped off at the kiosk within ${NO_DROP_OFF_HOURS} hours, so it came off sale.`,
        itemId: item.id,
      });
    } catch (e) {
      log(`NO_DROP_OFF for ${item.id}`, e);
    }
  }
  return charged;
}

/**
 * A listing awaiting collection owes one day's fee for each full day since its rental ended, up to the cap (config
 * `penalty_uncollected_daily` / `_cap`). One penalty row per day so each can be waived on its own; the days already charged are
 * counted from the rows, so a pass never charges a day twice. The seller is told on the first day and when the cap is reached,
 * not every day. Stops when the item is collected or cleared. Returns how many penalty rows were issued.
 */
export async function accrueUncollectedFees(now = new Date()) {
  const [daily, cap] = await Promise.all([configAmount('penalty_uncollected_daily'), configAmount('penalty_uncollected_cap')]);
  if (daily <= 0 || cap <= 0) return 0;
  const waiting = await prisma.item.findMany({
    where: { awaitingCollectionSince: { not: null }, slotId: { not: null } },
    select: { id: true, slotId: true, sellerId: true, title: true, awaitingCollectionSince: true },
  });
  let issued = 0;
  for (const item of waiting) {
    try {
      const since = item.awaitingCollectionSince!;
      const days = Math.floor((now.getTime() - since.getTime()) / DAY);
      if (days < 1) continue;
      const rows = await prisma.penalty.findMany({ where: { itemId: item.id, kind: 'UNCOLLECTED_ITEM', createdAt: { gte: since } }, select: { amount: true } });
      let charged = rows.reduce((s, r) => s + r.amount.toNumber(), 0);
      const target = Math.min(days * daily, cap);
      let first = rows.length === 0;
      while (charged < target - 0.005) {
        const amount = Math.round(Math.min(daily, target - charged) * 100) / 100;
        charged = Math.round((charged + amount) * 100) / 100;
        const atCap = charged >= cap - 0.005;
        await issue(
          null,
          {
            userId: item.sellerId,
            kind: 'UNCOLLECTED_ITEM',
            amount,
            reason: `${item.title} is still in locker ${item.slotId} after your rental ended. Collect it at the kiosk with your seller code; ₱${daily.toFixed(2)} a day, up to ₱${cap.toFixed(2)}.`,
            itemId: item.id,
          },
          { notify: first || atCap },
        );
        first = false;
        issued++;
      }
    } catch (e) {
      log(`UNCOLLECTED_ITEM for ${item.id}`, e);
    }
  }
  return issued;
}

/**
 * A buyer with `penalty_no_show_limit` (3) orders cancelled "not collected" inside 30 days gets REPEAT_NO_SHOW: no fee, the account
 * on hold until an admin reviews it. Only no-shows after the buyer's last REPEAT_NO_SHOW count, so a lifted hold starts over.
 * Returns the buyer ids put on hold.
 */
export async function flagRepeatNoShows(now = new Date()) {
  const limit = (await configAmount('penalty_no_show_limit')) || 3;
  const since = new Date(now.getTime() - NO_SHOW_WINDOW_DAYS * DAY);
  const events = await prisma.orderEvent.findMany({
    where: { event: 'ORDER_CANCELLED', createdAt: { gte: since }, metadata: { path: '$.reason', equals: 'NOT_COLLECTED' } },
    select: { createdAt: true, order: { select: { buyerId: true } } },
  });
  const byBuyer = new Map<string, Date[]>();
  for (const e of events) byBuyer.set(e.order.buyerId, [...(byBuyer.get(e.order.buyerId) ?? []), e.createdAt]);
  const flagged: string[] = [];
  for (const [userId, times] of byBuyer) {
    if (times.length < limit) continue;
    try {
      const last = await prisma.penalty.findFirst({ where: { userId, kind: 'REPEAT_NO_SHOW' }, orderBy: { createdAt: 'desc' }, select: { createdAt: true } });
      const counted = last ? times.filter((t) => t > last.createdAt) : times;
      if (counted.length < limit) continue;
      await issue(null, {
        userId,
        kind: 'REPEAT_NO_SHOW',
        reason: `${counted.length} purchases were not picked up in time within ${NO_SHOW_WINDOW_DAYS} days.`,
      });
      flagged.push(userId);
    } catch (e) {
      log(`REPEAT_NO_SHOW for ${userId}`, e);
    }
  }
  return flagged;
}

/** One pass of all three, as the hourly cron and the admin endpoint run them. */
export async function runSystemPenalties(now = new Date()) {
  const noDropOff = await chargeNoDropOffs(now);
  const uncollected = await accrueUncollectedFees(now);
  const repeatNoShow = await flagRepeatNoShows(now);
  return { noDropOff, uncollected, repeatNoShow };
}
