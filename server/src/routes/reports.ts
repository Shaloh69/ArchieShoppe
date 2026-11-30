import { Router, Response } from 'express';
import { WalletTxnType, AuditType } from '@prisma/client';
import { authenticate, AuthRequest } from '../middleware/auth';
import { adminOnly } from '../middleware/adminOnly';
import { prisma } from '../config/db';
import analyticsRoutes from './reportsAnalytics';

const router = Router();

/*
 * Phase 2 §2.1b analytics endpoints. Same router, same auth chain, separate file only
 * because this one would otherwise be ~700 lines. Mounted first so its concrete paths
 * (/sales, /lockers, /verification, …) are matched before anything generic here.
 */
router.use(analyticsRoutes);

/**
 * GET /api/reports/queue (Phase 5E E8.1, additive, admin only): what is waiting on an admin across the marketplace pages, for the
 * overview's queue row and the sidebar: returns to decide, penalties owed, GCash proofs to check, stock shortfalls, chat reports.
 */
router.get('/queue', authenticate, adminOnly, async (_req: AuthRequest, res: Response) => {
  const [returns, owed, proofs, stock, chat, verifications] = await Promise.all([
    prisma.refund.count({ where: { status: { in: ['REQUESTED', 'PROCESSING'] } } }),
    prisma.penalty.aggregate({ where: { status: 'OPEN' }, _count: true, _sum: { amount: true } }),
    prisma.paymentProof.count({ where: { status: 'SUBMITTED' } }),
    prisma.stockCount.count({ where: { status: 'OPEN' } }),
    prisma.chatMessage.count({ where: { reportedAt: { not: null }, reportDismissedAt: null, hiddenAt: null } }),
    // E11.5 (additive field): student-ID photos waiting, as the /verification queue counts them.
    prisma.verificationRequest.count({ where: { status: 'PENDING', user: { deletedAt: null } } }),
  ]);
  res.json({
    queue: {
      returns,
      penaltiesOwed: owed._count,
      penaltiesOwedAmount: Number(owed._sum.amount ?? 0),
      proofs,
      stockReports: stock,
      chatReports: chat,
      verifications,
    },
  });
});

router.get('/overview', authenticate, adminOnly, async (_req: AuthRequest, res: Response) => {
  const [
    totalUsers,
    totalItems,
    activeItems,
    totalOrders,
    completedOrders,
    pendingRefunds,
    lockerSlots,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.item.count(),
    prisma.item.count({ where: { status: 'ACTIVE' } }),
    prisma.order.count(),
    prisma.order.count({ where: { status: 'COMPLETED' } }),
    prisma.refund.count({ where: { status: { in: ['REQUESTED', 'PROCESSING'] } } }),
    prisma.lockerSlot.findMany({ select: { slotId: true, status: true, subscriptions: { where: { status: 'ACTIVE' }, select: { id: true }, take: 1 } } }),
  ]);

  const revenue = await prisma.walletTransaction.aggregate({
    _sum: { amount: true },
    where: { type: 'COMMISSION' },
  });

  /*
   * COMMISSION rows are written NEGATIVE against the seller's ledger — the platform's
   * earnings are their magnitude. Summing them raw made the dashboard render platform
   * revenue as "-₱6,420", i.e. the single headline number on the admin overview showed
   * the business running at a loss whenever it was actually earning.
   */
  const platformRevenue = Math.abs(revenue._sum.amount?.toNumber() ?? 0);

  /*
   * Occupancy counts slots that actually HOLD something, so OUT_OF_SERVICE is excluded.
   * Counting `status !== 'EMPTY'` reported 5/6 occupied on a fleet with 4 items, 1 empty
   * slot and 1 slot taken offline — overstating utilisation and hiding the free slot.
   */
  const outOfServiceSlots = lockerSlots.filter((s) => s.status === 'OUT_OF_SERVICE').length;
  const occupiedSlots = lockerSlots.filter(
    (s) => s.status !== 'EMPTY' && s.status !== 'OUT_OF_SERVICE',
  ).length;

  // ADMIN-METRICS.md §3: platform float belongs in the at-a-glance row, next to capacity.
  // It is money owed back to users, and on a self-hosted system there is no payment
  // provider's dashboard to read it from instead.
  const float = await prisma.user.aggregate({ _sum: { walletBalance: true } });

  res.json({
    overview: {
      totalUsers,
      totalItems,
      activeItems,
      totalOrders,
      completedOrders,
      pendingRefunds,
      totalSlots: lockerSlots.length,
      occupiedSlots,
      outOfServiceSlots,
      // Capacity that can actually be rented right now.
      availableSlots: lockerSlots.filter((s) => s.status === 'EMPTY' && !s.subscriptions?.length).length,
      platformRevenue,
      platformFloat: Math.round((float._sum.walletBalance?.toNumber() ?? 0) * 100) / 100,
    },
  });
});

router.get('/transactions', authenticate, adminOnly, async (req: AuthRequest, res: Response) => {
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 20;
  const skip = (page - 1) * limit;
  const type = req.query.type as string | undefined;

  const where = type ? { type: type as WalletTxnType } : {};
  const [total, transactions] = await Promise.all([
    prisma.walletTransaction.count({ where }),
    prisma.walletTransaction.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
      include: { user: { select: { id: true, fullName: true, email: true } } },
    }),
  ]);

  res.json({ total, page, limit, transactions });
});

router.get('/audit-logs', authenticate, adminOnly, async (req: AuthRequest, res: Response) => {
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 50;
  const skip = (page - 1) * limit;
  const type = req.query.type as string | undefined;

  const where = type ? { type: type as AuditType } : {};
  const [total, logs] = await Promise.all([
    prisma.auditLog.count({ where }),
    prisma.auditLog.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
  ]);

  res.json({ total, page, limit, logs });
});

router.get('/daily', authenticate, adminOnly, async (req: AuthRequest, res: Response) => {
  let days = Math.min(Number(req.query.days) || 30, 90);
  let since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  let until: Date | undefined;
  // Owner 2026-12-01 (additive): an exact period, ?from=&to= (ISO date-times, from before to, at most 366 days). A period of two
  // days or less is bucketed by hour (rows keep `date`, as "YYYY-MM-DDTHH:00"), longer ones by day as before. Without them the
  // original ?days= behaviour is unchanged.
  let hourly = false;
  if (req.query.from !== undefined || req.query.to !== undefined) {
    const from = new Date(String(req.query.from ?? ''));
    const to = new Date(String(req.query.to ?? ''));
    if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime())) {
      res.status(400).json({ message: 'from and to must both be valid date-times' });
      return;
    }
    if (from >= to) {
      res.status(400).json({ message: 'from must be before to' });
      return;
    }
    if (to.getTime() - from.getTime() > 366 * 24 * 60 * 60 * 1000) {
      res.status(400).json({ message: 'The period can be at most 366 days' });
      return;
    }
    since = from;
    until = to;
    days = Math.ceil((to.getTime() - from.getTime()) / (24 * 60 * 60 * 1000));
    hourly = to.getTime() - from.getTime() <= 2 * 24 * 60 * 60 * 1000;
  }

  const txns = await prisma.walletTransaction.findMany({
    where: { createdAt: { gte: since, ...(until ? { lte: until } : {}) } },
    select: { type: true, amount: true, createdAt: true },
    orderBy: { createdAt: 'asc' },
  });

  type DayBucket = {
    sales_count: number;
    sales_total: number;
    commission_count: number;
    commission_total: number;
    refund_count: number;
    refund_total: number;
    payout_count: number;
    payout_total: number;
    topup_count: number;
    topup_total: number;
  };

  const empty = (): DayBucket => ({
    sales_count: 0,
    sales_total: 0,
    commission_count: 0,
    commission_total: 0,
    refund_count: 0,
    refund_total: 0,
    payout_count: 0,
    payout_total: 0,
    topup_count: 0,
    topup_total: 0,
  });

  const byDay: Record<string, DayBucket> = {};

  for (const t of txns) {
    const day = hourly ? `${t.createdAt.toISOString().slice(0, 13)}:00` : t.createdAt.toISOString().slice(0, 10);
    if (!byDay[day]) byDay[day] = empty();
    const amt = t.amount.toNumber();
    switch (t.type) {
      case 'PURCHASE':
        byDay[day].sales_count++;
        byDay[day].sales_total += amt;
        break;
      case 'COMMISSION':
        byDay[day].commission_count++;
        byDay[day].commission_total += amt;
        break;
      case 'REFUND':
      case 'PARTIAL_REFUND':
        byDay[day].refund_count++;
        byDay[day].refund_total += amt;
        break;
      case 'SELLER_PAYOUT':
        byDay[day].payout_count++;
        byDay[day].payout_total += amt;
        break;
      case 'TOP_UP':
        byDay[day].topup_count++;
        byDay[day].topup_total += amt;
        break;
    }
  }

  const rows = Object.entries(byDay)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, data]) => ({ date, ...data }));

  res.json({ rows, days, ...(until ? { from: since.toISOString(), to: until.toISOString(), bucket: hourly ? 'hour' : 'day' } : {}) });
});

export default router;
