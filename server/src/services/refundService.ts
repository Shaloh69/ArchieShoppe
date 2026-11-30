import { z } from 'zod';
import { REASON_KINDS, listEvidence } from './refundEvidenceService';
import { RefundStatus, OrderStatus } from '@prisma/client';
import { prisma } from '../config/db';
import { createAuditLog } from '../utils/audit';
import { creditWallet, creditWalletInTx } from './walletService';
import { completeOrder, saleSplit, settleSaleInTx } from './orderService';
import { broadcastToAdmins } from '../ws/broadcaster';
import { withoutPersonalCode } from '../utils/personalCode';
import { withoutSellerCode } from '../utils/sellerCode';
import { notify } from './notificationService';
import path from 'path';
import { env } from '../config/env';
import { MEDIA_URL_PREFIX } from '../utils/storage';

export const requestRefundSchema = z.object({
  orderId: z.string().cuid(),
  reason: z.string().min(10).max(500),
  // Phase 5E E11.1 (additive): what kind of problem it is. Omitted stays null, so older clients keep working.
  reasonKind: z.enum(REASON_KINDS).optional(),
});

// Phase 5E E11.15: clocked from the pickup (pickedUpAt) when there was one; an order not picked up yet is clocked from the purchase
// (the buyer can cancel it for free instead, E11.19).
function determineRefundPolicy(order: { holdEndsAt: Date; createdAt: Date; pickedUpAt?: Date | null }) {
  const now = Date.now();
  const created = (order.pickedUpAt ?? order.createdAt).getTime();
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
  // Rounded to the centavo here and the seller's share is what is left (2026-11-11): two separately rounded shares could add up
  // to a centavo more or less than the buyer paid.
  const buyerRefundAmount = Math.round(orderAmount * buyerRefundPct * 100) / 100;
  const sellerFeeAmount = sellerFeePct > 0 ? Math.round((orderAmount - buyerRefundAmount) * 100) / 100 : 0;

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
        reason: data.reason,
        reasonKind: data.reasonKind ?? null,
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

  // The item is back in its locker only once the buyer returned it at the kiosk (REQUESTED -> PROCESSING).
  const returned = refund.status === 'PROCESSING';
  const split = approved ? null : await saleSplit(refund.order);

  // ONE transaction (2026-11-11, the money-returns audit): the decision, the money, the order, the item and the order's timeline
  // commit together. They were separate writes, so a failure part-way left a refund APPROVED with the buyer never credited.
  await prisma.$transaction(async (tx) => {
    // Claim the refund with a conditional update (fixed 2026-10-31): two concurrent decisions both used to pass the status
    // check, and approve+approve credited the buyer twice.
    const claimed = await tx.refund.updateMany({
      where: { id: refundId, status: { in: ['REQUESTED', 'PROCESSING'] } },
      data: {
        status: newStatus as RefundStatus,
        adminNotes,
        classificationResult: (classificationResult as object) ?? undefined,
        processedAt: new Date(),
      },
    });
    if (claimed.count === 0) throw Object.assign(new Error('Refund already processed'), { status: 400 });

    const buyerAmount = refund.buyerRefundAmount.toNumber();
    const sellerAmount = refund.sellerFeeAmount.toNumber();
    await tx.orderEvent.create({
      data: {
        orderId: refund.orderId,
        event: `REFUND_${newStatus}`,
        actor: adminId,
        metadata: { refundId, returned, ...(approved ? { toBuyer: buyerAmount, toSeller: sellerAmount } : {}) },
      },
    });

    if (approved) {
      if (buyerAmount > 0)
        await creditWalletInTx(tx, refund.buyerId, buyerAmount, newStatus === 'APPROVED' ? 'REFUND' : 'PARTIAL_REFUND', refundId, `Refund for order ${refund.orderId}`);
      if (sellerAmount > 0)
        await creditWalletInTx(tx, refund.sellerId, sellerAmount, 'SELLER_PAYOUT', refundId, `Partial seller share: order ${refund.orderId}`);
      await tx.order.update({
        where: { id: refund.orderId },
        data: { status: (refund.policy === 'FULL' ? 'REFUNDED' : 'PARTIAL_REFUND') as OrderStatus },
      });
      // Owner 2026-12-01 (docs/decisions/auto-renew-timed-ban-returned-items.md): an approved refund means the item came back
      // reported damaged, so it is NOT put back on sale (until then it went straight back to ACTIVE). A single unit goes off sale
      // (DRAFT) in its locker, marked returnedDamagedAt, until the seller replaces it and makes it live, or removes the listing and
      // collects it; the seller is told (routes/refunds.ts). A stocked listing does not get the returned unit back into its stock.
      const stocked = refund.order.item.stock !== null && refund.order.item.stock !== undefined;
      if (returned) {
        // A stocked listing goes off sale the same way when the damaged unit was its last one and no other order is open (it
        // used to get the unit back and stay on sale); with units left it stays on sale and only the seller is told.
        const lastOfStock =
          stocked &&
          (refund.order.item.stock ?? 0) === 0 &&
          (await tx.order.count({ where: { itemId: refund.order.itemId, id: { not: refund.orderId }, status: { in: ['HELD', 'REFUND_REQUESTED'] } } })) === 0;
        if (!stocked || lastOfStock) {
          await tx.item.update({ where: { id: refund.order.itemId }, data: { status: 'DRAFT', returnedDamagedAt: new Date() } });
        }
      } else if (!stocked) {
        await tx.item.update({
          where: { id: refund.order.itemId },
          data: { status: 'REMOVED', removedReason: 'Refunded without being returned', removedAt: new Date(), removedById: adminId },
        });
      }
    } else {
      // Denied: the sale stands and settles exactly as a completed order does, in this same transaction
      // (docs/decisions/refund-deny-settles-sale.md).
      await settleSaleInTx(tx, refund.order, adminId, ['REFUND_REQUESTED'], { event: 'ORDER_COMPLETED', description: (t) => `Sale: ${t}` }, split!);
    }
  });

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
        _count: { select: { evidence: true } },
      },
    }),
  ]);
  // Phase 5E E11.1 (additive): each row says how many photos/videos the buyer sent.
  return { total, page, limit, refunds: refunds.map(({ _count, ...r }) => ({ ...r, evidenceCount: _count.evidence })) };
}

export async function getRefundById(refundId: string, userId: string, isAdmin: boolean) {
  const refund = await prisma.refund.findUnique({
    where: { id: refundId },
    include: {
      order: { include: { item: true, events: { orderBy: { createdAt: 'asc' } } } },
      buyer: { select: { id: true, fullName: true, email: true } },
      seller: { select: { id: true, fullName: true, email: true } },
      // Phase 5E E11.1 (additive): the buyer's photos and videos.
      evidence: { orderBy: { createdAt: 'asc' }, select: { id: true, kind: true, url: true, mimeType: true, createdAt: true, uploadedById: true } },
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

// ── The return deadline (Phase 5E E1.1, 2026-11-08) ─────────────────────────────────────────────────────────────────────

const RETURN_WINDOW_KEY = 'return_window_hours';
export const RETURN_EXPIRED_NOTE = 'Not returned in time';
/** A buyer who entered their code at the kiosk this recently is returning the item now: the deadline waits for them. */
const KIOSK_GRACE_MS = 15 * 60_000;

/** Hours a buyer has, from the refund request, to put the item back in its locker. Platform config, default 24, 1 to 168. */
export async function getReturnWindowHours(): Promise<number> {
  const row = await prisma.platformConfig.findUnique({ where: { key: RETURN_WINDOW_KEY } });
  const h = parseFloat(row?.value ?? '24');
  return isNaN(h) ? 24 : Math.max(1, Math.min(168, h));
}

/**
 * Refunds still REQUESTED (the item never came back) past the return window expire: DENIED with RETURN_EXPIRED_NOTE, the
 * sale settles as a denied refund does (completeOrder from REFUND_REQUESTED: item SOLD, the seller paid once), buyer and
 * seller notified. Run by the cron every 5 minutes and by POST /api/refunds/expire-overdue.
 *
 * The claim is a conditional update REQUESTED -> DENIED, and markItemReturned's is REQUESTED -> PROCESSING: a return
 * arriving at the same moment and this sweep cannot both win, and two sweeps cannot both settle. A refund whose buyer entered
 * the code at the kiosk in the last 15 minutes (the BUYER_KIOSK_ACCESS audit row) is skipped: they are at the locker.
 * A refund this sweep denied but did not settle (the process died between the two steps) is settled on the next run.
 * docs/decisions/return-deadline.md.
 */
export async function expireUnreturnedRefunds(now = new Date()): Promise<{ windowHours: number; refundIds: string[] }> {
  const windowHours = await getReturnWindowHours();
  const cutoff = new Date(now.getTime() - windowHours * 3600_000);
  const overdue = await prisma.refund.findMany({
    where: { status: 'REQUESTED', requestedAt: { lt: cutoff } },
    include: { order: { select: { id: true, slotId: true, item: { select: { title: true } } } } },
  });

  const refundIds: string[] = [];
  for (const refund of overdue) {
    const atKiosk = await prisma.auditLog.findFirst({
      where: {
        action: 'BUYER_KIOSK_ACCESS',
        actor: refund.buyerId,
        entity: refund.order.slotId,
        createdAt: { gt: new Date(now.getTime() - KIOSK_GRACE_MS) },
        metadata: { path: '$.orderId', equals: refund.orderId },
      },
      select: { id: true },
    });
    if (atKiosk) continue;

    const claimed = await prisma.refund.updateMany({
      where: { id: refund.id, status: 'REQUESTED' },
      data: { status: 'DENIED', adminNotes: RETURN_EXPIRED_NOTE, processedAt: now },
    });
    if (claimed.count === 0) continue; // returned, decided or swept by someone else first

    await prisma.orderEvent.create({
      data: { orderId: refund.orderId, event: 'RETURN_EXPIRED', actor: 'SYSTEM', metadata: { refundId: refund.id, windowHours } },
    });
    await settleExpired(refund.orderId);
    await createAuditLog('ORDER', 'SYSTEM', refund.id, 'REFUND_RETURN_EXPIRED', { orderId: refund.orderId, windowHours });
    broadcastToAdmins({ type: 'REFUND_UPDATE', refundId: refund.id, status: 'DENIED' });
    await notify({ userId: refund.buyerId, kind: 'REFUND_DECIDED', title: 'Your refund closed: not returned in time',
      body: `The item was not put back in its locker within ${windowHours} hours of the request, so the sale stands. Your wallet was not changed.`,
      href: `/orders/${refund.orderId}` });
    await notify({ userId: refund.sellerId, kind: 'ORDER_COMPLETED', title: 'Your sale is complete',
      body: `The buyer did not return "${refund.order.item.title}" within the return window, so the sale settled and you were paid.`,
      href: `/orders/${refund.orderId}` });
    refundIds.push(refund.id);
  }

  // Repair: denied by this sweep but never settled (a crash between the two steps).
  const unsettled = await prisma.refund.findMany({
    where: { status: 'DENIED', adminNotes: RETURN_EXPIRED_NOTE, order: { status: 'REFUND_REQUESTED' } },
    select: { orderId: true },
  });
  for (const r of unsettled) await settleExpired(r.orderId);

  return { windowHours, refundIds };
}

async function settleExpired(orderId: string) {
  try {
    await completeOrder(orderId, 'SYSTEM', ['REFUND_REQUESTED'], {
      event: 'ORDER_COMPLETED',
      description: (title) => `Sale (return window passed): ${title}`,
      source: 'CRON',
    });
  } catch (err) {
    // 400: already settled by another sweep at the same moment. Anything else is real.
    if ((err as { status?: number }).status !== 400) throw err;
  }
}

// ── The return review (Phase 5E E1.2, 2026-11-08) ───────────────────────────────────────────────────────────────────────

/** A capture's served URL: captures live under MEDIA_DIR/captures and are served at /media (local storage). */
function captureUrl(imagePath: string): string | null {
  const root = path.resolve(env.MEDIA_DIR);
  const abs = path.resolve(imagePath);
  if (!abs.startsWith(root + path.sep)) return null;
  return `${MEDIA_URL_PREFIX}/${path.relative(root, abs).split(path.sep).join('/')}`;
}

/**
 * Everything an admin needs to decide a returned item (GET /api/refunds/:id/review, admin only): the refund and its deadline,
 * the item's drop-off photo, the return photo(s) taken since the request with their comparison, the ITEM_RETURNED event, the
 * order's event trail, and the locker opening recording (null until E4). Never carries the pickup or seller code.
 * docs/decisions/return-review.md.
 */
export async function getRefundReview(refundId: string) {
  const refund = await prisma.refund.findUnique({
    where: { id: refundId },
    include: {
      order: {
        select: {
          id: true, status: true, slotId: true, amount: true, createdAt: true, itemId: true,
          item: { select: { id: true, title: true, imageUrl: true, price: true, condition: true } },
          events: { orderBy: { createdAt: 'asc' }, select: { event: true, actor: true, metadata: true, createdAt: true } },
        },
      },
      buyer: { select: { id: true, fullName: true, email: true } },
      seller: { select: { id: true, fullName: true, email: true } },
    },
  });
  if (!refund) throw Object.assign(new Error('Refund not found'), { status: 404 });

  const itemId = refund.order.itemId;
  const [dropOff, returns, windowHours] = await Promise.all([
    prisma.cameraCapture.findFirst({ where: { itemId, captureType: 'PLACEMENT' }, orderBy: { createdAt: 'desc' } }),
    prisma.cameraCapture.findMany({
      where: { itemId, captureType: 'RETURN', createdAt: { gte: refund.requestedAt } },
      orderBy: { createdAt: 'asc' },
    }),
    getReturnWindowHours(),
  ]);

  const returnedEvent = refund.order.events.find((e) => e.event === 'ITEM_RETURNED') ?? null;
  const meta = (returnedEvent?.metadata ?? {}) as { captureId?: string | null; photo?: boolean };

  return {
    refund: {
      id: refund.id,
      status: refund.status,
      policy: refund.policy,
      amount: refund.amount,
      buyerRefundAmount: refund.buyerRefundAmount,
      sellerFeeAmount: refund.sellerFeeAmount,
      adminNotes: refund.adminNotes,
      requestedAt: refund.requestedAt,
      processedAt: refund.processedAt,
      returnDeadline: new Date(refund.requestedAt.getTime() + windowHours * 3600_000),
      windowHours,
      // Phase 5E E11.1 (additive): why the buyer asked.
      reason: refund.reason,
      reasonKind: refund.reasonKind,
      // Phase 5E E11.23 (additive): the seller's answer.
      sellerResponse: refund.sellerResponse,
      sellerNote: refund.sellerNote,
      sellerRespondedAt: refund.sellerRespondedAt,
    },
    evidence: await listEvidence(refund.id),
    order: {
      id: refund.order.id,
      status: refund.order.status,
      slotId: refund.order.slotId,
      amount: refund.order.amount,
      createdAt: refund.order.createdAt,
    },
    item: refund.order.item,
    buyer: refund.buyer,
    seller: refund.seller,
    dropOffPhoto: dropOff ? { id: dropOff.id, url: captureUrl(dropOff.imagePath), createdAt: dropOff.createdAt } : null,
    returnPhotos: returns.map((c) => ({
      id: c.id,
      url: captureUrl(c.imagePath),
      createdAt: c.createdAt,
      comparison: c.classificationResult ?? null,
    })),
    comparison: refund.classificationResult ?? null,
    returned: returnedEvent
      ? { at: returnedEvent.createdAt, actor: returnedEvent.actor, photo: Boolean(meta.photo), captureId: meta.captureId ?? null }
      : null,
    events: refund.order.events.map((e) => ({ event: e.event, actor: e.actor, at: e.createdAt })),
    opening: null as null, // E4: the locker opening and its recording
  };
}
