import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { prisma } from '../config/db';
import { createAuditLog } from '../utils/audit';
import { end as endSubscription } from './subscriptionService';
import { purgeForUser as purgeVerifications } from './verificationService';

/**
 * Admin deactivation and reactivation of an account, each with a reason (Phase 5E E8.3; owner 2026-11-10: "add a deactivate
 * account and a reason for deactivation and reactivation"). Record: docs/decisions/admin-lockers-revamp.md.
 *
 * Owner's policy, 2026-11-10: a deactivated account cannot sign in (login, refresh, existing access tokens, sockets and its
 * kiosk codes are refused); its listings on sale are hidden (browse, item page, buying) and come back on reactivation; its open
 * orders finish (a buyer still collects from a deactivated seller's locker; a deactivated buyer's code stops working, so the
 * hold or the return runs out as usual); its wallet is frozen and kept (still owed on /money; an admin can still send a cashout).
 */

export const DEACTIVATED_CODE = 'ACCOUNT_DEACTIVATED';
export const DEACTIVATED_MESSAGE =
  'This account has been deactivated by UniThrift. Contact UniThrift support to ask for a review.';

const err = (status: number, message: string, code?: string) => Object.assign(new Error(message), { status, ...(code ? { code } : {}) });

export const deactivatedError = () => err(403, DEACTIVATED_MESSAGE, DEACTIVATED_CODE);

/**
 * Owner 2026-12-01 ("temporarily deactivate or ban a user account for a specified duration ... automatically reactivate the
 * account once the selected deactivation period expires"): the lengths an admin may pick, in hours. Absent = until an admin
 * reactivates it (the original behaviour).
 */
export const BAN_HOURS = [24, 24 * 7, 24 * 30, 24 * 365] as const;

/**
 * Lifts temporary deactivations whose time is up: the same change as an admin's reactivation (fields cleared, a REACTIVATE row
 * in the account's history), recorded as by the admin who set it. Conditional per row, so two callers lift it once. Runs every
 * five minutes (cron) and for one account whenever it is checked (isDeactivated, login, refresh), so a user whose ban ended is
 * never refused while waiting for the sweep. Returns the ids lifted.
 */
export async function liftExpiredBans(now = new Date(), onlyUserId?: string) {
  const due = await prisma.user.findMany({
    where: { deactivatedAt: { not: null }, deactivatedUntil: { not: null, lte: now }, deletedAt: null, ...(onlyUserId ? { id: onlyUserId } : {}) },
    select: { id: true, deactivatedBy: true, deactivatedUntil: true },
  });
  const lifted: string[] = [];
  for (const u of due) {
    const ok = await prisma.$transaction(async (tx) => {
      const done = await tx.user.updateMany({
        where: { id: u.id, deactivatedAt: { not: null }, deactivatedUntil: { not: null, lte: now } },
        data: { deactivatedAt: null, deactivationReason: null, deactivatedBy: null, deactivatedUntil: null },
      });
      if (done.count === 0) return false;
      const reason = 'The temporary deactivation ended; the account was reactivated automatically.';
      if (u.deactivatedBy) await tx.accountStatusChange.create({ data: { userId: u.id, action: 'REACTIVATE', reason, adminId: u.deactivatedBy } });
      await createAuditLog('ADMIN', 'SYSTEM', `user:${u.id}`, 'ACCOUNT_REACTIVATED_AUTOMATICALLY', { until: u.deactivatedUntil });
      return true;
    });
    if (ok) lifted.push(u.id);
  }
  return lifted;
}

export async function isDeactivated(userId: string): Promise<boolean> {
  const u = await prisma.user.findUnique({ where: { id: userId }, select: { deactivatedAt: true, deactivatedUntil: true } });
  if (!u?.deactivatedAt) return false;
  // A temporary deactivation whose time is up is lifted here, not refused until the next sweep.
  if (u.deactivatedUntil && u.deactivatedUntil <= new Date()) return !(await liftExpiredBans(new Date(), userId)).length;
  return true;
}

export async function assertActive(userId: string) {
  if (await isDeactivated(userId)) throw deactivatedError();
}

function cleanReason(reason: unknown) {
  const r = typeof reason === 'string' ? reason.trim() : '';
  if (r.length < 5 || r.length > 500) throw err(400, 'A reason of 5 to 500 characters is required');
  return r;
}

export async function deactivate(userId: string, adminId: string, rawReason: unknown, rawHours?: unknown) {
  const reason = cleanReason(rawReason);
  // Owner 2026-12-01: optional length; anything other than the listed lengths is refused rather than guessed.
  let until: Date | null = null;
  if (rawHours !== undefined && rawHours !== null && rawHours !== '') {
    const hours = Number(rawHours);
    if (!BAN_HOURS.includes(hours as (typeof BAN_HOURS)[number])) throw err(400, 'durationHours must be one of 24, 168, 720 or 8760');
    until = new Date(Date.now() + hours * 60 * 60 * 1000);
  }
  if (userId === adminId) throw err(409, 'You cannot deactivate your own account');
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { id: true, role: true, deactivatedAt: true } });
  if (!user) throw err(404, 'User not found');
  if (user.deactivatedAt) throw err(409, 'This account is already deactivated');

  return prisma.$transaction(async (tx) => {
    if (user.role === 'ADMIN') {
      const activeAdmins = await tx.user.count({ where: { role: 'ADMIN', deactivatedAt: null } });
      if (activeAdmins <= 1) throw err(409, 'The last active admin cannot be deactivated');
    }
    // Conditional: two admins deactivating at once write one change.
    const done = await tx.user.updateMany({
      where: { id: userId, deactivatedAt: null },
      data: { deactivatedAt: new Date(), deactivationReason: reason, deactivatedBy: adminId, deactivatedUntil: until },
    });
    if (done.count === 0) throw err(409, 'This account is already deactivated');
    const change = await tx.accountStatusChange.create({ data: { userId, action: 'DEACTIVATE', reason, adminId } });
    // Signed out everywhere: no refresh token survives (its access tokens are refused by authenticate).
    await tx.refreshToken.deleteMany({ where: { userId } });
    await createAuditLog('ADMIN', adminId, `user:${userId}`, 'ACCOUNT_DEACTIVATED', { reason, changeId: change.id, until });
    return { ...change, until };
  });
}

export async function reactivate(userId: string, adminId: string, rawReason: unknown) {
  const reason = cleanReason(rawReason);
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { id: true, deactivatedAt: true } });
  if (!user) throw err(404, 'User not found');
  if (!user.deactivatedAt) throw err(409, 'This account is not deactivated');
  return prisma.$transaction(async (tx) => {
    const done = await tx.user.updateMany({
      where: { id: userId, deactivatedAt: { not: null } },
      data: { deactivatedAt: null, deactivationReason: null, deactivatedBy: null, deactivatedUntil: null },
    });
    if (done.count === 0) throw err(409, 'This account is not deactivated');
    const change = await tx.accountStatusChange.create({ data: { userId, action: 'REACTIVATE', reason, adminId } });
    await createAuditLog('ADMIN', adminId, `user:${userId}`, 'ACCOUNT_REACTIVATED', { reason, changeId: change.id });
    return change;
  });
}

/**
 * Complete deletion (owner 2026-11-10: "also add a complete deletion of an account"; policy chosen the same day):
 * - Only a DEACTIVATED account, with its wallet at zero, no open order (HELD / REFUND_REQUESTED either side) and no listing on
 *   sale (ACTIVE / PENDING: physical items in a locker need a person first); the admin gives a reason and types the account's
 *   email exactly.
 * - No money history at all (no items, orders, refunds, reviews, wallet entries, cashouts, payments, proofs, penalties, and no
 *   status changes made as an admin): the account is REMOVED, every row (the rest cascades).
 * - Otherwise the person is ERASED and the books kept: name "Deleted user", a unique dead email (the real one can register
 *   again), an unusable password, no photo; sessions, wishlist, notifications, chats and blocks deleted; rentals ended; drafts
 *   removed. Orders, refunds, wallet and payout rows stay, so the other party's history and /money still balance.
 * Either way the audit log keeps ACCOUNT_DELETED with the reason and the mode (no email, no name).
 */
export async function deleteAccount(userId: string, adminId: string, rawReason: unknown, confirmEmail: unknown) {
  const reason = cleanReason(rawReason);
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user || user.deletedAt) throw err(404, 'User not found');
  if (typeof confirmEmail !== 'string' || confirmEmail.trim().toLowerCase() !== user.email.toLowerCase()) {
    throw err(400, "Type the account's email exactly to confirm");
  }
  if (!user.deactivatedAt) throw err(409, 'Deactivate the account before deleting it');
  if (Number(user.walletBalance) !== 0) throw err(409, 'The wallet still holds money: send it as a cashout first');
  const [openOrders, onSale] = await Promise.all([
    prisma.order.count({ where: { OR: [{ buyerId: userId }, { sellerId: userId }], status: { in: ['HELD', 'REFUND_REQUESTED'] } } }),
    prisma.item.count({ where: { sellerId: userId, status: { in: ['ACTIVE', 'PENDING'] } } }),
  ]);
  if (openOrders > 0) throw err(409, `${openOrders} open order(s) must finish first`);
  if (onSale > 0) throw err(409, `${onSale} listing(s) are still on sale: remove them (and return the items) first`);

  const history = await Promise.all([
    prisma.item.count({ where: { sellerId: userId } }),
    prisma.order.count({ where: { OR: [{ buyerId: userId }, { sellerId: userId }] } }),
    prisma.refund.count({ where: { OR: [{ buyerId: userId }, { sellerId: userId }] } }),
    prisma.review.count({ where: { OR: [{ reviewerId: userId }, { sellerId: userId }] } }),
    prisma.walletTransaction.count({ where: { userId } }),
    prisma.cashoutRequest.count({ where: { userId } }),
    prisma.paymongoPayment.count({ where: { userId } }),
    prisma.paymentProof.count({ where: { userId } }),
    prisma.penalty.count({ where: { userId } }),
    prisma.accountStatusChange.count({ where: { adminId: userId } }),
  ]);
  const hasHistory = history.some((n) => n > 0);

  // Either way the student-ID photos (personal data, E11.5) and their requests go, files included: they are not money history.
  await purgeVerifications(userId);

  if (!hasHistory) {
    await prisma.user.delete({ where: { id: userId } });
    await createAuditLog('ADMIN', adminId, `user:${userId}`, 'ACCOUNT_DELETED', { mode: 'removed', reason });
    return { mode: 'removed' as const };
  }

  const subs = await prisma.lockerSubscription.findMany({ where: { userId, status: { not: 'ENDED' } }, select: { id: true } });
  for (const s of subs) await endSubscription(s.id, adminId, true);
  const unusable = await bcrypt.hash(crypto.randomBytes(32).toString('hex'), 10);
  await prisma.$transaction(async (tx) => {
    const threads = await tx.chatThread.findMany({ where: { OR: [{ buyerId: userId }, { sellerId: userId }] }, select: { id: true } });
    await tx.chatMessage.deleteMany({ where: { OR: [{ senderId: userId }, { threadId: { in: threads.map((t) => t.id) } }] } });
    await tx.chatThread.deleteMany({ where: { id: { in: threads.map((t) => t.id) } } });
    await tx.chatBlock.deleteMany({ where: { OR: [{ blockerId: userId }, { blockedId: userId }] } });
    await tx.refreshToken.deleteMany({ where: { userId } });
    await tx.wishlist.deleteMany({ where: { userId } });
    await tx.notification.deleteMany({ where: { userId } });
    await tx.item.updateMany({ where: { sellerId: userId, status: 'DRAFT' }, data: { status: 'REMOVED' } });
    await tx.user.update({
      where: { id: userId },
      data: {
        email: `deleted-${userId}@deleted.invalid`,
        fullName: 'Deleted user',
        passwordHash: unusable,
        avatarUrl: null,
        isVerified: false,
        deactivationReason: null,
        chatMutedUntil: null,
        deletedAt: new Date(),
      },
    });
    await tx.accountStatusChange.create({ data: { userId, action: 'DELETE', reason, adminId } });
  });
  await createAuditLog('ADMIN', adminId, `user:${userId}`, 'ACCOUNT_DELETED', { mode: 'erased', reason });
  return { mode: 'erased' as const };
}

/** What stays open when an account is deactivated, for the admin's dialog (the policy keeps all of it running). */
export async function openAtDeactivation(userId: string) {
  const [orders, listings, user] = await Promise.all([
    prisma.order.count({ where: { OR: [{ buyerId: userId }, { sellerId: userId }], status: { in: ['HELD', 'REFUND_REQUESTED'] } } }),
    prisma.item.count({ where: { sellerId: userId, status: 'ACTIVE' } }),
    prisma.user.findUnique({ where: { id: userId }, select: { walletBalance: true } }),
  ]);
  return { openOrders: orders, listingsOnSale: listings, walletBalance: user ? Number(user.walletBalance) : 0 };
}

export function statusHistory(userId: string) {
  return prisma.accountStatusChange.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
    take: 50,
    select: { id: true, action: true, reason: true, createdAt: true, admin: { select: { id: true, fullName: true, email: true } } },
  });
}
