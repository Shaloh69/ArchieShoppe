import { z } from 'zod';
import { CashoutMethod, CashoutStatus, Prisma } from '@prisma/client';
import { prisma } from '../config/db';
import { createAuditLog } from '../utils/audit';
import { assertNotOnHold } from './penaltyService';

export const cashoutRequestSchema = z.object({
  amount: z.number().min(100, 'Minimum cashout is ₱100').max(50000, 'Max cashout is ₱50,000'),
  method: z.nativeEnum(CashoutMethod),
  accountNumber: z.string().min(5, 'Account number required').max(50),
  accountName: z.string().min(2, 'Account name required').max(100),
});

export async function requestCashout(
  userId: string,
  data: z.infer<typeof cashoutRequestSchema>,
) {
  // 2026-11-15: no cash-out while a penalty is unpaid, the account is on hold, or the student ID is not verified.
  await assertNotOnHold(userId);
  // Debit wallet atomically — the WHERE balance guard prevents overdrafts under concurrency
  const request = await prisma.$transaction(async (tx) => {
    const result = await tx.user.updateMany({
      where: { id: userId, walletBalance: { gte: data.amount } },
      data: { walletBalance: { decrement: data.amount } },
    });
    if (result.count === 0) {
      const exists = await tx.user.findUnique({ where: { id: userId }, select: { id: true } });
      throw Object.assign(
        new Error(exists ? 'Insufficient wallet balance' : 'User not found'),
        { status: exists ? 400 : 404 },
      );
    }
    const cashout = await tx.cashoutRequest.create({
      data: {
        userId,
        amount: data.amount,
        method: data.method,
        accountNumber: data.accountNumber,
        accountName: data.accountName,
        status: CashoutStatus.PENDING,
      },
    });
    // referenceId = the request (2026-11-11, money-returns audit): the debit was the one ledger row with no link to what it
    // paid for, while its CASHOUT_RETURN on a denial was linked.
    await tx.walletTransaction.create({
      data: {
        userId,
        type: 'CASHOUT',
        amount: data.amount,
        referenceId: cashout.id,
        description: `Cashout request via ${data.method} to ${data.accountNumber}`,
      },
    });
    return cashout;
  });

  await createAuditLog('ORDER', userId, request.id, 'CASHOUT_REQUESTED', {
    amount: data.amount,
    method: data.method,
    accountNumber: data.accountNumber,
  });

  return request;
}

/**
 * Claims a PENDING request for exactly one decision. The status check and the write are one
 * conditional UPDATE, so of two concurrent decisions only one can win.
 *
 * Fixed 2026-09-19. Both functions used to read the status, check it, and then write in a
 * separate query. Two admins (or one double-click) acting at once could both pass the check,
 * and deny+deny refunded the wallet twice, while approve+deny both marked the cashout
 * PAID (money sent by hand) and returned the funds to the wallet. Either way the user got
 * paid twice.
 */
async function claimPendingCashout(
  tx: Prisma.TransactionClient,
  requestId: string,
  status: CashoutStatus,
  adminNotes?: string,
) {
  const claimed = await tx.cashoutRequest.updateMany({
    where: { id: requestId, status: CashoutStatus.PENDING },
    data: { status, adminNotes: adminNotes ?? null, processedAt: new Date() },
  });
  if (claimed.count === 0) {
    const exists = await tx.cashoutRequest.findUnique({ where: { id: requestId }, select: { id: true } });
    throw exists
      ? Object.assign(new Error('Request is not in PENDING status'), { status: 400 })
      : Object.assign(new Error('Cashout request not found'), { status: 404 });
  }
  return tx.cashoutRequest.findUniqueOrThrow({ where: { id: requestId } });
}

export async function approveCashout(requestId: string, adminId: string, adminNotes?: string) {
  const request = await prisma.$transaction((tx) =>
    claimPendingCashout(tx, requestId, CashoutStatus.PAID, adminNotes),
  );

  const updated = await prisma.cashoutRequest.findUniqueOrThrow({
    where: { id: requestId },
    include: { user: { select: { fullName: true, email: true } } },
  });

  await createAuditLog('ADMIN', adminId, requestId, 'CASHOUT_APPROVED', {
    amount: request.amount.toNumber(),
    method: request.method,
    userId: request.userId,
  });

  return updated;
}

export async function denyCashout(requestId: string, adminId: string, adminNotes?: string) {
  // Claim and refund in ONE transaction: the refund only runs if this call won the claim.
  const request = await prisma.$transaction(async (tx) => {
    const claimed = await claimPendingCashout(tx, requestId, CashoutStatus.DENIED, adminNotes);
    await tx.user.update({
      where: { id: claimed.userId },
      data: { walletBalance: { increment: claimed.amount.toNumber() } },
    });
    await tx.walletTransaction.create({
      data: {
        userId: claimed.userId,
        type: 'CASHOUT_RETURN',
        amount: claimed.amount.toNumber(),
        referenceId: requestId,
        description: `Cashout denied — funds returned to wallet`,
      },
    });
    return claimed;
  });

  await createAuditLog('ADMIN', adminId, requestId, 'CASHOUT_DENIED', {
    amount: request.amount.toNumber(),
    userId: request.userId,
    adminNotes,
  });

  const updated = await prisma.cashoutRequest.findUnique({
    where: { id: requestId },
    include: { user: { select: { fullName: true, email: true } } },
  });
  return updated!;
}

export async function listCashoutsAdmin(params: {
  status?: string;
  page?: number;
  limit?: number;
}) {
  const page = params.page ?? 1;
  const limit = params.limit ?? 20;
  const skip = (page - 1) * limit;
  const where = params.status ? { status: params.status as CashoutStatus } : {};

  const [total, requests] = await Promise.all([
    prisma.cashoutRequest.count({ where }),
    prisma.cashoutRequest.findMany({
      where,
      orderBy: { requestedAt: 'desc' },
      skip,
      take: limit,
      include: { user: { select: { id: true, fullName: true, email: true } } },
    }),
  ]);

  return { total, page, limit, requests };
}

export async function listMyCashouts(
  userId: string,
  params: { page?: number; limit?: number },
) {
  const page = params.page ?? 1;
  const limit = params.limit ?? 10;
  const skip = (page - 1) * limit;

  const [total, requests] = await Promise.all([
    prisma.cashoutRequest.count({ where: { userId } }),
    prisma.cashoutRequest.findMany({
      where: { userId },
      orderBy: { requestedAt: 'desc' },
      skip,
      take: limit,
    }),
  ]);

  return { total, page, limit, requests };
}

/** E11.25: the requester withdraws a PENDING cashout; the debit comes back in the same transaction (the claim decides who wins against an admin). */
export async function cancelCashout(requestId: string, userId: string) {
  const row = await prisma.cashoutRequest.findUnique({ where: { id: requestId }, select: { userId: true } });
  if (!row) throw Object.assign(new Error('Cashout request not found'), { status: 404 });
  if (row.userId !== userId) throw Object.assign(new Error('Access denied'), { status: 403 });
  const request = await prisma.$transaction(async (tx) => {
    const claimed = await claimPendingCashout(tx, requestId, CashoutStatus.DENIED, 'Withdrawn by you');
    await tx.user.update({ where: { id: userId }, data: { walletBalance: { increment: claimed.amount.toNumber() } } });
    await tx.walletTransaction.create({
      data: { userId, type: 'CASHOUT_RETURN', amount: claimed.amount.toNumber(), referenceId: requestId, description: 'Cashout withdrawn: funds returned to wallet' },
    });
    return claimed;
  });
  await createAuditLog('ORDER', userId, requestId, 'CASHOUT_WITHDRAWN', { amount: request.amount.toNumber() });
  return request;
}
