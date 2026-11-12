import { Router, Response } from 'express';
import { OrderStatus } from '@prisma/client';
import { recordOpening } from '../services/openingService';
import { authenticate, AuthRequest } from '../middleware/auth';
import { adminOnly } from '../middleware/adminOnly';
import * as orderService from '../services/orderService';
import * as lockerService from '../services/lockerService';
import { notify } from '../services/notificationService';
import { sendCommandToEsp } from '../ws/espHandler';
import { prisma } from '../config/db';
import { markItemReturned } from '../services/refundService';

const router = Router();

// Kiosk pickup/return: buyer enters their personal code, no auth required — the code IS
// the credential at the kiosk. Mirrors POST /api/items/verify-seller-code.
router.post('/verify-personal-code', async (req, res: Response) => {
  // `open`: see verify-seller-code in items.ts (kiosk "Open locker" button, 2026-10-29).
  const { code, open } = req.body as { code?: string; open?: boolean };
  if (!code || typeof code !== 'string' || code.trim().length === 0) {
    res.status(400).json({ message: 'code is required' });
    return;
  }
  const order = await orderService.verifyPersonalCode(code.trim().toUpperCase());
  let unlocked = false;
  if (open !== false) {
    const espDeviceId = await lockerService.resolveEspDeviceId(order.slotId);
    unlocked = sendCommandToEsp(espDeviceId, { type: 'UNLOCK_SLOT', slotId: order.slotId });
    // Phase 5E E4: a pickup (HELD) or a return (REFUND_REQUESTED) opening, recorded beside the command.
    await recordOpening({
      slotId: order.slotId,
      role: order.status === 'REFUND_REQUESTED' ? 'RETURN' : 'BUYER',
      userId: order.buyerId,
      orderId: order.id,
      itemId: order.itemId,
      delivered: unlocked,
    });
    // Phase 5E E11.15: the first delivered pickup starts the inspection window (holdEndsAt = now + 24 h).
    if (unlocked && order.status === 'HELD') await orderService.markPickedUp(order.id);
  }
  // Additive (2026-11-08): on a return, what the buyer gets back, so the kiosk /return screen can say it.
  const refund =
    order.status === 'REFUND_REQUESTED'
      ? await prisma.refund.findUnique({
          where: { orderId: order.id },
          select: { status: true, policy: true, buyerRefundAmount: true, requestedAt: true },
        })
      : null;
  res.json({ order, unlocked, ...(refund ? { refund } : {}) });
});

/**
 * POST /api/orders/kiosk-return (added 2026-11-08, additive). The buyer finished the kiosk return without a photo: the item
 * is back in the locker, so the refund moves REQUESTED -> PROCESSING for the admin (a return photo does the same through
 * /api/lockers/:slot/kiosk-capture). The pickup code is the credential, as in verify-personal-code. No money moves here.
 * docs/decisions/kiosk-return-process.md.
 */
router.post('/kiosk-return', async (req, res: Response) => {
  const { code } = (req.body ?? {}) as { code?: string };
  if (!code || typeof code !== 'string' || code.trim().length === 0) {
    res.status(400).json({ message: 'code is required' });
    return;
  }
  const order = await prisma.order.findFirst({
    where: { personalCode: code.trim().toUpperCase(), status: 'REFUND_REQUESTED' },
  });
  if (!order) {
    res.status(404).json({ message: 'No return in progress for this code' });
    return;
  }
  const refund = await markItemReturned(order.id);
  if (!refund) {
    res.status(404).json({ message: 'No return in progress for this code' });
    return;
  }
  if (refund.status !== 'PROCESSING') {
    // The return deadline closed this refund at the same moment (Phase 5E E1.1): the item does not count as returned.
    res.status(409).json({ message: 'The return window has closed for this order', refund });
    return;
  }
  res.json({ refund, slotId: order.slotId });
});

router.get('/my/purchases', authenticate, async (req: AuthRequest, res: Response) => {
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 20;
  const result = await orderService.getOrdersByBuyer(req.user!.userId, page, limit);
  res.json(result);
});

router.get('/my/sales', authenticate, async (req: AuthRequest, res: Response) => {
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 20;
  const result = await orderService.getOrdersBySeller(req.user!.userId, page, limit);
  res.json(result);
});

// Phase 5E E11.7a (admin /orders): q, from, to and `counts` added; status checked (an unknown one reached Prisma and failed
// with a 500), page and limit clamped (limit at most 100). Every field the response had, it still has.
router.get('/admin/all', authenticate, adminOnly, async (req: AuthRequest, res: Response) => {
  const page = Math.max(1, Math.floor(Number(req.query.page)) || 1);
  const limit = Math.min(100, Math.max(1, Math.floor(Number(req.query.limit)) || 20));
  const str = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : undefined);
  const status = str(req.query.status);
  if (status && !(Object.values(OrderStatus) as string[]).includes(status)) {
    res.status(400).json({ message: `status must be one of ${Object.values(OrderStatus).join(', ')}` });
    return;
  }
  const q = str(req.query.q);
  if (q && q.length > 100) {
    res.status(400).json({ message: 'q is at most 100 characters' });
    return;
  }
  const date = (name: 'from' | 'to') => {
    const raw = str(req.query[name]);
    if (!raw) return { ok: true as const, value: undefined };
    const d = new Date(raw);
    return Number.isNaN(d.getTime()) ? { ok: false as const } : { ok: true as const, value: d };
  };
  const from = date('from');
  const to = date('to');
  if (!from.ok || !to.ok) {
    res.status(400).json({ message: 'from and to must be dates (YYYY-MM-DD or ISO)' });
    return;
  }
  if (from.value && to.value && from.value >= to.value) {
    res.status(400).json({ message: 'from must be before to' });
    return;
  }
  const result = await orderService.getAllOrders(page, limit, {
    status: status as OrderStatus | undefined,
    q,
    from: from.value,
    to: to.value,
  });
  res.json(result);
});

// Phase 5E E11.7b (admin /orders/[id]): everything an admin reads about one order on one screen: both people, the item, the locker,
// the money and the clock, the order's own audit events as a timeline, its refund and its problem reports. NEVER the pickup or the
// seller code (and no event metadata key that looks like one). Additive: a new route, nothing existing changes.
router.get('/admin/:id/detail', authenticate, adminOnly, async (req: AuthRequest, res: Response) => {
  const order = await prisma.order.findUnique({
    where: { id: req.params.id },
    select: {
      id: true, status: true, amount: true, quantity: true, slotId: true, holdEndsAt: true, pickedUpAt: true, createdAt: true, updatedAt: true,
      buyer: { select: { id: true, fullName: true, email: true } },
      seller: { select: { id: true, fullName: true, email: true } },
      item: { select: { id: true, title: true, price: true, imageUrl: true, status: true } },
      events: { orderBy: { createdAt: 'asc' }, select: { id: true, event: true, actor: true, metadata: true, createdAt: true } },
      refund: { select: { id: true, status: true, policy: true, buyerRefundAmount: true, sellerFeeAmount: true, reason: true, requestedAt: true, processedAt: true } },
      review: { select: { id: true, rating: true } },
    },
  });
  if (!order) {
    res.status(404).json({ message: 'Order not found' });
    return;
  }
  const [reports, openings] = await Promise.all([
    prisma.problemReport.findMany({ where: { orderId: order.id }, orderBy: { createdAt: 'asc' }, select: { id: true, side: true, reason: true, status: true, createdAt: true } }),
    prisma.lockerOpening.count({ where: { orderId: order.id } }),
  ]);
  const clean = (m: unknown) =>
    m && typeof m === 'object' && !Array.isArray(m) ? Object.fromEntries(Object.entries(m as Record<string, unknown>).filter(([k]) => !/code/i.test(k))) : null;
  res.json({
    order: { ...order, events: order.events.map((e) => ({ ...e, metadata: clean(e.metadata) })) },
    problemReports: reports,
    openings,
  });
});

router.get('/:id', authenticate, async (req: AuthRequest, res: Response) => {
  const order = await orderService.getOrderById(req.params.id, req.user!.userId);
  res.json({ order });
});

router.post('/', authenticate, async (req: AuthRequest, res: Response) => {
  const parsed = orderService.createOrderSchema.safeParse(req.body);
  if (!parsed.success) {
    res
      .status(400)
      .json({ message: 'Validation error', errors: parsed.error.flatten().fieldErrors });
    return;
  }
  const order = await orderService.createOrder(req.user!.userId, parsed.data);
  const title = (order as { item?: { title?: string } }).item?.title ?? 'your item';
  await notify({ userId: order.buyerId, kind: 'ORDER_PLACED', title: 'Your order is ready to pick up',
    body: `${title} is held in its locker. Open the order for your pickup code.`, href: `/orders/${order.id}` });
  await notify({ userId: order.sellerId, kind: 'ORDER_SOLD', title: 'Your item sold',
    body: `${title} was bought and is waiting in its locker for pickup.`, href: `/orders/${order.id}` });
  res.status(201).json({ order });
});

// Phase 5E E11.19: the buyer cancels before pickup, free, everything paid back (orderService.cancelByBuyer).
router.post('/:id/cancel', authenticate, async (req: AuthRequest, res: Response) => {
  const result = await orderService.cancelByBuyer(req.params.id, req.user!.userId);
  await notify({ userId: result.sellerId, kind: 'ORDER_CANCELLED', title: 'A buyer cancelled before pickup',
    body: `${result.item.title} is back on sale in its locker. Nothing was paid out for this order.`, href: '/listings' });
  res.json({ order: result.order, refunded: result.refunded });
});

// Phase 5E E11.15: the buyer confirms all is well after the pickup; the sale completes now.
router.post('/:id/confirm', authenticate, async (req: AuthRequest, res: Response) => {
  const order = await orderService.confirmByBuyer(req.params.id, req.user!.userId);
  res.json({ order });
});

router.post('/:id/complete', authenticate, adminOnly, async (req: AuthRequest, res: Response) => {
  const order = await orderService.completeOrder(req.params.id, req.user!.userId);
  if (order) {
  const title = (order as { item?: { title?: string } }).item?.title ?? 'The item';
  await notify({ userId: order.buyerId, kind: 'ORDER_COMPLETED', title: 'Your order is complete',
    body: `${title} was handed over. You can now review the seller.`, href: `/orders/${order.id}` });
  await notify({ userId: order.sellerId, kind: 'ORDER_COMPLETED', title: 'Your sale is complete',
    body: `${title} was handed over and your payout was added to your wallet.`, href: `/orders/${order.id}` });
  }
  res.json({ order });
});

export default router;
