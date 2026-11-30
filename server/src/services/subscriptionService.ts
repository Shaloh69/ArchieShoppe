import { OrderStatus, Prisma } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../config/db';
import { createAuditLog } from '../utils/audit';
import { broadcastToAdmins } from '../ws/broadcaster';
import { debitWalletInTx } from './walletService';
import { assertNotOnHold } from './penaltyService';
import { droppedOff, endListingRental, notifyAwaiting } from './collectionService';
import { notify } from './notificationService';

/**
 * Locker subscriptions (Phase 5E E2, docs/decisions/locker-subscriptions.md): a locker rented by a user for a plan's duration,
 * independent of any one listing. A user can hold several; a listing can reuse one (no charge) or replace the listing in it.
 * One ACTIVE subscription per locker is a database guarantee: `activeSlotId` (UNIQUE) equals `slotId` while ACTIVE, NULL after.
 */

const DAY = 86_400_000;
const err = (status: number, message: string) => Object.assign(new Error(message), { status });

// autoRenew (additive, owner 2026-12-01): omitted = true, a new rental renews itself from the wallet.
export const rentSchema = z.object({ planId: z.string().min(1), autoRenew: z.boolean().optional() });
export const extendSchema = z.object({ days: z.number().int().min(1).max(365) });

const withLocker = {
  plan: { select: { id: true, planKey: true, name: true, durationDays: true, price: true } },
  items: {
    where: { slotId: { not: null } },
    select: { id: true, title: true, status: true, imageUrl: true, price: true, slotId: true },
  },
} as const;

/** Days left, rounded up; 0 once ended. */
export function daysLeft(endsAt: Date, now = new Date()) {
  return Math.max(0, Math.ceil((endsAt.getTime() - now.getTime()) / DAY));
}

function shape<T extends { endsAt: Date; status: string }>(s: T) {
  return { ...s, daysLeft: s.status === 'ACTIVE' ? daysLeft(s.endsAt) : 0 };
}

/** Orders that still need the item's locker: a sale not yet collected, or a refund whose item is coming back to it. */
const OPEN_ORDER: OrderStatus[] = ['HELD', 'REFUND_REQUESTED'];

const lostRace = (e: unknown) =>
  e instanceof Prisma.PrismaClientKnownRequestError && (e.code === 'P2002' || e.code === 'P2034');

/** A free locker: EMPTY, holding no listing, and no ACTIVE subscription on it. */
async function freeSlot(exclude: string[] = []) {
  const taken = await prisma.lockerSubscription.findMany({ where: { status: 'ACTIVE' }, select: { slotId: true } });
  return prisma.lockerSlot.findFirst({
    where: {
      status: 'EMPTY',
      currentItem: null,
      slotId: { notIn: [...taken.map((t) => t.slotId), ...exclude] },
    },
    orderBy: { slotId: 'asc' },
  });
}

/**
 * Creates an ACTIVE subscription on a free locker, charging the plan in the same transaction (`tx` from the caller when the
 * subscription is part of a bigger write, e.g. an old-style listing). Retries the next locker when another request took this one
 * between the lookup and the insert (the unique activeSlotId), its debit rolled back with it.
 */
export async function rentLocker(userId: string, planId: string, autoRenew = true) {
  // Phase 5E E3 (+ 2026-11-15: an unpaid penalty or an unverified ID too): an account on hold cannot rent a locker.
  await assertNotOnHold(userId);
  const plan = await prisma.lockerSubscriptionPlan.findUnique({ where: { id: planId } });
  if (!plan) throw err(404, 'Subscription plan not found');
  const price = plan.price.toNumber();
  const tried: string[] = [];

  for (let attempt = 1; ; attempt++) {
    const slot = await freeSlot(tried);
    if (!slot) throw err(503, 'No locker slots available');
    const now = new Date();
    try {
      const sub = await prisma.$transaction(async (tx) => {
        await debitWalletInTx(tx, userId, price, 'SLOT_RENTAL', undefined, `Locker rental: ${plan.name}, locker ${slot.slotId}`);
        return tx.lockerSubscription.create({
          data: {
            userId,
            slotId: slot.slotId,
            planId: plan.id,
            startsAt: now,
            endsAt: new Date(now.getTime() + plan.durationDays * DAY),
            status: 'ACTIVE',
            activeSlotId: slot.slotId,
            // Owner 2026-12-01: a new rental renews itself from the wallet unless the seller says otherwise.
            autoRenew,
          },
          include: withLocker,
        });
      });
      await createAuditLog('LOCKER', userId, slot.slotId, 'SUBSCRIPTION_STARTED', { subscriptionId: sub.id, plan: plan.planKey, autoRenew });
      broadcastToAdmins({ type: 'SUBSCRIPTION_UPDATE', subscriptionId: sub.id, status: 'ACTIVE' });
      return shape(sub);
    } catch (e) {
      if (lostRace(e) && attempt < 8) {
        tried.push(slot.slotId);
        continue;
      }
      throw e;
    }
  }
}

export async function mySubscriptions(userId: string) {
  const rows = await prisma.lockerSubscription.findMany({
    where: { userId },
    orderBy: [{ status: 'asc' }, { endsAt: 'desc' }],
    include: withLocker,
  });
  return rows.map(shape);
}

async function owned(id: string, userId: string) {
  const sub = await prisma.lockerSubscription.findUnique({ where: { id }, include: { plan: true } });
  if (!sub) throw err(404, 'Subscription not found');
  if (sub.userId !== userId) throw err(403, 'Access denied');
  return sub;
}

/** Moves the subscription's end date and its listings' with it (they show the date the locker is theirs until). */
async function setEnd(tx: Prisma.TransactionClient, id: string, endsAt: Date) {
  await tx.item.updateMany({ where: { lockerSubscriptionId: id, slotId: { not: null } }, data: { subscriptionEndsAt: endsAt } });
}

/**
 * Phase 5E E11.22: a renewed (or admin-extended) rental puts the listing that was waiting in it to be collected back on sale, in
 * the same locker (it never left it).
 */
async function backOnSale(tx: Prisma.TransactionClient, id: string) {
  await tx.item.updateMany({
    where: { lockerSubscriptionId: id, slotId: { not: null }, awaitingCollectionSince: { not: null }, status: 'REMOVED' },
    data: { status: 'ACTIVE', awaitingCollectionSince: null },
  });
}

/** Charges the plan again and extends from max(endsAt, now). An EXPIRED one returns to ACTIVE if its locker is still free. */
export async function renew(id: string, userId: string) {
  await assertNotOnHold(userId);
  const sub = await owned(id, userId);
  if (sub.status === 'ENDED') throw err(409, 'This subscription was ended');
  const price = sub.plan.price.toNumber();
  const from = Math.max(sub.endsAt.getTime(), Date.now());
  const endsAt = new Date(from + sub.plan.durationDays * DAY);
  try {
    const updated = await prisma.$transaction(async (tx) => {
      await debitWalletInTx(tx, userId, price, 'SLOT_RENTAL', id, `Locker renewal: ${sub.plan.name}, locker ${sub.slotId}`);
      const claimed = await tx.lockerSubscription.updateMany({
        where: { id, status: { in: ['ACTIVE', 'EXPIRED'] } },
        data: { endsAt, status: 'ACTIVE', activeSlotId: sub.slotId },
      });
      if (claimed.count === 0) throw err(409, 'This subscription was ended');
      await setEnd(tx, id, endsAt);
      await backOnSale(tx, id);
      return tx.lockerSubscription.findUniqueOrThrow({ where: { id }, include: withLocker });
    });
    await createAuditLog('LOCKER', userId, sub.slotId, 'SUBSCRIPTION_RENEWED', { subscriptionId: id, endsAt });
    return shape(updated);
  } catch (e) {
    if (lostRace(e)) throw err(409, 'Someone else rents this locker now');
    throw e;
  }
}

const peso = (n: number) => `₱${n.toFixed(2)}`;
const at = (d: Date) => d.toLocaleString('en-PH', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Manila' });

/** Sends `title`/`body` once per period (the endsAt it was sent for is kept in lowBalanceNoticeFor). */
async function noticeOncePerPeriod(sub: { id: string; userId: string; endsAt: Date }, title: string, body: string, href: string) {
  const first = await prisma.lockerSubscription.updateMany({
    where: { id: sub.id, OR: [{ lowBalanceNoticeFor: null }, { lowBalanceNoticeFor: { not: sub.endsAt } }] },
    data: { lowBalanceNoticeFor: sub.endsAt },
  });
  if (!first.count) return false;
  await notify({ userId: sub.userId, kind: 'RENTAL_ENDING', title, body, href });
  return true;
}

/**
 * Owner 2026-12-01: turn automatic renewal on or off. Off ("cancel the subscription"): no further charges; the locker stays the
 * seller's until the end of the period already paid, then expires as usual. On: the next renewal is charged at endsAt.
 */
export async function setAutoRenew(id: string, userId: string, on: unknown) {
  if (typeof on !== 'boolean') throw err(400, 'autoRenew (boolean) is required');
  const sub = await owned(id, userId);
  if (sub.status !== 'ACTIVE') throw err(409, 'Only an active rental can renew automatically');
  if (on) await assertNotOnHold(userId);
  await prisma.lockerSubscription.update({ where: { id }, data: { autoRenew: on, ...(on ? {} : { lowBalanceNoticeFor: null }) } });
  await createAuditLog('LOCKER', userId, sub.slotId, on ? 'AUTO_RENEW_ON' : 'AUTO_RENEW_OFF', { subscriptionId: id, endsAt: sub.endsAt });
  return shape(await prisma.lockerSubscription.findUniqueOrThrow({ where: { id }, include: withLocker }));
}

/**
 * Owner 2026-12-01, automatic renewal (hourly cron, before expiry): every ACTIVE rental with autoRenew whose period ends within
 * the hour is charged its plan price from the wallet and extended by one period from its current end (no gap, no overlap). Never
 * charged: an account on hold, owing a penalty or not verified (the good-standing rule), or a wallet short of the price; those
 * are told why (once per period) and the rental expires at its end as before. A conditional claim on (id, endsAt) makes it once
 * per period, even against a manual renewal at the same moment. Returns the ids renewed and the ids that could not be.
 */
export async function autoRenewDue(now = new Date()) {
  const due = await prisma.lockerSubscription.findMany({
    where: { status: 'ACTIVE', autoRenew: true, endsAt: { lte: new Date(now.getTime() + 60 * 60 * 1000) } },
    include: { plan: true, user: { select: { walletBalance: true } } },
  });
  const renewed: string[] = [];
  const failed: string[] = [];
  for (const sub of due) {
    const price = sub.plan.price.toNumber();
    try {
      await assertNotOnHold(sub.userId);
    } catch (e) {
      failed.push(sub.id);
      await noticeOncePerPeriod(sub, 'Your locker did not renew', `Locker ${sub.slotId} was not renewed: ${(e as Error).message} It ends ${at(sub.endsAt)}.`, '/lockers');
      continue;
    }
    const balance = sub.user.walletBalance.toNumber();
    if (balance < price) {
      failed.push(sub.id);
      await noticeOncePerPeriod(
        sub,
        'Top up to keep your locker',
        `Locker ${sub.slotId} renews for ${peso(price)} but your wallet has ${peso(balance)}. Top up before ${at(sub.endsAt)} or the rental ends.`,
        '/wallet',
      );
      continue;
    }
    const endsAt = new Date(sub.endsAt.getTime() + sub.plan.durationDays * DAY);
    try {
      await prisma.$transaction(async (tx) => {
        const claimed = await tx.lockerSubscription.updateMany({
          where: { id: sub.id, status: 'ACTIVE', autoRenew: true, endsAt: sub.endsAt },
          data: { endsAt, lowBalanceNoticeFor: null },
        });
        if (claimed.count === 0) throw err(409, 'already renewed');
        await debitWalletInTx(tx, sub.userId, price, 'SLOT_RENTAL', sub.id, `Locker auto-renewal: ${sub.plan.name}, locker ${sub.slotId}`);
        await setEnd(tx, sub.id, endsAt);
      });
    } catch (e) {
      if ((e as { status?: number }).status === 409) continue;
      // The wallet changed between the check and the debit (the debit rolled back with the claim).
      failed.push(sub.id);
      await noticeOncePerPeriod(sub, 'Top up to keep your locker', `Locker ${sub.slotId} could not renew for ${peso(price)}: ${(e as Error).message}. It ends ${at(sub.endsAt)}.`, '/wallet');
      continue;
    }
    renewed.push(sub.id);
    await createAuditLog('LOCKER', 'SYSTEM', sub.slotId, 'SUBSCRIPTION_AUTO_RENEWED', { subscriptionId: sub.id, endsAt, price });
    broadcastToAdmins({ type: 'SUBSCRIPTION_UPDATE', subscriptionId: sub.id, status: 'ACTIVE' });
    await notify({
      userId: sub.userId,
      kind: 'RENTAL_ENDING',
      title: 'Your locker renewed',
      body: `Locker ${sub.slotId} renewed for ${peso(price)} from your wallet, until ${at(endsAt)}. Turn off automatic renewal in My lockers to stop.`,
      href: '/lockers',
    });
  }
  return { renewed, failed };
}

/**
 * Owner 2026-12-01: a day before an automatic renewal, a seller whose wallet is short of the plan price is told to top up (once
 * per period). Hourly cron.
 */
export async function lowBalanceNotices(now = new Date()) {
  const soon = await prisma.lockerSubscription.findMany({
    where: { status: 'ACTIVE', autoRenew: true, endsAt: { gt: now, lte: new Date(now.getTime() + DAY) } },
    include: { plan: true, user: { select: { walletBalance: true } } },
  });
  let sent = 0;
  for (const sub of soon) {
    const price = sub.plan.price.toNumber();
    const balance = sub.user.walletBalance.toNumber();
    if (balance >= price) continue;
    const told = await noticeOncePerPeriod(
      sub,
      'Top up to keep your locker',
      `Locker ${sub.slotId} renews ${at(sub.endsAt)} for ${peso(price)}, but your wallet has ${peso(balance)}. Top up before then or the rental ends.`,
      '/wallet',
    );
    if (told) sent++;
  }
  return sent;
}

/** Ends it early, no refund. Refused while the locker holds a listing on sale, waiting for approval or with an open order. */
export async function end(id: string, actorId: string, isAdmin = false) {
  const sub = isAdmin
    ? await prisma.lockerSubscription.findUnique({ where: { id }, include: { plan: true } })
    : await owned(id, actorId);
  if (!sub) throw err(404, 'Subscription not found');
  if (sub.status === 'ENDED') return shape(await prisma.lockerSubscription.findUniqueOrThrow({ where: { id }, include: withLocker }));
  const live = await prisma.item.count({ where: { lockerSubscriptionId: id, slotId: { not: null }, status: { in: ['DRAFT', 'ACTIVE', 'PENDING'] } } });
  if (live > 0) throw err(409, 'Take the listing in this locker off sale first');
  const ended = await prisma.$transaction(async (tx) => {
    await tx.lockerSubscription.updateMany({ where: { id, status: { not: 'ENDED' } }, data: { status: 'ENDED', endedAt: new Date(), activeSlotId: null } });
    // E11.22: a listing still waiting to be collected keeps the locker it is physically in.
    await tx.item.updateMany({ where: { lockerSubscriptionId: id, slotId: { not: null }, awaitingCollectionSince: null }, data: { slotId: null } });
    return tx.lockerSubscription.findUniqueOrThrow({ where: { id }, include: withLocker });
  });
  await createAuditLog('LOCKER', actorId, sub.slotId, 'SUBSCRIPTION_ENDED', { subscriptionId: id, byAdmin: isAdmin });
  broadcastToAdmins({ type: 'SUBSCRIPTION_UPDATE', subscriptionId: id, status: 'ENDED' });
  return shape(ended);
}

/** Admin: free extra days, no charge. */
export async function extend(id: string, adminId: string, days: number) {
  const sub = await prisma.lockerSubscription.findUnique({ where: { id } });
  if (!sub) throw err(404, 'Subscription not found');
  if (sub.status === 'ENDED') throw err(409, 'This subscription was ended');
  const endsAt = new Date(Math.max(sub.endsAt.getTime(), sub.status === 'EXPIRED' ? Date.now() : 0) + days * DAY);
  try {
    const updated = await prisma.$transaction(async (tx) => {
      await tx.lockerSubscription.update({ where: { id }, data: { endsAt, status: 'ACTIVE', activeSlotId: sub.slotId } });
      await setEnd(tx, id, endsAt);
      await backOnSale(tx, id);
      return tx.lockerSubscription.findUniqueOrThrow({ where: { id }, include: withLocker });
    });
    await createAuditLog('ADMIN', adminId, sub.slotId, 'SUBSCRIPTION_EXTENDED', { subscriptionId: id, days });
    return shape(updated);
  } catch (e) {
    if (lostRace(e)) throw err(409, 'Someone else rents this locker now');
    throw e;
  }
}

export async function adminList(filter: { userId?: string; slotId?: string; status?: string; page?: number; limit?: number }) {
  const where: Prisma.LockerSubscriptionWhereInput = {
    ...(filter.userId ? { userId: filter.userId } : {}),
    ...(filter.slotId ? { slotId: filter.slotId } : {}),
    ...(filter.status && ['ACTIVE', 'EXPIRED', 'ENDED'].includes(filter.status) ? { status: filter.status as 'ACTIVE' } : {}),
  };
  const limit = Math.min(Math.max(filter.limit ?? 50, 1), 100);
  const page = Math.max(filter.page ?? 1, 1);
  const [total, rows] = await Promise.all([
    prisma.lockerSubscription.count({ where }),
    prisma.lockerSubscription.findMany({
      where,
      orderBy: [{ status: 'asc' }, { endsAt: 'asc' }],
      skip: (page - 1) * limit,
      take: limit,
      include: { ...withLocker, user: { select: { id: true, fullName: true, email: true } } },
    }),
  ]);
  return { total, page, limit, subscriptions: rows.map(shape) };
}

/**
 * Expiry (hourly cron and POST /admin/expire-overdue): ACTIVE past endsAt → EXPIRED with the locker released; DRAFT/ACTIVE
 * listings in it come off sale (REMOVED). Phase 5E E11.22: a listing that was dropped off keeps the locker, awaiting collection
 * (collectionService.endListingRental), so the locker is never offered to another seller with the item inside; every other
 * listing leaves the locker, which goes EMPTY when nothing is left in it. A conditional claim per row.
 */
export async function expireOverdue(now = new Date()) {
  const due = await prisma.lockerSubscription.findMany({ where: { status: 'ACTIVE', endsAt: { lt: now } }, select: { id: true, slotId: true, userId: true } });
  const subscriptionIds: string[] = [];
  const awaitingItemIds: string[] = [];
  for (const s of due) {
    const done = await prisma.$transaction(async (tx) => {
      const claimed = await tx.lockerSubscription.updateMany({ where: { id: s.id, status: 'ACTIVE' }, data: { status: 'EXPIRED', activeSlotId: null } });
      if (claimed.count === 0) return null;
      const listed = await tx.item.findMany({
        where: { lockerSubscriptionId: s.id, slotId: { not: null }, status: { in: ['DRAFT', 'ACTIVE'] } },
        select: { id: true, slotId: true, status: true, sellerId: true, title: true },
      });
      const awaiting: typeof listed = [];
      for (const item of listed) {
        if ((await endListingRental(tx, { id: item.id, slotId: item.slotId!, status: item.status }, now)) === 'AWAITING') awaiting.push(item);
      }
      // PENDING (an open order) and a listing with a return under way keep the locker until that settles (the returning buyer
      // opens order.slotId, which must still be theirs to open); releaseStrandedSlots frees it afterwards. A listing awaiting
      // collection keeps it until the seller collects it or an admin clears it. Everything else leaves.
      await tx.item.updateMany({
        where: {
          lockerSubscriptionId: s.id,
          slotId: { not: null },
          status: { not: 'PENDING' },
          awaitingCollectionSince: null,
          orders: { none: { status: { in: OPEN_ORDER } } },
        },
        data: { slotId: null },
      });
      const stillHeld = await tx.item.count({ where: { lockerSubscriptionId: s.id, slotId: { not: null } } });
      if (!stillHeld) await tx.lockerSlot.updateMany({ where: { slotId: s.slotId }, data: { status: 'EMPTY' } });
      return awaiting;
    });
    if (!done) continue;
    subscriptionIds.push(s.id);
    await createAuditLog('LOCKER', 'SYSTEM', s.slotId, 'SUBSCRIPTION_EXPIRED', { subscriptionId: s.id });
    broadcastToAdmins({ type: 'SUBSCRIPTION_UPDATE', subscriptionId: s.id, status: 'EXPIRED' });
    for (const item of done) {
      awaitingItemIds.push(item.id);
      await notifyAwaiting({ ...item, slotId: item.slotId! }, now);
    }
  }
  return { subscriptionIds, awaitingItemIds };
}

/**
 * Stranded lockers (E9 follow-up, docs/decisions/locker-subscriptions.md): a listing can keep `slotId` after nothing entitles it to
 * the locker any more: a SOLD or REMOVED listing whose subscription is already EXPIRED or ENDED (the E2 backfill wrote EXPIRED rows
 * for listings past their end, which expireOverdue never revisits), a listing that kept its locker through expiry because of an
 * open order or return that has since settled, or a listing from before subscriptions whose paid period is over. Such a locker
 * was never offered again (freeSlot skips any locker holding a listing). This frees it: the listing leaves the locker (DRAFT or
 * ACTIVE come off sale as REMOVED; SOLD stays SOLD) and the locker goes EMPTY unless another ACTIVE subscription holds it.
 * Never while the listing is PENDING or has a HELD or REFUND_REQUESTED order. Hourly cron and POST /admin/expire-overdue.
 */
export async function releaseStrandedSlots(now = new Date()) {
  const stranded = await prisma.item.findMany({
    where: {
      slotId: { not: null },
      status: { not: 'PENDING' },
      // Phase 5E E11.22: the item is still inside; it leaves when collected or cleared (collectionService).
      awaitingCollectionSince: null,
      orders: { none: { status: { in: OPEN_ORDER } } },
      OR: [
        { lockerSubscription: { status: { in: ['EXPIRED', 'ENDED'] } } },
        { lockerSubscriptionId: null, subscriptionEndsAt: { lt: now } },
      ],
    },
    select: { id: true, slotId: true, status: true, title: true, sellerId: true },
  });
  const releasedItemIds: string[] = [];
  for (const item of stranded) {
    const slotId = item.slotId!;
    // Phase 5E E11.22: a listing still on sale whose rental is over, with its item dropped off, stays in the locker awaiting
    // collection instead of being released with the item inside (found by collection.spec: this ran before the legacy sweep).
    const kept =
      item.status === 'ACTIVE' &&
      (await prisma.$transaction(async (tx) => {
        if (!(await droppedOff(tx, item.id))) return false;
        const r = await tx.item.updateMany({ where: { id: item.id, slotId, status: 'ACTIVE' }, data: { status: 'REMOVED', awaitingCollectionSince: now } });
        return r.count > 0;
      }));
    if (kept) {
      await notifyAwaiting({ id: item.id, sellerId: item.sellerId, title: item.title, slotId }, now);
      continue;
    }
    const done = await prisma.$transaction(async (tx) => {
      // Conditional on the row as read: a listing that changed since (sold, given an order, moved) is left for the next run.
      const moved = await tx.item.updateMany({
        where: { id: item.id, slotId, status: item.status, awaitingCollectionSince: null, orders: { none: { status: { in: OPEN_ORDER } } } },
        data: { slotId: null, ...(item.status === 'DRAFT' || item.status === 'ACTIVE' ? { status: 'REMOVED' as const } : {}) },
      });
      if (moved.count === 0) return false;
      const rented = await tx.lockerSubscription.count({ where: { activeSlotId: slotId } });
      if (!rented) await tx.lockerSlot.updateMany({ where: { slotId }, data: { status: 'EMPTY' } });
      return true;
    });
    if (!done) continue;
    releasedItemIds.push(item.id);
    await createAuditLog('LOCKER', 'SYSTEM', slotId, 'STRANDED_SLOT_RELEASED', { itemId: item.id, itemStatus: item.status, title: item.title });
    broadcastToAdmins({ type: 'ITEM_UPDATE', itemId: item.id, status: item.status === 'SOLD' || item.status === 'REMOVED' ? item.status : 'REMOVED', reason: 'LOCKER_RELEASED' });
  }
  return { releasedItemIds };
}
