import { Prisma, PenaltyKind } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../config/db';
import { createAuditLog } from '../utils/audit';
import { broadcastToAdmins } from '../ws/broadcaster';
import { debitWalletInTx } from './walletService';
import { attachEvidence } from './penaltyEvidenceService';
import { notify } from './notificationService';

/**
 * Penalties (Phase 5E E3, docs/decisions/penalties-and-manual-payments.md), EngiRent's model adapted to resale lockers: owed
 * until paid (wallet now, GCash proof in E6), waived only by an admin, snapshotted amounts, and a hold on the account
 * (`restrictedUntilReviewAt`, set = on hold) that only an admin's review lifts.
 */

const err = (status: number, message: string) => Object.assign(new Error(message), { status });
export const ON_HOLD = 'Your account is on hold until an admin reviews it';
const REPEAT_WINDOW_MS = 90 * 86_400_000;

export const KINDS = Object.values(PenaltyKind) as [PenaltyKind, ...PenaltyKind[]];

export const issueSchema = z.object({
  userId: z.string().min(1),
  kind: z.enum(KINDS),
  amount: z.number().positive().max(1000).optional(),
  reason: z.string().trim().min(5).max(500),
  orderId: z.string().min(1).optional(),
  itemId: z.string().min(1).optional(),
});

/** Config defaults (pesos); the owner confirms or changes them in platform_configs. */
const DEFAULTS: Record<string, number> = {
  penalty_wrong_item_fee: 50,
  penalty_wrong_item_repeat_fee: 100,
  penalty_late_return_fee: 0,
  penalty_left_open_fee: 30,
  penalty_shortfall_fee: 50,
  penalty_no_drop_off_fee: 20,
  penalty_uncollected_daily: 10,
  penalty_uncollected_cap: 100,
  penalty_no_show_limit: 3,
};

export async function configAmount(key: keyof typeof DEFAULTS | string): Promise<number> {
  const row = await prisma.platformConfig.findUnique({ where: { key } });
  const v = parseFloat(row?.value ?? '');
  return Number.isFinite(v) && v >= 0 ? v : DEFAULTS[key] ?? 0;
}

const KIND_FEE: Partial<Record<PenaltyKind, string>> = {
  LATE_RETURN: 'penalty_late_return_fee',
  LOCKER_LEFT_OPEN: 'penalty_left_open_fee',
  STOCK_SHORTFALL: 'penalty_shortfall_fee',
  NO_DROP_OFF: 'penalty_no_drop_off_fee',
  UNCOLLECTED_ITEM: 'penalty_uncollected_cap',
};

/** True while the account is on hold. */
export async function isRestricted(userId: string) {
  const u = await prisma.user.findUnique({ where: { id: userId }, select: { restrictedUntilReviewAt: true } });
  return !!u?.restrictedUntilReviewAt;
}

export const UNVERIFIED = 'Verify your student ID first: send a photo of it from your profile and an admin approves it.';
export const unpaidMessage = (owed: number) => `You have an unpaid penalty of ₱${owed.toFixed(2)}. Pay it in My penalties first.`;

/**
 * Throws 403 unless the account may transact (owner, 2026-11-15: "if a user has an active penalty they should pay it first before
 * they can list or buy or do anything; the same with needs a verified ID first"). Checked in order: on hold, an unpaid (OPEN, above
 * zero) penalty, a student ID not yet approved. Admins are exempt. Called before buying, listing, making a listing live, renting or
 * renewing a locker, and asking for a cash-out. Never before a top-up, paying a penalty, sending the ID, a pickup the buyer already
 * paid for, a return, or chat: those are how an account gets back in good standing, or what it is already owed.
 */
export async function assertNotOnHold(userId: string) {
  const u = await prisma.user.findUnique({ where: { id: userId }, select: { role: true, isVerified: true, restrictedUntilReviewAt: true } });
  if (!u || u.role === 'ADMIN') return;
  if (u.restrictedUntilReviewAt) throw err(403, ON_HOLD);
  const owed = await prisma.penalty.aggregate({ where: { userId, status: 'OPEN', amount: { gt: 0 } }, _sum: { amount: true } });
  const amount = owed._sum.amount?.toNumber() ?? 0;
  if (amount > 0) throw Object.assign(err(403, unpaidMessage(amount)), { code: 'UNPAID_PENALTY' });
  if (!u.isVerified) throw Object.assign(err(403, UNVERIFIED), { code: 'UNVERIFIED' });
}

/**
 * Issues a penalty (an admin, or the system when issuedById is null). WRONG_ITEM_RETURN escalates: a second one within 90 days
 * costs the repeat fee and puts the account on hold (EngiRent's ruling 10). The amount is snapshotted on the row.
 */
export async function issue(issuedById: string | null, data: z.infer<typeof issueSchema>, opts: { notify?: boolean } = {}) {
  const user = await prisma.user.findUnique({ where: { id: data.userId }, select: { id: true } });
  if (!user) throw err(404, 'User not found');

  let amount = data.amount ?? 0;
  let hold = false;
  if (data.kind === 'WRONG_ITEM_RETURN') {
    const earlier = await prisma.penalty.count({
      where: { userId: data.userId, kind: 'WRONG_ITEM_RETURN', status: { not: 'WAIVED' }, createdAt: { gt: new Date(Date.now() - REPEAT_WINDOW_MS) } },
    });
    hold = earlier >= 1;
    amount = data.amount ?? (await configAmount(hold ? 'penalty_wrong_item_repeat_fee' : 'penalty_wrong_item_fee'));
  } else if (data.kind === 'ADMIN_ISSUED') {
    if (!data.amount) throw err(400, 'An admin-issued penalty needs an amount');
  } else if (data.amount === undefined) {
    amount = await configAmount(KIND_FEE[data.kind] ?? '');
  }
  if (data.kind === 'REPEAT_NO_SHOW') hold = true;

  const penalty = await prisma.$transaction(async (tx) => {
    const p = await tx.penalty.create({
      data: {
        userId: data.userId,
        kind: data.kind,
        amount,
        reason: data.reason,
        orderId: data.orderId,
        itemId: data.itemId,
        issuedById,
        status: amount > 0 ? 'OPEN' : 'WAIVED',
        ...(amount > 0 ? {} : { waivedAt: new Date(), waiveNote: 'No fee for this kind (config 0): recorded only' }),
      },
    });
    if (hold) await tx.user.update({ where: { id: data.userId }, data: { restrictedUntilReviewAt: new Date() } });
    return p;
  });
  await createAuditLog('ADMIN', issuedById ?? 'SYSTEM', penalty.id, 'PENALTY_ISSUED', { userId: data.userId, kind: data.kind, amount, hold });
  broadcastToAdmins({ type: 'PENALTY_UPDATE', penaltyId: penalty.id, status: penalty.status });
  // E11.14: the person charged is told (a zero-fee kind recorded as WAIVED with no hold changed nothing for them).
  if (opts.notify !== false && (amount > 0 || hold)) {
    await notify({
      userId: data.userId,
      kind: 'PENALTY_ISSUED',
      title: amount > 0 ? `A penalty of ₱${amount.toFixed(2)} was issued` : 'Your account is on hold',
      body: `${data.reason}${amount > 0 ? ` It is ₱${amount.toFixed(2)}; you can pay it from your wallet or by GCash.` : ''}${hold ? ' Your account is on hold until an admin reviews it.' : ''}`.slice(0, 1000),
      href: '/penalties',
    });
  }
  return penalty;
}

export async function mine(userId: string) {
  const [penalties, user] = await Promise.all([
    prisma.penalty.findMany({ where: { userId }, orderBy: [{ status: 'asc' }, { createdAt: 'desc' }] }),
    prisma.user.findUnique({ where: { id: userId }, select: { restrictedUntilReviewAt: true, reviewRequestedAt: true } }),
  ]);
  const owed = penalties.filter((p) => p.status === 'OPEN').reduce((s, p) => s + p.amount.toNumber(), 0);
  // Phase 5E E6: each penalty's latest GCash proof (additive `proof`, null when none).
  const { latestByTarget } = await import('./paymentProofService');
  const proofs = penalties.length ? await latestByTarget({ penaltyIds: penalties.map((x) => x.id) }) : new Map();
  return {
    // Phase 5E E11.6 (additive): what each penalty is about (the item, the order, when the locker was opened; no clip here).
    penalties: await attachEvidence(penalties.map((x) => ({ ...x, proof: proofs.get(x.id) ?? null })), false),
    owed: Math.round(owed * 100) / 100,
    restricted: !!user?.restrictedUntilReviewAt,
    restrictedSince: user?.restrictedUntilReviewAt ?? null,
    reviewRequestedAt: user?.reviewRequestedAt ?? null,
  };
}

/** Pays an OPEN penalty from the wallet: the claim and the debit commit together, so it is paid once even under a double tap. */
export async function payFromWallet(id: string, userId: string) {
  const p = await prisma.penalty.findUnique({ where: { id } });
  if (!p) throw err(404, 'Penalty not found');
  if (p.userId !== userId) throw err(403, 'Access denied');
  // Phase 5E E6: a GCash proof is being checked for it; paying from the wallet too would pay it twice.
  if (await prisma.paymentProof.findFirst({ where: { penaltyId: id, status: 'SUBMITTED' }, select: { id: true } })) {
    throw err(409, 'Your GCash payment for this penalty is being checked');
  }
  try {
    const paid = await prisma.$transaction(async (tx) => {
      const claimed = await tx.penalty.updateMany({ where: { id, status: 'OPEN' }, data: { status: 'PAID', paidAt: new Date(), paidVia: 'WALLET' } });
      if (claimed.count === 0) throw err(409, 'This penalty is not open');
      await debitWalletInTx(tx, userId, p.amount.toNumber(), 'PENALTY', id, `Penalty: ${p.reason}`.slice(0, 190));
      return tx.penalty.findUniqueOrThrow({ where: { id } });
    });
    await createAuditLog('ORDER', userId, id, 'PENALTY_PAID', { via: 'WALLET', amount: p.amount.toNumber() });
    broadcastToAdmins({ type: 'PENALTY_UPDATE', penaltyId: id, status: 'PAID' });
    return paid;
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2034') throw err(409, 'This penalty is not open');
    throw e;
  }
}

/** An admin waives an OPEN penalty: nothing is credited (it was never paid). */
export async function waive(id: string, adminId: string, note: string) {
  const claimed = await prisma.penalty.updateMany({ where: { id, status: 'OPEN' }, data: { status: 'WAIVED', waivedAt: new Date(), waivedById: adminId, waiveNote: note } });
  if (claimed.count === 0) {
    if (!(await prisma.penalty.findUnique({ where: { id } }))) throw err(404, 'Penalty not found');
    throw err(409, 'This penalty is not open');
  }
  await createAuditLog('ADMIN', adminId, id, 'PENALTY_WAIVED', { note });
  // E11.17: waiving a penalty the person disputed is also the answer to the dispute.
  await prisma.penalty.updateMany({ where: { id, disputedAt: { not: null }, disputeDecision: null }, data: { disputeDecision: 'WAIVED', disputeNote: note.slice(0, 500), disputeDecidedAt: new Date() } });
  broadcastToAdmins({ type: 'PENALTY_UPDATE', penaltyId: id, status: 'WAIVED' });
  const waived = await prisma.penalty.findUniqueOrThrow({ where: { id } });
  await notify({
    userId: waived.userId,
    kind: 'PENALTY_DECIDED',
    title: 'A penalty was waived',
    body: `You do not owe ₱${waived.amount.toNumber().toFixed(2)} any more. ${note}`.slice(0, 1000),
    href: '/penalties',
  });
  return waived;
}

/**
 * E11.17 (docs/decisions/disputes-and-seller-answers.md): the charged person disputes ONE open penalty, once, with their side of it.
 * The admin sees it on /penalties beside the evidence and answers with uphold() or waive(); the person is told either way.
 */
export const DISPUTE_MIN = 10;
export async function dispute(userId: string, penaltyId: string, rawText: unknown) {
  const text = typeof rawText === 'string' ? rawText.trim() : '';
  if (text.length < DISPUTE_MIN || text.length > 500) throw err(400, `Tell us your side in ${DISPUTE_MIN} to 500 characters`);
  const p = await prisma.penalty.findUnique({ where: { id: penaltyId }, select: { id: true, userId: true, status: true, disputedAt: true } });
  if (!p) throw err(404, 'Penalty not found');
  if (p.userId !== userId) throw err(403, 'This penalty is not yours');
  if (p.status !== 'OPEN') throw err(409, 'Only a penalty still owed can be disputed');
  // Conditional claim: a double tap or two tabs record one dispute.
  const claimed = await prisma.penalty.updateMany({ where: { id: penaltyId, userId, status: 'OPEN', disputedAt: null }, data: { disputeText: text, disputedAt: new Date() } });
  if (claimed.count === 0) throw err(409, 'You already disputed this penalty: an admin will answer');
  await createAuditLog('ADMIN', userId, penaltyId, 'PENALTY_DISPUTED', { text });
  broadcastToAdmins({ type: 'PENALTY_UPDATE', penaltyId, status: 'DISPUTED' });
  return prisma.penalty.findUniqueOrThrow({ where: { id: penaltyId } });
}

/** The admin keeps a disputed penalty, with a reason the person reads. (Waiving it goes through waive().) */
export async function uphold(id: string, adminId: string, rawNote: unknown) {
  const note = typeof rawNote === 'string' ? rawNote.trim() : '';
  if (note.length < 3 || note.length > 500) throw err(400, 'Say why the penalty stands');
  const claimed = await prisma.penalty.updateMany({
    where: { id, status: 'OPEN', disputedAt: { not: null }, disputeDecision: null },
    data: { disputeDecision: 'UPHELD', disputeNote: note, disputeDecidedAt: new Date() },
  });
  if (claimed.count === 0) {
    const p = await prisma.penalty.findUnique({ where: { id }, select: { status: true, disputedAt: true, disputeDecision: true } });
    if (!p) throw err(404, 'Penalty not found');
    if (!p.disputedAt) throw err(409, 'This penalty was not disputed');
    throw err(409, p.disputeDecision ? 'This dispute was already answered' : 'This penalty is not open');
  }
  await createAuditLog('ADMIN', adminId, id, 'PENALTY_DISPUTE_UPHELD', { note });
  broadcastToAdmins({ type: 'PENALTY_UPDATE', penaltyId: id, status: 'UPHELD' });
  const p = await prisma.penalty.findUniqueOrThrow({ where: { id } });
  await notify({
    userId: p.userId,
    kind: 'PENALTY_DECIDED',
    title: 'Your dispute was reviewed: the penalty stands',
    body: `The penalty of ₱${p.amount.toNumber().toFixed(2)} stays. ${note}`.slice(0, 1000),
    href: '/penalties',
  });
  return p;
}

export async function requestReview(userId: string) {
  await prisma.user.update({ where: { id: userId }, data: { reviewRequestedAt: new Date() } });
  await createAuditLog('ADMIN', userId, userId, 'PENALTY_REVIEW_REQUESTED', null);
  broadcastToAdmins({ type: 'PENALTY_UPDATE', userId, status: 'REVIEW_REQUESTED' });
  return mine(userId);
}

/** An admin lifts a hold after reviewing the account. */
export async function liftHold(userId: string, adminId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { id: true } });
  if (!user) throw err(404, 'User not found');
  await prisma.user.update({ where: { id: userId }, data: { restrictedUntilReviewAt: null, reviewRequestedAt: null } });
  await createAuditLog('ADMIN', adminId, userId, 'PENALTY_HOLD_LIFTED', null);
  broadcastToAdmins({ type: 'PENALTY_UPDATE', userId, status: 'LIFTED' });
  return { ok: true };
}

export async function adminList(f: { status?: string; userId?: string; kind?: string; page?: number; limit?: number }) {
  const where: Prisma.PenaltyWhereInput = {
    ...(f.status && ['OPEN', 'PAID', 'WAIVED'].includes(f.status) ? { status: f.status as 'OPEN' } : {}),
    ...(f.userId ? { userId: f.userId } : {}),
    ...(f.kind && (KINDS as string[]).includes(f.kind) ? { kind: f.kind as PenaltyKind } : {}),
  };
  const limit = Math.min(Math.max(f.limit ?? 50, 1), 100);
  const page = Math.max(f.page ?? 1, 1);
  const [total, penalties, held] = await Promise.all([
    prisma.penalty.count({ where }),
    prisma.penalty.findMany({
      where,
      orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
      skip: (page - 1) * limit,
      take: limit,
      include: { user: { select: { id: true, fullName: true, email: true, restrictedUntilReviewAt: true, reviewRequestedAt: true } } },
    }),
    prisma.user.findMany({
      where: { restrictedUntilReviewAt: { not: null } },
      select: { id: true, fullName: true, email: true, restrictedUntilReviewAt: true, reviewRequestedAt: true },
      orderBy: { restrictedUntilReviewAt: 'asc' },
    }),
  ]);
  // Phase 5E E11.6 (additive): the item, the order and the locker opening with its recording, for the admin.
  return { total, page, limit, penalties: await attachEvidence(penalties, true), onHold: held };
}
