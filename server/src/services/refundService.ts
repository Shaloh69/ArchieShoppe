import { z } from 'zod';
import { RefundStatus, OrderStatus } from '@prisma/client';
import { prisma } from '../config/db';
import { createAuditLog } from '../utils/audit';
import { creditWallet } from './walletService';
import { completeOrder } from './orderService';
import { broadcastToAdmins } from '../ws/broadcaster';
import { withoutPersonalCode } from '../utils/personalCode';
import { withoutSellerCode } from '../utils/sellerCode';

export const requestRefundSchema = z.object({
  orderId: z.string().cuid(),
  reason: z.string().min(10).max(500),
});

function determineRefundPolicy(order: { holdEndsAt: Date; createdAt: Date }) {
  const now = Date.now();
  const created = order.createdAt.getTime();
  const hoursElapsed = (now - created) / (1000 * 60 * 60);

  if (hoursElapsed < 12) return { policy: 'FULL' as const, buyerRefundPct: 1.0, sellerFeePct: 0.0 };
  if (hoursElapsed < 24)
    return { policy: 'PARTIAL' as const, buyerRefundPct: 0.75, sellerFeePct: 0.25 };
  return { policy: 'DENY' as const, buyerRefundPct: 0.0, sellerFeePct: 1.0 };
}

export async function requestRefund(buyerId: string, data: z.infer<typeof requestRefundSchema>) {
  const order = await prisma.order.findUnique({ where: { id: data.orderId } });
  if (!order) throw Object.assign(new Error('Order not found'), { status: 404 });
  if (order.buyerId !== buyerId) throw Object.assign(new Error('Access denied'), { status: 403 });
  if (order.status !== 'HELD')
    throw Object.assign(new Error('Only HELD orders can be refunded'), { status: 400 });

  const existing = await prisma.refund.findUnique({ where: { orderId: data.orderId } });
  if (existing) throw Object.assign(new Error('Refund already requested'), { status: 409 });

  const { policy, buyerRefundPct, sellerFeePct } = determineRefundPolicy(order);
  const orderAmount = order.amount.toNumber();
  const buyerRefundAmount = orderAmount * buyerRefundPct;
  const sellerFeeAmount = orderAmount * sellerFeePct;

  // The order is claimed (HELD → REFUND_REQUESTED) in the same transaction as the refund row,
  // so an admin completing it at the same moment cannot also pay the seller (fixed
  // 2026-10-31). Past the window (policy DENY) the refund is created already denied and the
  // sale settles at once; it used to leave the order REFUND_REQUESTED, which nothing settles.
  const refund = await prisma.$transaction(async (tx) => {
    if (policy !== 'DENY') {
      const claimed = await tx.order.updateMany({
        where: { id: data.orderId, status: 'HELD' },
        data: { status: 'REFUND_REQUESTED' },
      });
      if (claimed.count === 0) {
        throw Object.assign(new Error('Only HELD orders can be refunded'), { status: 400 });
      }
    }
    return tx.refund.create({
      data: {
        orderId: data.orderId,
        buyerId,
        sellerId: order.sellerId,
        amount: orderAmount,
        policy,
        buyerRefundAmount,
        sellerFeeAmount,
        status: policy === 'DENY' ? 'DENIED' : 'REQUESTED',
      },
    });
  });
  if (policy === 'DENY') await completeOrder(data.orderId, 'SYSTEM', ['HELD']);

  await createAuditLog('ORDER', buyerId, data.orderId, 'REFUND_REQUESTED', {
    policy,
    reason: data.reason,
  });
  broadcastToAdmins({ type: 'REFUND_UPDATE', refundId: refund.id, status: refund.status });

  return refund;
}

export async function processRefund(
  refundId: string,
  adminId: string,
  approved: boolean,
  adminNotes?: string,
  classificationResult?: Record<string, unknown>,
) {
  const refund = await prisma.refund.findUnique({
    where: { id: refundId },
    include: { order: { include: { item: true } } },
  });
  if (!refund) throw Object.assign(new Error('Refund not found'), { status: 404 });
  if (refund.status !== 'REQUESTED' && refund.status !== 'PROCESSING') {
    throw Object.assign(new Error('Refund already processed'), { status: 400 });
  }

  const newStatus = approved
    ? refund.policy === 'FULL'
      ? 'APPROVED'
      : 'PARTIAL_APPROVED'
    : 'DENIED';

  // Claim the refund with a conditional update (fixed 2026-10-31): it used to be read, then
  // updated unconditionally, so two concurrent decisions both passed the check above and
  // approve+approve credited the buyer twice (the cashout queue had the same bug, fixed in
  // docs/decisions/manual-payments.md).
  const claimed = await prisma.refund.updateMany({
    where: { id: refundId, status: { in: ['REQUESTED', 'PROCESSING'] } },
    data: {
      status: newStatus as RefundStatus,
      adminNotes,
      classificationResult: (classificationResult as object) ?? undefined,
      processedAt: new Date(),
    },
  });
  if (claimed.count === 0) {
    throw Object.assign(new Error('Refund already processed'), { status: 400 });
  }

  if (approved && refund.buyerRefundAmount.toNumber() > 0) {
    await creditWallet(
      refund.buyerId,
      refund.buyerRefundAmount.toNumber(),
      newStatus === 'APPROVED' ? 'REFUND' : 'PARTIAL_REFUND',
      refundId,
      `Refund for order ${refund.orderId}`,
    );
  }

  if (approved && refund.sellerFeeAmount.toNumber() > 0) {
    await creditWallet(
      refund.sellerId,
      refund.sellerFeeAmount.toNumber(),
      'SELLER_PAYOUT',
      refundId,
      `Partial seller share: order ${refund.orderId}`,
    );
  }

  if (approved) {
    await prisma.order.update({
      where: { id: refund.orderId },
      data: { status: (refund.policy === 'FULL' ? 'REFUNDED' : 'PARTIAL_REFUND') as OrderStatus },
    });
    await prisma.item.update({ where: { id: refund.order.itemId }, data: { status: 'ACTIVE' } });
  } else {
    // Denied: the sale stands, so it settles exactly as a completed order does: item SOLD, the
    // seller paid, the commission recorded (fixed 2026-10-31). It used to set the order
    // COMPLETED and nothing else: the item stayed PENDING and the seller was never paid, since
    // the hold release only looks at HELD orders. docs/decisions/refund-deny-settles-sale.md.
    await completeOrder(refund.orderId, adminId, ['REFUND_REQUESTED']);
  }

  await createAuditLog('ORDER', adminId, refundId, `REFUND_${newStatus}`, { approved, adminNotes });
  broadcastToAdmins({ type: 'REFUND_UPDATE', refundId, status: newStatus });

  return prisma.refund.findUnique({ where: { id: refundId } });
}

/**
 * The buyer put the item back in its locker at the kiosk (2026-11-08, the return process): the refund moves REQUESTED ->
 * PROCESSING, "item returned, waiting for an admin". Until now nothing told the system the item came back; an admin decided a
 * refund with no sign it had been returned. Called by the kiosk's RETURN capture (photo) and by POST /api/orders/kiosk-return
 * (finished without a photo). Idempotent: a second call does not add a second event; a photo comparison arriving after a
 * photo-less return is still stored on the refund. Never touches money: the admin decision (processRefund) still does that.
 * docs/decisions/kiosk-return-process.md.
 */
export async function markItemReturned(
  orderId: string,
  via: { captureId?: string; classificationResult?: Record<string, unknown> } = {},
) {
  const refund = await prisma.refund.findUnique({ where: { orderId } });
  if (!refund) return null;

  const moved = await prisma.refund.updateMany({
    where: { orderId, status: 'REQUESTED' },
    data: {
      status: 'PROCESSING',
      classificationResult: (via.classificationResult as object) ?? undefined,
    },
  });

  if (moved.count === 1) {
    await prisma.orderEvent.create({
      data: {
        orderId,
        event: 'ITEM_RETURNED',
        actor: 'KIOSK',
        metadata: { captureId: via.captureId ?? null, photo: Boolean(via.captureId) },
      },
    });
    await createAuditLog('ORDER', refund.buyerId, orderId, 'ITEM_RETURNED', {
      refundId: refund.id,
      captureId: via.captureId ?? null,
    });
    broadcastToAdmins({ type: 'REFUND_UPDATE', refundId: refund.id, status: 'PROCESSING' });
  } else if (refund.status === 'PROCESSING' && via.classificationResult && !refund.classificationResult) {
    await prisma.refund.update({
      where: { id: refund.id },
      data: { classificationResult: via.classificationResult as object },
    });
  }

  return prisma.refund.findUnique({
    where: { id: refund.id },
    select: { id: true, status: true, policy: true, buyerRefundAmount: true, requestedAt: true },
  });
}

export async function getAllRefunds(page = 1, limit = 20, status?: string) {
  // "PENDING" and "APPROVED" are UI aliases — map them to the actual enum values
  let where: { status?: RefundStatus | { in: RefundStatus[] } } = {};
  if (status === 'PENDING') {
    where = { status: { in: ['REQUESTED', 'PROCESSING'] as RefundStatus[] } };
  } else if (status === 'APPROVED') {
    where = { status: { in: ['APPROVED', 'PARTIAL_APPROVED'] as RefundStatus[] } };
  } else if (status) {
    where = { status: status as RefundStatus };
  }
  const skip = (page - 1) * limit;
  const [total, refunds] = await Promise.all([
    prisma.refund.count({ where }),
    prisma.refund.findMany({
      where,
      orderBy: { requestedAt: 'desc' },
      skip,
      take: limit,
      include: {
        order: { include: { item: { select: { id: true, title: true, imageUrl: true } } } },
        buyer: { select: { id: true, fullName: true, email: true } },
        seller: { select: { id: true, fullName: true, email: true } },
      },
    }),
  ]);
  return { total, page, limit, refunds };
}

export async function getRefundById(refundId: string, userId: string, isAdmin: boolean) {
  const refund = await prisma.refund.findUnique({
    where: { id: refundId },
    include: {
      order: { include: { item: true, events: { orderBy: { createdAt: 'asc' } } } },
      buyer: { select: { id: true, fullName: true, email: true } },
      seller: { select: { id: true, fullName: true, email: true } },
    },
  });
  if (!refund) throw Object.assign(new Error('Refund not found'), { status: 404 });
  if (!isAdmin && refund.buyerId !== userId && refund.sellerId !== userId) {
    throw Object.assign(new Error('Access denied'), { status: 403 });
  }
  // The item is ACTIVE again once a refund is approved; only its seller may see its sellerCode.
  // The buyer's pickup code opens the locker for the return: never to the seller (utils/personalCode.ts).
  if (isAdmin) return refund;
  if (refund.sellerId === userId) return { ...refund, order: withoutPersonalCode(refund.order) };
  return { ...refund, order: { ...refund.order, item: withoutSellerCode(refund.order.item) } };
}
