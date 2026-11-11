import { OrderStatus, Prisma } from '@prisma/client';
import { prisma } from '../config/db';
import { createAuditLog } from '../utils/audit';
import { broadcastToAdmins } from '../ws/broadcaster';
import { sendCommandToEsp } from '../ws/espHandler';
import { notify } from './notificationService';
import { recordOpening } from './openingService';
import { resolveEspDeviceId } from './lockerService';

/**
 * Phase 5E E11.22 (docs/decisions/pickup-clock-and-collection.md): a rental that ends with the item still inside.
 *
 * Before: the hourly job set an unsold listing REMOVED and its locker EMPTY with the seller's item still in it, so the next seller
 * could be given an occupied locker and the first seller's code no longer opened it. Now, at the end of a rental, an unsold listing
 * that was dropped off comes off sale but KEEPS its locker (`items.slotId`, so freeSlot never offers it) and is marked
 * `awaitingCollectionSince`; the seller's code still opens it to collect, which frees the locker; after COLLECT_DAYS an admin may
 * clear it to the counter with a reason. A listing never dropped off leaves its locker as before. Reminders go 3 days and 1 day
 * before a rental ends.
 */

const DAY = 86_400_000;
const err = (status: number, message: string) => Object.assign(new Error(message), { status });

/** Owner 2026-11-11 ("your recommendation"): seven days to collect after a rental ends, then an admin may clear the locker. */
export const COLLECT_DAYS = 7;

type Db = Prisma.TransactionClient | typeof prisma;

/** Orders that still need the item's locker (as subscriptionService): a sale not collected, or a return coming back to it. */
const OPEN_ORDER: OrderStatus[] = ['HELD', 'REFUND_REQUESTED'];

const when = (d: Date) =>
  d.toLocaleString('en-PH', { timeZone: 'Asia/Manila', weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

/**
 * Evidence the item is in its locker (no new hardware): a delivered SELLER opening for the listing (the seller's code opened the
 * door after approval), or its drop-off photo (a PLACEMENT capture).
 */
export async function droppedOff(db: Db, itemId: string): Promise<boolean> {
  const [opened, photographed] = await Promise.all([
    db.lockerOpening.count({ where: { itemId, role: 'SELLER', delivered: true } }),
    db.cameraCapture.count({ where: { itemId, captureType: 'PLACEMENT' } }),
  ]);
  return opened + photographed > 0;
}

/**
 * The end of a listing's rental, inside the caller's transaction. Only DRAFT or ACTIVE listings that are still in a locker. Dropped
 * off: off sale (REMOVED), the locker kept, awaiting collection from `now`. Otherwise: REMOVED only; the caller takes it out of the
 * locker by its own rule (never while an order still needs the locker). Returns what happened, or null when the row changed since
 * it was read (conditional updates).
 */
export async function endListingRental(
  tx: Prisma.TransactionClient,
  item: { id: string; slotId: string; status: string },
  now: Date,
): Promise<'AWAITING' | 'LEFT' | null> {
  const where = { id: item.id, slotId: item.slotId, status: { in: ['DRAFT', 'ACTIVE'] as ('DRAFT' | 'ACTIVE')[] } };
  if (item.status === 'ACTIVE' && (await droppedOff(tx, item.id))) {
    const r = await tx.item.updateMany({ where, data: { status: 'REMOVED', awaitingCollectionSince: now } });
    return r.count ? 'AWAITING' : null;
  }
  const r = await tx.item.updateMany({ where, data: { status: 'REMOVED' } });
  return r.count ? 'LEFT' : null;
}

/** Tells the seller their rental ended with the item inside (after the transaction that marked it). */
export async function notifyAwaiting(item: { id: string; sellerId: string; title: string; slotId: string }, since: Date) {
  const by = when(new Date(since.getTime() + COLLECT_DAYS * DAY));
  await createAuditLog('LOCKER', 'SYSTEM', item.slotId, 'AWAITING_COLLECTION', { itemId: item.id, title: item.title });
  broadcastToAdmins({ type: 'ITEM_UPDATE', itemId: item.id, status: 'REMOVED', reason: 'AWAITING_COLLECTION' });
  await notify({
    userId: item.sellerId,
    kind: 'RENTAL_ENDING',
    title: 'Your locker rental ended: collect your item',
    body: `${item.title} is off sale and still in locker ${item.slotId}. Collect it at the kiosk with your seller code by ${by}; after that an admin may take it to the counter.`,
    href: '/listings',
  });
}

/**
 * The legacy sweep (listings from before subscriptions, `subscriptionEndsAt` only; the hourly cron ran this inline). Same rule as
 * expireOverdue: dropped off → awaiting collection with the locker kept; otherwise removed and the locker freed.
 */
export async function expireLegacyListings(now = new Date()) {
  const due = await prisma.item.findMany({
    where: { subscriptionEndsAt: { lt: now }, status: { in: ['DRAFT', 'ACTIVE'] }, lockerSubscriptionId: null },
    select: { id: true, slotId: true, status: true, sellerId: true, title: true },
  });
  const awaitingItemIds: string[] = [];
  const removedItemIds: string[] = [];
  for (const item of due) {
    const outcome = await prisma.$transaction(async (tx) => {
      if (!item.slotId) {
        const r = await tx.item.updateMany({ where: { id: item.id, status: { in: ['DRAFT', 'ACTIVE'] } }, data: { status: 'REMOVED' } });
        return r.count ? ('LEFT' as const) : null;
      }
      const o = await endListingRental(tx, { id: item.id, slotId: item.slotId, status: item.status }, now);
      if (o === 'LEFT') {
        // Out of the locker unless an order still needs it (releaseStrandedSlots frees it once that settles).
        const moved = await tx.item.updateMany({ where: { id: item.id, slotId: item.slotId, orders: { none: { status: { in: OPEN_ORDER } } } }, data: { slotId: null } });
        const rented = await tx.lockerSubscription.count({ where: { activeSlotId: item.slotId } });
        if (moved.count && !rented) await tx.lockerSlot.updateMany({ where: { slotId: item.slotId }, data: { status: 'EMPTY' } });
      }
      return o;
    });
    if (!outcome) continue;
    if (outcome === 'AWAITING') {
      awaitingItemIds.push(item.id);
      await notifyAwaiting({ ...item, slotId: item.slotId! }, now);
    } else {
      removedItemIds.push(item.id);
      await createAuditLog('ORDER', 'SYSTEM', item.id, 'SUBSCRIPTION_EXPIRED', { slotId: item.slotId, title: item.title });
      broadcastToAdmins({ type: 'ITEM_UPDATE', itemId: item.id, status: 'REMOVED', reason: 'SUBSCRIPTION_EXPIRED' });
    }
  }
  return { awaitingItemIds, removedItemIds };
}

/**
 * Reminders 3 days and 1 day before an ACTIVE rental ends, to its renter, once each (deduplicated by a RENTAL_REMINDER_3D / _1D
 * audit row on the subscription). Returns how many were sent.
 */
export async function sendRentalReminders(now = new Date()) {
  let sent = 0;
  const windows: [number, string][] = [[3, 'RENTAL_REMINDER_3D'], [1, 'RENTAL_REMINDER_1D']];
  for (const [days, action] of windows) {
    const due = await prisma.lockerSubscription.findMany({
      where: { status: 'ACTIVE', endsAt: { gt: now, lte: new Date(now.getTime() + days * DAY) } },
      select: { id: true, userId: true, slotId: true, endsAt: true, items: { where: { slotId: { not: null } }, select: { title: true, status: true } } },
    });
    for (const s of due) {
      // The 1-day window is inside the 3-day one: a rental first seen with under a day left gets only the 1-day reminder.
      if (days === 3 && s.endsAt.getTime() - now.getTime() <= DAY) continue;
      const done = await prisma.auditLog.count({ where: { entity: s.id, action } });
      if (done) continue;
      // The row first: a second pass finds it and does not remind twice.
      await createAuditLog('LOCKER', 'SYSTEM', s.id, action, { slotId: s.slotId, endsAt: s.endsAt });
      const listed = s.items.find((i) => i.status === 'ACTIVE' || i.status === 'DRAFT');
      const what = listed ? `${listed.title} in locker ${s.slotId}` : `Locker ${s.slotId}`;
      await notify({
        userId: s.userId,
        kind: 'RENTAL_ENDING',
        title: days === 3 ? 'Your locker rental ends in 3 days' : 'Your locker rental ends tomorrow',
        body: `${what}: the rental ends ${when(s.endsAt)}. Renew it to keep selling, or collect your item at the kiosk with your seller code.`,
        href: '/lockers',
      });
      sent++;
    }
  }
  return sent;
}

/**
 * The seller's code at the kiosk for a listing awaiting collection: once the door really opened (`delivered`), the item is out,
 * the listing leaves the locker and the locker is free again unless the seller still rents it. Conditional: once only.
 */
export async function collectedBySeller(item: { id: string; slotId: string; sellerId: string; title: string }) {
  const freed = await prisma.$transaction(async (tx) => {
    // Not while an order still needs the locker (a stocked listing's buyer has yet to collect): the next code entry collects.
    const r = await tx.item.updateMany({
      where: { id: item.id, slotId: item.slotId, awaitingCollectionSince: { not: null }, orders: { none: { status: { in: OPEN_ORDER } } } },
      data: { awaitingCollectionSince: null, slotId: null },
    });
    if (!r.count) return false;
    const rented = await tx.lockerSubscription.count({ where: { activeSlotId: item.slotId } });
    if (!rented) await tx.lockerSlot.updateMany({ where: { slotId: item.slotId }, data: { status: 'EMPTY' } });
    return true;
  });
  if (!freed) return false;
  await createAuditLog('LOCKER', item.sellerId, item.slotId, 'COLLECTED_BY_SELLER', { itemId: item.id, title: item.title });
  broadcastToAdmins({ type: 'ITEM_UPDATE', itemId: item.id, status: 'REMOVED', reason: 'COLLECTED' });
  return true;
}

/** Listings waiting to be collected, oldest first, with whether an admin may clear them yet (admin /lockers). */
export async function awaitingCollection(now = new Date()) {
  const rows = await prisma.item.findMany({
    where: { awaitingCollectionSince: { not: null }, slotId: { not: null } },
    orderBy: { awaitingCollectionSince: 'asc' },
    select: { id: true, title: true, slotId: true, awaitingCollectionSince: true, seller: { select: { id: true, fullName: true } } },
  });
  return rows.map((r) => {
    const clearableAt = new Date(r.awaitingCollectionSince!.getTime() + COLLECT_DAYS * DAY);
    return { ...r, clearableAt, clearable: clearableAt <= now };
  });
}

/**
 * Admin: after COLLECT_DAYS, open the locker and take the item to the counter. Recorded as an ADMIN opening for the listing (filmed
 * like every opening), the reason audited, the listing out of the locker, the locker freed, the seller told. Refused before the
 * days are up (409) and for a listing not awaiting collection (404). What the counter does with it is the owner's policy (/help).
 */
export async function clearToCounter(itemId: string, adminId: string, reason: string, now = new Date()) {
  const item = await prisma.item.findUnique({
    where: { id: itemId },
    select: { id: true, title: true, slotId: true, sellerId: true, awaitingCollectionSince: true },
  });
  if (!item || !item.slotId || !item.awaitingCollectionSince) throw err(404, 'This listing is not waiting to be collected');
  const clearableAt = new Date(item.awaitingCollectionSince.getTime() + COLLECT_DAYS * DAY);
  if (clearableAt > now) throw err(409, `The seller has until ${when(clearableAt)} to collect it`);
  const slotId = item.slotId;
  const open = await prisma.order.count({ where: { itemId, status: { in: OPEN_ORDER } } });
  if (open) throw err(409, 'An order still needs this locker: settle it first');

  const espDeviceId = await resolveEspDeviceId(slotId);
  const unlocked = sendCommandToEsp(espDeviceId, { type: 'UNLOCK_SLOT', slotId });
  await recordOpening({ slotId, role: 'ADMIN', userId: adminId, itemId, delivered: unlocked });

  const cleared = await prisma.$transaction(async (tx) => {
    const r = await tx.item.updateMany({
      where: { id: itemId, slotId, awaitingCollectionSince: { not: null }, orders: { none: { status: { in: OPEN_ORDER } } } },
      data: { awaitingCollectionSince: null, slotId: null },
    });
    if (!r.count) return false;
    const rented = await tx.lockerSubscription.count({ where: { activeSlotId: slotId } });
    if (!rented) await tx.lockerSlot.updateMany({ where: { slotId }, data: { status: 'EMPTY' } });
    return true;
  });
  if (!cleared) throw err(409, 'It was collected or cleared a moment ago');

  await createAuditLog('ADMIN', adminId, slotId, 'COLLECTION_CLEARED', { itemId, title: item.title, reason, unlocked });
  broadcastToAdmins({ type: 'ITEM_UPDATE', itemId, status: 'REMOVED', reason: 'CLEARED_TO_COUNTER' });
  await notify({
    userId: item.sellerId,
    kind: 'RENTAL_ENDING',
    title: 'Your item was taken to the counter',
    body: `${item.title} was not collected from locker ${slotId} within ${COLLECT_DAYS} days of the rental ending, so an admin took it to the counter. Ask at the counter about it.`,
    href: '/listings',
  });
  return { itemId, slotId, unlocked };
}
