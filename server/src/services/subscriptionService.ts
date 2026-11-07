import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../config/db';
import { createAuditLog } from '../utils/audit';
import { broadcastToAdmins } from '../ws/broadcaster';
import { debitWalletInTx } from './walletService';
import { assertNotOnHold } from './penaltyService';

/**
 * Locker subscriptions (Phase 5E E2, docs/decisions/locker-subscriptions.md): a locker rented by a user for a plan's duration,
 * independent of any one listing. A user can hold several; a listing can reuse one (no charge) or replace the listing in it.
 * One ACTIVE subscription per locker is a database guarantee: `activeSlotId` (UNIQUE) equals `slotId` while ACTIVE, NULL after.
 */

const DAY = 86_400_000;
const err = (status: number, message: string) => Object.assign(new Error(message), { status });

export const rentSchema = z.object({ planId: z.string().min(1) });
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
export async function rentLocker(userId: string, planId: string) {
  // Phase 5E E3: an account on hold cannot rent a locker.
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
          },
          include: withLocker,
        });
      });
      await createAuditLog('LOCKER', userId, slot.slotId, 'SUBSCRIPTION_STARTED', { subscriptionId: sub.id, plan: plan.planKey });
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

/** Charges the plan again and extends from max(endsAt, now). An EXPIRED one returns to ACTIVE if its locker is still free. */
export async function renew(id: string, userId: string) {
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
      return tx.lockerSubscription.findUniqueOrThrow({ where: { id }, include: withLocker });
    });
    await createAuditLog('LOCKER', userId, sub.slotId, 'SUBSCRIPTION_RENEWED', { subscriptionId: id, endsAt });
    return shape(updated);
  } catch (e) {
    if (lostRace(e)) throw err(409, 'Someone else rents this locker now');
    throw e;
  }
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
    await tx.item.updateMany({ where: { lockerSubscriptionId: id, slotId: { not: null } }, data: { slotId: null } });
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
 * listings in it come off sale (REMOVED) and every listing leaves the locker, which goes EMPTY. A conditional claim per row.
 */
export async function expireOverdue(now = new Date()) {
  const due = await prisma.lockerSubscription.findMany({ where: { status: 'ACTIVE', endsAt: { lt: now } }, select: { id: true, slotId: true, userId: true } });
  const subscriptionIds: string[] = [];
  for (const s of due) {
    const done = await prisma.$transaction(async (tx) => {
      const claimed = await tx.lockerSubscription.updateMany({ where: { id: s.id, status: 'ACTIVE' }, data: { status: 'EXPIRED', activeSlotId: null } });
      if (claimed.count === 0) return false;
      await tx.item.updateMany({ where: { lockerSubscriptionId: s.id, slotId: { not: null }, status: { in: ['DRAFT', 'ACTIVE'] } }, data: { status: 'REMOVED' } });
      // PENDING (an open order) keeps its locker until the order settles; everything else leaves it.
      await tx.item.updateMany({ where: { lockerSubscriptionId: s.id, slotId: { not: null }, status: { not: 'PENDING' } }, data: { slotId: null } });
      const stillHeld = await tx.item.count({ where: { lockerSubscriptionId: s.id, slotId: { not: null } } });
      if (!stillHeld) await tx.lockerSlot.updateMany({ where: { slotId: s.slotId }, data: { status: 'EMPTY' } });
      return true;
    });
    if (!done) continue;
    subscriptionIds.push(s.id);
    await createAuditLog('LOCKER', 'SYSTEM', s.slotId, 'SUBSCRIPTION_EXPIRED', { subscriptionId: s.id });
    broadcastToAdmins({ type: 'SUBSCRIPTION_UPDATE', subscriptionId: s.id, status: 'EXPIRED' });
  }
  return { subscriptionIds };
}
