/**
 * Manual wallet top-ups — the live payment path while PAYMENT_MODE=MANUAL.
 *
 * Owner ruling 2026-09-19: "Change paymongo to a manual approve as of now", following the
 * flow EngiRent adopted on 2026-09-06. Real money still moves, just not through PayMongo:
 *
 *   1. The user asks to top up an amount. We record a PENDING row with a short reference
 *      code and tell them where to send the money and to put the code in the GCash note.
 *   2. They send it by GCash, out of band.
 *   3. An admin checks the GCash inbox, matches amount + reference, and approves.
 *      Approval alone credits the wallet. Nothing upstream has verified anything.
 *
 * Storage: the existing `paymongo_payments` table, with no schema change. `paymentMethod`
 * is 'manual', and `checkoutSessionId` holds the reference code. That column already means
 * "the id that identifies this payment on its rail" (a PayMongo session or intent id), and
 * its @unique constraint is exactly what a reference code needs.
 *
 * Statuses: 'pending' → 'paid' (approved) or 'rejected'. 'rejected' is deliberately not
 * PayMongo's 'failed': a person decided this, and the reports should be able to tell the
 * difference.
 */

import crypto from 'crypto';
import { z } from 'zod';
import { Prisma } from '@prisma/client';
import { prisma } from '../config/db';
import { env } from '../config/env';
import { createAuditLog } from '../utils/audit';

/** Same bounds and units (centavos) as the PayMongo top-up, so clients send one shape. */
export const manualTopUpSchema = z.object({
  amount: z
    .number()
    .int()
    .min(10000, 'Minimum top-up is ₱100')
    .max(1000000, 'Max ₱10,000 per top-up'),
});

/**
 * Open requests per user. Each one sits in an admin's queue until someone acts on it, so an
 * uncapped queue lets one account bury everyone else's real payments.
 */
const MAX_PENDING_PER_USER = 3;

// No 0/O or 1/I/L: the user types this into a GCash note and the admin reads it back.
const REF_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

function newReference(): string {
  let code = '';
  for (let i = 0; i < 6; i++) code += REF_ALPHABET[crypto.randomInt(REF_ALPHABET.length)];
  return `UT-${code}`;
}

function httpError(status: number, message: string) {
  return Object.assign(new Error(message), { status });
}

/** What the user needs in order to pay. Account details come from the gitignored .env. */
export function envPaymentOptions() {
  return {
    // Always MANUAL now; kept so existing clients that branch on it still work.
    mode: 'MANUAL' as const,
    channel: env.PAYMENT_MANUAL_CHANNEL,
    accountName: env.PAYMENT_MANUAL_ACCOUNT_NAME ?? null,
    accountNumber: env.PAYMENT_MANUAL_ACCOUNT_NUMBER ?? null,
    confirmWindow: env.PAYMENT_MANUAL_CONFIRM_WINDOW,
    minAmount: 100,
    maxAmount: 10000,
  };
}

/**
 * What the payer sees: the .env account, overridden by what an admin set in /payments (Phase 5E E6), plus the GCash QR
 * (`qrUrl`, additive). paymentProofService.options() reads the platform_configs rows.
 */
export async function paymentOptions() {
  const { options } = await import('./paymentProofService');
  return options();
}

export async function createManualTopUp(userId: string, amountInCentavos: number) {
  // Refuse rather than take a request the user cannot act on: without an account number
  // there is nowhere to send the money, and the request would only sit in the queue.
  const options = await paymentOptions();
  if (!options.accountNumber) {
    throw httpError(503, 'Top-ups are not available yet: no payment account has been configured.');
  }

  const pending = await prisma.paymongoPayment.count({
    where: { userId, paymentMethod: 'manual', status: 'pending' },
  });
  if (pending >= MAX_PENDING_PER_USER) {
    throw httpError(
      409,
      `You already have ${pending} top-ups waiting for confirmation. Please wait for those first.`,
    );
  }

  const amount = amountInCentavos / 100;

  // A reference collision is ~1 in 887 million per pair. Retry rather than assume.
  let row: Awaited<ReturnType<typeof prisma.paymongoPayment.create>> | undefined;
  for (let attempt = 0; !row; attempt++) {
    try {
      row = await prisma.paymongoPayment.create({
        data: {
          userId,
          checkoutSessionId: newReference(),
          amount,
          status: 'pending',
          paymentMethod: 'manual',
        },
      });
    } catch (err) {
      const collision =
        err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002';
      if (!collision || attempt >= 4) throw err;
    }
  }

  await createAuditLog('ORDER', userId, row.checkoutSessionId, 'TOP_UP_REQUESTED', {
    amount,
    method: 'manual',
    channel: env.PAYMENT_MANUAL_CHANNEL,
  });

  return {
    id: row.id,
    // Kept from the PayMongo response shape so existing clients still find their fields.
    checkoutSessionId: row.checkoutSessionId,
    // Explicitly null, not absent: "no checkout, by design" must be distinguishable from
    // "the field is missing because something broke". EngiRent's phone app bare-returned on
    // a null checkout URL and made Pay Now silently do nothing (their D-23).
    checkoutUrl: null,
    amount,
    paymentMode: 'MANUAL' as const,
    status: 'AWAITING_CONFIRMATION' as const,
    instructions: {
      amount,
      currency: 'PHP',
      channel: options.channel,
      accountName: options.accountName,
      accountNumber: options.accountNumber,
      confirmWindow: options.confirmWindow,
      reference: row.checkoutSessionId,
    },
  };
}

type TopUpRow = { userId: string; amount: Prisma.Decimal; checkoutSessionId: string };

async function creditInTx(tx: Prisma.TransactionClient, row: TopUpRow, via?: string) {
  await tx.user.update({
    where: { id: row.userId },
    data: { walletBalance: { increment: row.amount } },
  });
  await tx.walletTransaction.create({
    data: {
      userId: row.userId,
      type: 'TOP_UP',
      amount: row.amount,
      referenceId: row.checkoutSessionId,
      description:
        `Wallet top-up ₱${row.amount.toNumber()} via ${env.PAYMENT_MANUAL_CHANNEL}` +
        ` (confirmed by admin, ref ${row.checkoutSessionId}${via ? `, ${via}` : ''})`,
    },
  });
}

/**
 * Phase 5E E6: an accepted GCash proof credits its top-up. Same exactly-once claim as decideManualTopUp (pending → paid, and
 * the credit, inside the caller's transaction); a top-up that is no longer pending is a 409 and the caller's transaction rolls back.
 */
export async function creditTopUpInTx(tx: Prisma.TransactionClient, id: string, via: string) {
  const claimed = await tx.paymongoPayment.updateMany({
    where: { id, paymentMethod: 'manual', status: 'pending' },
    data: { status: 'paid', completedAt: new Date() },
  });
  if (claimed.count === 0) throw httpError(409, 'This top-up is no longer waiting for payment');
  await creditInTx(tx, await tx.paymongoPayment.findUniqueOrThrow({ where: { id } }), via);
}

/**
 * Approve or reject one request. Exactly-once by construction: the status flip only claims
 * a row that is still 'pending', and the wallet credit happens in the SAME database
 * transaction as that flip. A double-click, or two admins acting at once, can never credit
 * twice, and a crash can never leave a row marked paid with no money in the wallet.
 */
export async function decideManualTopUp(
  id: string,
  adminId: string,
  decision: 'approve' | 'reject',
  adminNotes?: string,
) {
  const approve = decision === 'approve';

  const row = await prisma.$transaction(async (tx) => {
    const claimed = await tx.paymongoPayment.updateMany({
      where: { id, paymentMethod: 'manual', status: 'pending' },
      data: { status: approve ? 'paid' : 'rejected', completedAt: new Date(), adminNotes: adminNotes ?? null },
    });

    if (claimed.count === 0) {
      const existing = await tx.paymongoPayment.findUnique({ where: { id } });
      if (!existing || existing.paymentMethod !== 'manual') {
        throw httpError(404, 'Top-up request not found');
      }
      const verb = existing.status === 'paid' ? 'approved' : existing.status;
      throw httpError(409, `This top-up has already been ${verb}.`);
    }

    const claimedRow = await tx.paymongoPayment.findUniqueOrThrow({ where: { id } });

    if (approve) await creditInTx(tx, claimedRow);
    // Phase 5E E6: a GCash proof waiting on this top-up is decided with it, in the same transaction.
    await tx.paymentProof.updateMany({
      where: { topUpId: id, status: 'SUBMITTED' },
      data: approve
        ? { status: 'ACCEPTED', reviewedById: adminId, reviewedAt: new Date() }
        : { status: 'REJECTED', rejectReason: adminNotes || 'The top-up was rejected', reviewedById: adminId, reviewedAt: new Date() },
    });

    return claimedRow;
  });

  await createAuditLog(
    'ADMIN',
    adminId,
    row.checkoutSessionId,
    approve ? 'TOP_UP_APPROVED' : 'TOP_UP_REJECTED',
    {
      amount: row.amount.toNumber(),
      userId: row.userId,
      adminNotes: adminNotes || null,
    },
  );

  const updated = await prisma.paymongoPayment.findUniqueOrThrow({
    where: { id },
    include: { user: { select: { id: true, fullName: true, email: true } } },
  });
  return { ...updated, reference: updated.checkoutSessionId };
}

export async function listManualTopUps(params: { status?: string; page?: number; limit?: number }) {
  const page = params.page ?? 1;
  const limit = Math.min(params.limit ?? 20, 100);
  const where = {
    paymentMethod: 'manual',
    ...(params.status ? { status: params.status } : {}),
  };

  const [total, requests, byStatus] = await Promise.all([
    prisma.paymongoPayment.count({ where }),
    prisma.paymongoPayment.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
      include: { user: { select: { id: true, fullName: true, email: true } } },
    }),
    // Counted across ALL manual requests, independent of the filter, so the summary cards
    // never show "0 approved" just because the table is filtered to pending.
    prisma.paymongoPayment.groupBy({
      by: ['status'],
      where: { paymentMethod: 'manual' },
      _count: true,
    }),
  ]);

  const counts = { pending: 0, paid: 0, rejected: 0 };
  for (const g of byStatus) {
    if (g.status in counts) counts[g.status as keyof typeof counts] = g._count;
  }

  const proofs = await latestProofs(requests.map((r) => r.id));
  return {
    total,
    page,
    limit,
    counts,
    requests: requests.map((r) => ({ ...r, reference: r.checkoutSessionId, proof: proofs.get(r.id) ?? null })),
  };
}

/** A user's own top-up requests, newest first (the shop's "Your top-up requests" list). */
export async function getPaymentHistory(userId: string, page = 1, limit = 20) {
  const skip = (page - 1) * limit;
  const [total, payments] = await Promise.all([
    prisma.paymongoPayment.count({ where: { userId } }),
    prisma.paymongoPayment.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, skip, take: limit }),
  ]);
  const proofs = await latestProofs(payments.map((p) => p.id));
  return { total, page, limit, payments: payments.map((p) => ({ ...p, proof: proofs.get(p.id) ?? null })) };
}

/** Phase 5E E6: each top-up's latest GCash proof (an additive `proof` field, null when none). */
async function latestProofs(topUpIds: string[]) {
  if (topUpIds.length === 0) return new Map();
  const { latestByTarget } = await import('./paymentProofService');
  return latestByTarget({ topUpIds });
}

/** E11.25: the payer withdraws their own pending manual top-up (and any GCash proof waiting on it). Once: the claim is conditional, so an admin approving at the same moment wins cleanly. */
export async function cancelManualTopUp(id: string, userId: string) {
  const row = await prisma.paymongoPayment.findUnique({ where: { id } });
  if (!row || row.paymentMethod !== 'manual') throw httpError(404, 'Top-up request not found');
  if (row.userId !== userId) throw httpError(403, 'Access denied');
  const done = await prisma.$transaction(async (tx) => {
    const claimed = await tx.paymongoPayment.updateMany({
      where: { id, userId, paymentMethod: 'manual', status: 'pending' },
      data: { status: 'cancelled', completedAt: new Date(), adminNotes: 'Withdrawn by you' },
    });
    if (claimed.count === 0) return false;
    await tx.paymentProof.updateMany({ where: { topUpId: id, status: 'SUBMITTED' }, data: { status: 'REJECTED', rejectReason: 'The top-up was withdrawn', reviewedAt: new Date() } });
    return true;
  });
  if (!done) throw httpError(409, `This top-up is already ${row.status === 'paid' ? 'approved' : row.status}.`);
  await createAuditLog('ORDER', userId, row.checkoutSessionId, 'TOP_UP_WITHDRAWN', { amount: row.amount.toNumber() });
  return { id, status: 'cancelled' };
}
