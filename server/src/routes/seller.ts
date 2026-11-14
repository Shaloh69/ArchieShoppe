import { Router, Response } from 'express';
import { authenticate, AuthRequest } from '../middleware/auth';
import { prisma } from '../config/db';

/**
 * GET /api/seller/dashboard (2026-11-14, owner: "add to the seller the whole view of the admin, only about their items and
 * locker"). One read-only, additive summary scoped to the signed-in user: everything is filtered by their own id, so it can only
 * ever describe their items, their lockers, their sales. Never returns a buyer's pickup code, a seller code, an email or a
 * wallet balance of anyone else; buyers appear by first name only.
 */
const router = Router();
const num = (v: unknown) => Math.round(Number(v ?? 0) * 100) / 100;
const firstName = (n?: string | null) => (n ?? 'A buyer').trim().split(/\s+/)[0] || 'A buyer';

router.get('/dashboard', authenticate, async (req: AuthRequest, res: Response) => {
  const me = req.user!.userId;
  const now = new Date();
  const since = new Date(now.getTime() - 180 * 86_400_000);

  const [items, orders, subs, refunds, penalties, payouts, myItemRows] = await Promise.all([
    prisma.item.groupBy({ by: ['status'], where: { sellerId: me }, _count: true }),
    prisma.order.findMany({
      where: { sellerId: me },
      orderBy: { createdAt: 'desc' },
      take: 200,
      select: { id: true, amount: true, status: true, slotId: true, createdAt: true, pickedUpAt: true, item: { select: { id: true, title: true, price: true } }, buyer: { select: { fullName: true } } },
    }),
    prisma.lockerSubscription.findMany({
      where: { userId: me },
      orderBy: { createdAt: 'desc' },
      include: { plan: { select: { name: true } }, items: { where: { sellerId: me, status: { in: ['DRAFT', 'ACTIVE', 'PENDING'] } }, select: { id: true, title: true, status: true } } },
    }),
    prisma.refund.findMany({
      where: { sellerId: me },
      orderBy: { requestedAt: 'desc' },
      take: 20,
      select: { id: true, orderId: true, status: true, amount: true, sellerFeeAmount: true, reason: true, sellerResponse: true, requestedAt: true, order: { select: { item: { select: { title: true } } } } },
    }),
    prisma.penalty.findMany({ where: { userId: me }, orderBy: { createdAt: 'desc' }, take: 20, select: { id: true, kind: true, amount: true, status: true, reason: true, disputedAt: true, disputeDecision: true, createdAt: true } }),
    prisma.walletTransaction.findMany({ where: { userId: me, type: 'SELLER_PAYOUT', createdAt: { gte: since } }, select: { amount: true, createdAt: true } }),
    prisma.item.findMany({ where: { sellerId: me }, select: { id: true } }),
  ]);

  const itemIds = myItemRows.map((i) => i.id);
  const orderIds = orders.map((o) => o.id);
  const slotIds = subs.map((s) => s.slotId);
  const [openings, reportsOn] = await Promise.all([
    prisma.lockerOpening.findMany({
      where: { OR: [{ userId: me }, { slotId: { in: slotIds } }, { itemId: { in: itemIds } }] },
      orderBy: { unlockedAt: 'desc' },
      take: 20,
      select: { id: true, slotId: true, role: true, unlockedAt: true, delivered: true },
    }),
    prisma.problemReport.findMany({
      where: { OR: [{ targetUserId: me }, { itemId: { in: itemIds } }, { orderId: { in: orderIds } }], NOT: { reporterId: me } },
      orderBy: { createdAt: 'desc' },
      take: 20,
      select: { id: true, target: true, reason: true, status: true, createdAt: true },
    }),
  ]);

  const count = (s: string) => items.find((g) => g.status === s)?._count ?? 0;
  const byOrder = (s: string[]) => orders.filter((o) => s.includes(o.status));
  const months: Record<string, number> = {};
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months[`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`] = 0;
  }
  for (const p of payouts) {
    const k = `${p.createdAt.getFullYear()}-${String(p.createdAt.getMonth() + 1).padStart(2, '0')}`;
    if (k in months) months[k] = num(months[k] + Number(p.amount));
  }

  res.json({
    generatedAt: now.toISOString(),
    totals: {
      items: { draft: count('DRAFT'), active: count('ACTIVE'), pending: count('PENDING'), sold: count('SOLD'), removed: count('REMOVED') },
      sales: { count: byOrder(['HELD', 'COMPLETED', 'PARTIAL_REFUND']).length, waitingPickup: byOrder(['HELD']).length, completed: byOrder(['COMPLETED']).length, refunded: byOrder(['REFUNDED', 'PARTIAL_REFUND']).length, openRefunds: byOrder(['REFUND_REQUESTED']).length },
      earned: num(payouts.reduce((s, p) => s + Number(p.amount), 0)),
      pendingPayout: num(byOrder(['HELD']).reduce((s, o) => s + Number(o.item.price), 0)),
      openPenalties: penalties.filter((p) => p.status === 'OPEN').length,
      openReports: reportsOn.filter((r) => r.status === 'OPEN').length,
    },
    earningsByMonth: Object.entries(months).map(([month, amount]) => ({ month, amount })),
    lockers: subs.map((s) => ({
      id: s.id,
      slotId: s.slotId,
      status: s.status,
      plan: s.plan.name,
      startsAt: s.startsAt,
      endsAt: s.endsAt,
      daysLeft: s.status === 'ACTIVE' ? Math.max(0, Math.ceil((s.endsAt.getTime() - now.getTime()) / 86_400_000)) : 0,
      items: s.items,
    })),
    openings,
    sales: orders.slice(0, 20).map((o) => ({ id: o.id, title: o.item.title, itemId: o.item.id, buyer: firstName(o.buyer.fullName), amount: num(o.item.price), status: o.status, slotId: o.slotId, createdAt: o.createdAt, pickedUpAt: o.pickedUpAt })),
    refunds: refunds.map((r) => ({ id: r.id, orderId: r.orderId, title: r.order.item.title, status: r.status, amount: num(r.amount), fee: num(r.sellerFeeAmount), reason: r.reason, sellerResponse: r.sellerResponse, requestedAt: r.requestedAt })),
    penalties: penalties.map((p) => ({ ...p, amount: num(p.amount) })),
    reportsOnMe: reportsOn,
  });
});

export default router;
