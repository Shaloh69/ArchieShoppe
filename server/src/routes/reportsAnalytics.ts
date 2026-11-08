/**
 * Analytics report endpoints — Phase 2 §2.1b.
 *
 * Mounted into the same `/api/reports` router as the pre-existing endpoints and using the
 * identical `authenticate` + `adminOnly` chain. Split into its own file only because
 * reports.ts would otherwise be ~700 lines; the PATTERN is deliberately unchanged, as the
 * phase file requires.
 *
 * Every endpoint here is read-only. Nothing writes, nothing touches schema.
 *
 * TWO CORRECTIONS from the Phase 0 audit drive what is in this file:
 *
 *  1. ADMIN-METRICS.md §1 said the five `/api/reports/*` endpoints already existed and
 *     should not be rebuilt. Only `/overview` actually existed. `/sales`, `/commissions`,
 *     `/refunds` and `/payouts` are built HERE, not assumed.
 *  2. §2.7's proposed `/api/reports/activity` is NOT built — `/reports/audit-logs` already
 *     exists and `/admin/audit` already renders it.
 *
 * And one shape correction: the classification score is `confidence` (0-100), verified
 * against python_server/app/models/schemas.py — not `overall_score`.
 */

import { Router, Response } from 'express';
import { authenticate, AuthRequest } from '../middleware/auth';
import { adminOnly } from '../middleware/adminOnly';
import { prisma } from '../config/db';

const router = Router();

const DAY_MS = 24 * 60 * 60 * 1000;

/** `?days=30`, clamped to 1..365. Every endpoint here takes the same window parameter. */
function windowDays(req: AuthRequest, fallback = 30): number {
  const raw = Number(req.query.days);
  if (!Number.isFinite(raw) || raw <= 0) return fallback;
  return Math.min(Math.floor(raw), 365);
}

function since(days: number): Date {
  return new Date(Date.now() - days * DAY_MS);
}

const dayKey = (d: Date) => d.toISOString().slice(0, 10);
const round2 = (n: number) => Math.round(n * 100) / 100;

/**
 * Rates are reported as whole percentages.
 *
 * "33.33% automated" is false precision on a ratio of 2 to 6, and across a row of stat
 * tiles the extra digits read as noise rather than as accuracy. Money keeps its two
 * decimals (round2); rates do not.
 */
const pct = (part: number, whole: number): number | null =>
  whole > 0 ? Math.round((part / whole) * 100) : null;

/** Median of a numeric list. Returns null for an empty list rather than NaN or 0 — a
 *  metric with no data must render as "no data", never as a real-looking zero. */
function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  // Round BOTH branches — the odd-length case previously returned raw float precision
  // (158.31666666666666) straight into the JSON response.
  return round2(s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2);
}

// ═══════════════════════════════════════════════════════════════════════════════
// The four endpoints Analyzation.md §5 documented but that never existed
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * GET /api/reports/sales — completed sales bucketed by day.
 *
 * Counts ORDERS rather than wallet transactions: an order is the thing that was sold, and
 * a single sale can produce several wallet rows (hold, payout, commission). `/reports/daily`
 * already reports the wallet-transaction view; this is the order view, and they will not
 * agree by construction.
 */
router.get('/sales', authenticate, adminOnly, async (req: AuthRequest, res: Response) => {
  const days = windowDays(req);
  const from = since(days);

  const orders = await prisma.order.findMany({
    where: { createdAt: { gte: from }, status: { in: ['COMPLETED', 'REFUNDED', 'PARTIAL_REFUND'] } },
    select: { amount: true, createdAt: true, status: true, item: { select: { category: true } } },
    orderBy: { createdAt: 'asc' },
  });

  const byDay: Record<string, { date: string; orders: number; gross: number }> = {};
  const byCategory: Record<string, { category: string; orders: number; gross: number }> = {};

  for (const o of orders) {
    const amt = o.amount.toNumber();
    const d = dayKey(o.createdAt);
    byDay[d] ??= { date: d, orders: 0, gross: 0 };
    byDay[d].orders++;
    byDay[d].gross += amt;

    const cat = o.item?.category ?? 'Uncategorised';
    byCategory[cat] ??= { category: cat, orders: 0, gross: 0 };
    byCategory[cat].orders++;
    byCategory[cat].gross += amt;
  }

  const rows = Object.values(byDay)
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((r) => ({ ...r, gross: round2(r.gross) }));

  res.json({
    days,
    totals: {
      orders: orders.length,
      gross: round2(orders.reduce((s, o) => s + o.amount.toNumber(), 0)),
      averageOrderValue: orders.length
        ? round2(orders.reduce((s, o) => s + o.amount.toNumber(), 0) / orders.length)
        : null,
    },
    rows,
    byCategory: Object.values(byCategory)
      .map((c) => ({ ...c, gross: round2(c.gross) }))
      .sort((a, b) => b.gross - a.gross),
  });
});

/** GET /api/reports/commissions — what the platform actually earned, by day. */
router.get('/commissions', authenticate, adminOnly, async (req: AuthRequest, res: Response) => {
  const days = windowDays(req);
  const from = since(days);

  const txns = await prisma.walletTransaction.findMany({
    where: { type: 'COMMISSION', createdAt: { gte: from } },
    select: { amount: true, createdAt: true },
    orderBy: { createdAt: 'asc' },
  });

  const byDay: Record<string, { date: string; count: number; total: number }> = {};
  for (const t of txns) {
    // COMMISSION rows are written as negatives against the seller's ledger; the platform's
    // earnings are their magnitude. Reporting them signed would show revenue as a loss.
    const amt = Math.abs(t.amount.toNumber());
    const d = dayKey(t.createdAt);
    byDay[d] ??= { date: d, count: 0, total: 0 };
    byDay[d].count++;
    byDay[d].total += amt;
  }

  const total = txns.reduce((s, t) => s + Math.abs(t.amount.toNumber()), 0);

  res.json({
    days,
    totals: { count: txns.length, total: round2(total) },
    rows: Object.values(byDay)
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((r) => ({ ...r, total: round2(r.total) })),
  });
});

/** GET /api/reports/refunds — refund summary by status and policy. */
router.get('/refunds', authenticate, adminOnly, async (req: AuthRequest, res: Response) => {
  const days = windowDays(req);
  const from = since(days);

  // NOTE: refunds are timestamped `requestedAt` / `processedAt`, NOT `createdAt`.
  // ADMIN-METRICS.md §5's first verification item; confirmed against schema.prisma.
  const refunds = await prisma.refund.findMany({
    where: { requestedAt: { gte: from } },
    select: {
      status: true,
      policy: true,
      amount: true,
      buyerRefundAmount: true,
      sellerFeeAmount: true,
      requestedAt: true,
      processedAt: true,
    },
  });

  const byStatus: Record<string, number> = {};
  const byPolicy: Record<string, number> = {};
  const byDay: Record<string, { date: string; count: number; refunded: number }> = {};
  const resolutionHours: number[] = [];

  for (const r of refunds) {
    byStatus[r.status] = (byStatus[r.status] ?? 0) + 1;
    byPolicy[r.policy] = (byPolicy[r.policy] ?? 0) + 1;

    const d = dayKey(r.requestedAt);
    byDay[d] ??= { date: d, count: 0, refunded: 0 };
    byDay[d].count++;
    byDay[d].refunded += r.buyerRefundAmount.toNumber();

    if (r.processedAt) {
      resolutionHours.push((r.processedAt.getTime() - r.requestedAt.getTime()) / 3_600_000);
    }
  }

  res.json({
    days,
    totals: {
      count: refunds.length,
      buyerRefunded: round2(refunds.reduce((s, r) => s + r.buyerRefundAmount.toNumber(), 0)),
      sellerFees: round2(refunds.reduce((s, r) => s + r.sellerFeeAmount.toNumber(), 0)),
      pending: refunds.filter((r) => r.status === 'REQUESTED' || r.status === 'PROCESSING').length,
      medianResolutionHours: median(resolutionHours),
    },
    byStatus: Object.entries(byStatus).map(([status, count]) => ({ status, count })),
    byPolicy: Object.entries(byPolicy).map(([policy, count]) => ({ policy, count })),
    rows: Object.values(byDay)
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((r) => ({ ...r, refunded: round2(r.refunded) })),
  });
});

/** GET /api/reports/payouts — seller payouts, in total and per seller. */
router.get('/payouts', authenticate, adminOnly, async (req: AuthRequest, res: Response) => {
  const days = windowDays(req);
  const from = since(days);

  const txns = await prisma.walletTransaction.findMany({
    where: { type: 'SELLER_PAYOUT', createdAt: { gte: from } },
    select: {
      amount: true,
      createdAt: true,
      user: { select: { id: true, fullName: true, email: true } },
    },
    orderBy: { createdAt: 'asc' },
  });

  const byDay: Record<string, { date: string; count: number; total: number }> = {};
  const bySeller: Record<string, { sellerId: string; name: string; count: number; total: number }> = {};

  for (const t of txns) {
    const amt = t.amount.toNumber();
    const d = dayKey(t.createdAt);
    byDay[d] ??= { date: d, count: 0, total: 0 };
    byDay[d].count++;
    byDay[d].total += amt;

    const id = t.user.id;
    bySeller[id] ??= { sellerId: id, name: t.user.fullName, count: 0, total: 0 };
    bySeller[id].count++;
    bySeller[id].total += amt;
  }

  res.json({
    days,
    totals: { count: txns.length, total: round2(txns.reduce((s, t) => s + t.amount.toNumber(), 0)) },
    rows: Object.values(byDay)
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((r) => ({ ...r, total: round2(r.total) })),
    topSellers: Object.values(bySeller)
      .map((s) => ({ ...s, total: round2(s.total) }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 10),
  });
});

// ═══════════════════════════════════════════════════════════════════════════════
// ADMIN-METRICS.md §2.1 — locker fleet utilisation and hardware health
// ═══════════════════════════════════════════════════════════════════════════════

router.get('/lockers', authenticate, adminOnly, async (req: AuthRequest, res: Response) => {
  const days = windowDays(req);
  const from = since(days);
  const now = Date.now();

  const [slots, events] = await Promise.all([
    prisma.lockerSlot.findMany({ orderBy: { slotId: 'asc' } }),
    prisma.lockerEvent.findMany({
      where: { createdAt: { gte: from } },
      select: { slotId: true, eventType: true, source: true, createdAt: true },
      orderBy: { createdAt: 'asc' },
    }),
  ]);

  const windowMs = now - from.getTime();

  const perSlot = slots.map((slot) => {
    const own = events.filter((e) => e.slotId === slot.slotId);

    // Occupancy: walk the event stream and accumulate time spent in a non-empty state.
    // The stream is not a clean state machine (DOOR_* and CODE_ACCEPTED events interleave
    // with status changes), so only events that actually name a slot state are treated as
    // transitions; everything else is activity, not a state change.
    const STATE_EVENTS = new Set([
      'EMPTY',
      'OCCUPIED',
      'LOCKED',
      'UNLOCKED',
      'ERROR',
      'OUT_OF_SERVICE',
      'ITEM_PLACED',
      'ITEM_COLLECTED',
    ]);
    const occupiedStates = new Set(['OCCUPIED', 'LOCKED', 'UNLOCKED', 'ITEM_PLACED']);

    let occupiedMs = 0;
    let outOfServiceMs = 0;
    let turnovers = 0;
    const dwellMs: number[] = [];

    let cursorState: string | null = null;
    let cursorAt = from.getTime();
    let occupiedSince: number | null = null;

    for (const e of own) {
      if (!STATE_EVENTS.has(e.eventType)) continue;
      const at = e.createdAt.getTime();

      if (cursorState && occupiedStates.has(cursorState)) occupiedMs += at - cursorAt;
      if (cursorState === 'OUT_OF_SERVICE') outOfServiceMs += at - cursorAt;

      if (occupiedStates.has(e.eventType) && occupiedSince === null) {
        occupiedSince = at;
      } else if ((e.eventType === 'EMPTY' || e.eventType === 'ITEM_COLLECTED') && occupiedSince !== null) {
        dwellMs.push(at - occupiedSince);
        turnovers++;
        occupiedSince = null;
      }

      cursorState = e.eventType;
      cursorAt = at;
    }

    // Close the final open interval against "now", using the slot's live status — an
    // out-of-service incident that is still open must count toward downtime, not vanish.
    if (cursorState && occupiedStates.has(cursorState)) occupiedMs += now - cursorAt;
    if (slot.status === 'OUT_OF_SERVICE') {
      const lastOos = [...own].reverse().find((e) => e.eventType === 'OUT_OF_SERVICE');
      if (lastOos) {
        const openSince = Math.max(lastOos.createdAt.getTime(), from.getTime());
        if (cursorState !== 'OUT_OF_SERVICE') outOfServiceMs += now - openSince;
        else outOfServiceMs += now - cursorAt;
      }
    }

    const errors = own.filter((e) => e.eventType === 'LOCKER_ERROR');

    return {
      slotId: slot.slotId,
      status: slot.status,
      cameraIndex: slot.cameraIndex,
      utilizationPercent: windowMs > 0 ? Math.round((occupiedMs / windowMs) * 100) : 0,
      downtimePercent: windowMs > 0 ? Math.round((outOfServiceMs / windowMs) * 100) : 0,
      turnovers,
      averageDwellHours: dwellMs.length ? round2(dwellMs.reduce((a, b) => a + b, 0) / dwellMs.length / 3_600_000) : null,
      medianDwellHours: median(dwellMs.map((m) => m / 3_600_000)),
      errorCount: errors.length,
      lastErrorAt: errors.length ? errors[errors.length - 1].createdAt : null,
      eventCount: own.length,
    };
  });

  const occupiedNow = slots.filter((s) => s.status !== 'EMPTY' && s.status !== 'OUT_OF_SERVICE').length;
  const outOfServiceNow = slots.filter((s) => s.status === 'OUT_OF_SERVICE').length;

  res.json({
    days,
    fleet: {
      totalSlots: slots.length,
      occupiedNow,
      emptyNow: slots.filter((s) => s.status === 'EMPTY').length,
      outOfServiceNow,
      // Capacity is measured against slots that can actually be rented, not the raw six —
      // an out-of-service slot is not spare capacity.
      occupancyPercent: slots.length - outOfServiceNow > 0
        ? Math.round((occupiedNow / (slots.length - outOfServiceNow)) * 100)
        : 0,
      totalErrors: perSlot.reduce((s, p) => s + p.errorCount, 0),
    },
    /**
     * The Phase 0 audit found that `LOCKER_ERROR` is emitted nowhere in the server — it is
     * not "broadcast but unpersisted", it is unimplemented. Persistence was added in this
     * phase (see ws/espHandler.ts), so error counts only cover events from that point on.
     * Surfaced in the response so the admin page can say so rather than implying that a
     * zero means healthy hardware.
     */
    errorTrackingSince: '2026-08-29',
    slots: perSlot,
  });
});

// ═══════════════════════════════════════════════════════════════════════════════
// ADMIN-METRICS.md §2.2 — order funnel and velocity
// ═══════════════════════════════════════════════════════════════════════════════

router.get('/orders-funnel', authenticate, adminOnly, async (req: AuthRequest, res: Response) => {
  const days = windowDays(req);
  const from = since(days);

  const orders = await prisma.order.findMany({
    where: { createdAt: { gte: from } },
    select: {
      id: true,
      status: true,
      createdAt: true,
      holdEndsAt: true,
      item: { select: { category: true, createdAt: true } },
      /*
       * Hold timing comes from the completion EVENT, not from order.updatedAt.
       * updatedAt moves on any write at all — an admin note, a status correction — so
       * measuring it would silently drift from what it claims to measure. The event row
       * is the actual completion moment, which is what ADMIN-METRICS.md §2.2 specifies.
       */
      events: {
        where: { event: { in: ['HOLD_EXPIRED_AUTO_COMPLETE', 'ORDER_COMPLETED'] } },
        select: { createdAt: true },
        orderBy: { createdAt: 'asc' },
        take: 1,
      },
    },
  });

  // OrderStatus has SIX values, not the three ADMIN-METRICS.md §2.2 assumed
  // (HELD, COMPLETED, REFUND_REQUESTED, REFUNDED, PARTIAL_REFUND, CANCELLED).
  const byStatus: Record<string, number> = {};
  const timeToSaleByCategory: Record<string, number[]> = {};
  const holdDurations: number[] = [];

  // 7 x 24 heatmap, indexed [dayOfWeek][hour], UTC.
  const heatmap: number[][] = Array.from({ length: 7 }, () => Array(24).fill(0));

  for (const o of orders) {
    byStatus[o.status] = (byStatus[o.status] ?? 0) + 1;
    heatmap[o.createdAt.getUTCDay()][o.createdAt.getUTCHours()]++;

    if (o.status === 'COMPLETED') {
      const completedAt = o.events[0]?.createdAt;
      if (completedAt) {
        holdDurations.push((completedAt.getTime() - o.createdAt.getTime()) / 3_600_000);
      }
      if (o.item) {
        const cat = o.item.category;
        (timeToSaleByCategory[cat] ??= []).push(
          (o.createdAt.getTime() - o.item.createdAt.getTime()) / 3_600_000,
        );
      }
    }
  }

  const total = orders.length;
  const completed = byStatus.COMPLETED ?? 0;
  const cancelled = byStatus.CANCELLED ?? 0;
  const refunded = (byStatus.REFUNDED ?? 0) + (byStatus.PARTIAL_REFUND ?? 0);

  res.json({
    days,
    totals: {
      orders: total,
      completed,
      cancelled,
      refunded,
      held: byStatus.HELD ?? 0,
      // Rates are null rather than 0 when there is nothing to divide by. A cancellation
      // rate of "0%" on an empty window is a lie; "no data" is the truth.
      cancellationRate: pct(cancelled, total),
      refundRate: pct(refunded, total),
      completionRate: pct(completed, total),
    },
    byStatus: Object.entries(byStatus).map(([status, count]) => ({ status, count })),
    holdTiming: {
      // Policy is a fixed 24h hold (Analyzation.md §9). Comparing observed against policy
      // is really a check that the auto-release cron is firing on schedule.
      policyHours: 24,
      measuredFrom: 'order_events completion row',
      sampleSize: holdDurations.length,
      // One decimal: this is read as "about a day", and 24.38 implies precision the
      // five-minute cron cadence does not support.
      medianObservedHours:
        median(holdDurations) === null ? null : Math.round(median(holdDurations)! * 10) / 10,
      // An hour of slack over the 24h policy: the cron runs every 5 minutes, so a genuine
      // release lands a few minutes late, not an hour. Anything past 25h means the cron
      // is actually lagging, which is the thing worth alerting on.
      overPolicyCount: holdDurations.filter((h) => h > 25).length,
    },
    timeToSaleByCategory: Object.entries(timeToSaleByCategory)
      .map(([category, hours]) => ({
        category,
        sales: hours.length,
        medianHours: median(hours),
      }))
      .sort((a, b) => b.sales - a.sales),
    heatmap,
  });
});

// ═══════════════════════════════════════════════════════════════════════════════
// ADMIN-METRICS.md §2.3 — the CV verification pipeline
// ═══════════════════════════════════════════════════════════════════════════════

interface ClassificationPayload {
  decision?: string;
  confidence?: number;
  quality_issues?: { passed?: boolean; issues?: string[] }[];
}

router.get('/verification', authenticate, adminOnly, async (req: AuthRequest, res: Response) => {
  const days = windowDays(req);
  const from = since(days);

  const [captures, refunds] = await Promise.all([
    prisma.cameraCapture.findMany({
      where: { createdAt: { gte: from } },
      select: { captureType: true, classificationResult: true, createdAt: true },
    }),
    prisma.refund.findMany({
      where: { requestedAt: { gte: from } },
      select: { status: true, classificationResult: true },
    }),
  ]);

  // ── Quality gate ────────────────────────────────────────────────────────────
  let placementTotal = 0;
  let placementFailed = 0;
  const failureReasons: Record<string, number> = {};

  for (const c of captures) {
    if (c.captureType !== 'PLACEMENT') continue;
    placementTotal++;
    const payload = c.classificationResult as ClassificationPayload | null;
    const failed =
      payload?.decision === 'RETRY' ||
      (payload?.quality_issues ?? []).some((q) => q.passed === false);
    if (failed) {
      placementFailed++;
      for (const q of payload?.quality_issues ?? []) {
        for (const issue of q.issues ?? []) {
          failureReasons[issue] = (failureReasons[issue] ?? 0) + 1;
        }
      }
    }
  }

  // ── Confidence histogram, bucketed on Analyzation.md §10's decision thresholds ──
  // The score field is `confidence` (0-100), verified against the Python service's
  // VerificationResponse. A RETRY never reached scoring, so it is excluded rather than
  // counted as a zero — which would pile a fake spike into the lowest bucket.
  const BUCKET_SIZE = 5;
  const histogram = Array.from({ length: 100 / BUCKET_SIZE }, (_, i) => ({
    from: i * BUCKET_SIZE,
    to: (i + 1) * BUCKET_SIZE,
    count: 0,
    band: (i + 1) * BUCKET_SIZE <= 60 ? 'auto-deny' : i * BUCKET_SIZE >= 85 ? 'auto-approve' : 'manual-review',
  }));

  const bands = { autoApprove: 0, manualReview: 0, autoDeny: 0 };
  let scored = 0;

  for (const r of refunds) {
    const payload = r.classificationResult as ClassificationPayload | null;
    if (!payload || payload.decision === 'RETRY' || typeof payload.confidence !== 'number') continue;
    const score = payload.confidence;
    scored++;

    const idx = Math.min(Math.floor(score / BUCKET_SIZE), histogram.length - 1);
    histogram[idx].count++;

    if (score >= 85) bands.autoApprove++;
    else if (score >= 60) bands.manualReview++;
    else bands.autoDeny++;
  }

  // ── Admin override rate on the manual-review band ────────────────────────────
  // Of refunds whose score landed in 60-84 (the band a human has to decide), how did the
  // human actually decide? This measures whether the model's uncertainty band is
  // well-calibrated, which is the whole point of having one.
  let pendingBandTotal = 0;
  let pendingBandApproved = 0;
  let pendingBandDenied = 0;
  let pendingBandUnresolved = 0;

  for (const r of refunds) {
    const payload = r.classificationResult as ClassificationPayload | null;
    const score = payload?.confidence;
    if (typeof score !== 'number' || score < 60 || score >= 85) continue;
    pendingBandTotal++;
    if (r.status === 'APPROVED' || r.status === 'PARTIAL_APPROVED') pendingBandApproved++;
    else if (r.status === 'DENIED') pendingBandDenied++;
    else pendingBandUnresolved++;
  }

  const resolved = pendingBandApproved + pendingBandDenied;

  res.json({
    days,
    qualityGate: {
      placementCaptures: placementTotal,
      failed: placementFailed,
      rejectionRatePercent: pct(placementFailed, placementTotal),
      reasons: Object.entries(failureReasons)
        .map(([reason, count]) => ({ reason, count }))
        .sort((a, b) => b.count - a.count),
    },
    classification: {
      scoredRefunds: scored,
      thresholds: { autoApprove: 85, manualReview: 60 },
      bands,
      automationRatePercent: pct(bands.autoApprove + bands.autoDeny, scored),
      histogram,
    },
    adminOverride: {
      pendingBandTotal,
      approved: pendingBandApproved,
      denied: pendingBandDenied,
      unresolved: pendingBandUnresolved,
      approvalRatePercent: pct(pendingBandApproved, resolved),
    },
  });
});

// ═══════════════════════════════════════════════════════════════════════════════
// ADMIN-METRICS.md §2.4 — inventory and catalogue health
// ═══════════════════════════════════════════════════════════════════════════════

router.get('/inventory', authenticate, adminOnly, async (req: AuthRequest, res: Response) => {
  const agingThresholdDays = Math.min(Number(req.query.agingDays) || 14, 365);
  const agingCutoff = since(agingThresholdDays);
  const expiringWithinDays = Math.min(Number(req.query.expiringDays) || 7, 90);
  const expiringCutoff = new Date(Date.now() + expiringWithinDays * DAY_MS);

  const [items, plans] = await Promise.all([
    prisma.item.findMany({
      select: {
        id: true,
        title: true,
        category: true,
        condition: true,
        price: true,
        status: true,
        slotId: true,
        createdAt: true,
        subscriptionEndsAt: true,
        subscriptionPlan: { select: { planKey: true, name: true, price: true } },
        seller: { select: { id: true, fullName: true } },
      },
    }),
    prisma.lockerSubscriptionPlan.findMany({ orderBy: { durationDays: 'asc' } }),
  ]);

  const byCategory: Record<string, { category: string; count: number; totalValue: number }> = {};
  const byCondition: Record<string, { condition: string; count: number }> = {};
  const byStatus: Record<string, number> = {};
  const planMix: Record<string, { planKey: string; name: string; count: number; revenue: number }> = {};

  for (const p of plans) {
    planMix[p.planKey] = { planKey: p.planKey, name: p.name, count: 0, revenue: 0 };
  }

  for (const i of items) {
    const price = i.price.toNumber();
    byCategory[i.category] ??= { category: i.category, count: 0, totalValue: 0 };
    byCategory[i.category].count++;
    byCategory[i.category].totalValue += price;

    byCondition[i.condition] ??= { condition: i.condition, count: 0 };
    byCondition[i.condition].count++;

    byStatus[i.status] = (byStatus[i.status] ?? 0) + 1;

    const key = i.subscriptionPlan?.planKey;
    if (key && planMix[key]) {
      planMix[key].count++;
      planMix[key].revenue += i.subscriptionPlan!.price.toNumber();
    }
  }

  const active = items.filter((i) => i.status === 'ACTIVE');

  const aging = active
    .filter((i) => i.createdAt < agingCutoff)
    .map((i) => ({
      id: i.id,
      title: i.title,
      category: i.category,
      price: i.price.toNumber(),
      slotId: i.slotId,
      seller: i.seller?.fullName ?? null,
      listedAt: i.createdAt,
      ageDays: Math.floor((Date.now() - i.createdAt.getTime()) / DAY_MS),
    }))
    .sort((a, b) => b.ageDays - a.ageDays);

  // An operational worklist, not a metric: which rentals are about to lapse, so the slot
  // can be reclaimed (or the seller nudged) before it happens.
  const expiringSoon = active
    .filter((i) => i.subscriptionEndsAt && i.subscriptionEndsAt <= expiringCutoff)
    .map((i) => ({
      id: i.id,
      title: i.title,
      slotId: i.slotId,
      seller: i.seller?.fullName ?? null,
      expiresAt: i.subscriptionEndsAt,
      daysLeft: Math.ceil((i.subscriptionEndsAt!.getTime() - Date.now()) / DAY_MS),
    }))
    .sort((a, b) => a.daysLeft - b.daysLeft);

  res.json({
    totals: {
      items: items.length,
      active: active.length,
      byStatus: Object.entries(byStatus).map(([status, count]) => ({ status, count })),
    },
    byCategory: Object.values(byCategory)
      .map((c) => ({ ...c, totalValue: round2(c.totalValue), averagePrice: round2(c.totalValue / c.count) }))
      .sort((a, b) => b.count - a.count),
    byCondition: Object.values(byCondition).sort((a, b) => b.count - a.count),
    planMix: Object.values(planMix).map((p) => ({ ...p, revenue: round2(p.revenue) })),
    aging: { thresholdDays: agingThresholdDays, count: aging.length, items: aging.slice(0, 50) },
    expiringSoon: { withinDays: expiringWithinDays, count: expiringSoon.length, items: expiringSoon.slice(0, 50) },
  });
});

// ═══════════════════════════════════════════════════════════════════════════════
// ADMIN-METRICS.md §2.5 — financial health (liabilities, not revenue)
// ═══════════════════════════════════════════════════════════════════════════════

router.get('/financial-health', authenticate, adminOnly, async (req: AuthRequest, res: Response) => {
  const days = windowDays(req);
  const from = since(days);

  const [floatAgg, topups, payments, pendingCashouts] = await Promise.all([
    prisma.user.aggregate({ _sum: { walletBalance: true }, _count: true }),
    prisma.walletTransaction.findMany({
      where: { type: 'TOP_UP', createdAt: { gte: from } },
      select: { amount: true, createdAt: true },
      orderBy: { createdAt: 'asc' },
    }),
    prisma.paymongoPayment.findMany({
      where: { createdAt: { gte: from } },
      select: { status: true, amount: true, paymentMethod: true, createdAt: true },
    }),
    prisma.cashoutRequest.aggregate({
      where: { status: { in: ['PENDING', 'PROCESSING'] } },
      _sum: { amount: true },
      _count: true,
    }),
  ]);

  const byDay: Record<string, { date: string; count: number; total: number }> = {};
  for (const t of topups) {
    const d = dayKey(t.createdAt);
    byDay[d] ??= { date: d, count: 0, total: 0 };
    byDay[d].count++;
    byDay[d].total += t.amount.toNumber();
  }

  const paid = payments.filter((p) => p.status === 'paid');
  const byMethod: Record<string, { method: string; total: number; paid: number }> = {};
  for (const p of payments) {
    byMethod[p.paymentMethod] ??= { method: p.paymentMethod, total: 0, paid: 0 };
    byMethod[p.paymentMethod].total++;
    if (p.status === 'paid') byMethod[p.paymentMethod].paid++;
  }

  res.json({
    days,
    liabilities: {
      // Money the platform owes back to users, sitting in wallets. Neither /commissions
      // nor /payouts surfaces this, and it is the number that matters most once real money
      // is moving on a self-hosted system with no payment-provider dashboard to fall back on.
      platformFloat: round2(floatAgg._sum.walletBalance?.toNumber() ?? 0),
      walletHolders: floatAgg._count,
      pendingCashouts: {
        count: pendingCashouts._count,
        total: round2(pendingCashouts._sum.amount?.toNumber() ?? 0),
      },
    },
    topUps: {
      count: topups.length,
      total: round2(topups.reduce((s, t) => s + t.amount.toNumber(), 0)),
      rows: Object.values(byDay)
        .sort((a, b) => a.date.localeCompare(b.date))
        .map((r) => ({ ...r, total: round2(r.total) })),
    },
    payments: {
      attempted: payments.length,
      succeeded: paid.length,
      successRatePercent: pct(paid.length, payments.length),
      byStatus: Object.entries(
        payments.reduce<Record<string, number>>((acc, p) => {
          acc[p.status] = (acc[p.status] ?? 0) + 1;
          return acc;
        }, {}),
      ).map(([status, count]) => ({ status, count })),
      byMethod: Object.values(byMethod).map((m) => ({
        ...m,
        successRatePercent: pct(m.paid, m.total),
      })),
    },
  });
});

// ═══════════════════════════════════════════════════════════════════════════════
// ADMIN-METRICS.md §2.6 — users and growth
// ═══════════════════════════════════════════════════════════════════════════════

router.get('/users', authenticate, adminOnly, async (req: AuthRequest, res: Response) => {
  const days = windowDays(req, 90);
  const from = since(days);

  const [users, newUsers, completedOrders] = await Promise.all([
    prisma.user.findMany({ select: { id: true, role: true, isVerified: true, fullName: true } }),
    prisma.user.findMany({
      where: { createdAt: { gte: from } },
      select: { role: true, createdAt: true },
      orderBy: { createdAt: 'asc' },
    }),
    prisma.order.findMany({
      where: { status: { in: ['COMPLETED', 'REFUNDED', 'PARTIAL_REFUND'] } },
      select: { buyerId: true, sellerId: true, amount: true },
    }),
  ]);

  const byRole: Record<string, number> = {};
  for (const u of users) byRole[u.role] = (byRole[u.role] ?? 0) + 1;

  const signups: Record<string, Record<string, number>> = {};
  for (const u of newUsers) {
    const d = dayKey(u.createdAt);
    signups[d] ??= {};
    signups[d][u.role] = (signups[d][u.role] ?? 0) + 1;
  }

  const buyerOrders: Record<string, { count: number; spend: number }> = {};
  const sellerOrders: Record<string, { count: number; earned: number }> = {};
  for (const o of completedOrders) {
    const amt = o.amount.toNumber();
    buyerOrders[o.buyerId] ??= { count: 0, spend: 0 };
    buyerOrders[o.buyerId].count++;
    buyerOrders[o.buyerId].spend += amt;

    sellerOrders[o.sellerId] ??= { count: 0, earned: 0 };
    sellerOrders[o.sellerId].count++;
    sellerOrders[o.sellerId].earned += amt;
  }

  const nameOf = (id: string) => users.find((u) => u.id === id)?.fullName ?? 'Unknown';

  const repeatBuyers = Object.values(buyerOrders).filter((b) => b.count > 1).length;
  const activeBuyers = Object.keys(buyerOrders).length;
  const repeatSellers = Object.values(sellerOrders).filter((s) => s.count > 1).length;
  const activeSellers = Object.keys(sellerOrders).length;

  res.json({
    days,
    totals: {
      users: users.length,
      byRole: Object.entries(byRole).map(([role, count]) => ({ role, count })),
      verified: users.filter((u) => u.isVerified).length,
      unverified: users.filter((u) => !u.isVerified).length,
      // On a campus marketplace an unverified-heavy base is a trust/fraud signal, which is
      // why this is a headline number rather than buried in the user table.
      verifiedPercent: pct(users.filter((u) => u.isVerified).length, users.length),
    },
    signups: Object.entries(signups)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, roles]) => ({ date, ...roles })),
    engagement: {
      activeBuyers,
      repeatBuyers,
      repeatBuyerRatePercent: pct(repeatBuyers, activeBuyers),
      activeSellers,
      repeatSellers,
      repeatSellerRatePercent: pct(repeatSellers, activeSellers),
    },
    topSellers: Object.entries(sellerOrders)
      .map(([id, s]) => ({ userId: id, name: nameOf(id), sales: s.count, earned: round2(s.earned) }))
      .sort((a, b) => b.earned - a.earned)
      .slice(0, 10),
    topBuyers: Object.entries(buyerOrders)
      .map(([id, b]) => ({ userId: id, name: nameOf(id), purchases: b.count, spend: round2(b.spend) }))
      .sort((a, b) => b.spend - a.spend)
      .slice(0, 10),
  });
});

// ═══════════════════════════════════════════════════════════════════════════════
// Money on hand — owner request 2026-10-26: "show current money on hand, current balance,
// returnee money, money people owe". All-time, not windowed: these are balances.
//
// Money moves ONLY by admin action (docs/decisions/manual-money-only.md), so real cash
// crosses the boundary in exactly two places: an approved top-up (in) and a cashout marked
// paid (out). Everything else is the platform moving that money between wallets. The books
// check below says whether every peso of cash on hand is accounted for.
// ═══════════════════════════════════════════════════════════════════════════════

const sum = (agg: { _sum: { amount: { toNumber(): number } | null } }) => agg._sum.amount?.toNumber() ?? 0;

router.get('/money', authenticate, adminOnly, async (_req: AuthRequest, res: Response) => {
  const [
    topUpsPaid, topUpsPending, cashoutsPaid, cashoutsOpen, wallets, walletHolders,
    escrow, refundsReturned, refundsOpen, commissionPos, commissionNeg, slotFees,
    recentTopUps, recentCashouts, penaltiesPaid, penaltiesGcash,
  ] = await Promise.all([
    prisma.paymongoPayment.aggregate({ where: { status: 'paid' }, _sum: { amount: true }, _count: true }),
    prisma.paymongoPayment.aggregate({ where: { status: 'pending', paymentMethod: 'manual' }, _sum: { amount: true }, _count: true }),
    prisma.cashoutRequest.aggregate({ where: { status: 'PAID' }, _sum: { amount: true }, _count: true }),
    prisma.cashoutRequest.aggregate({ where: { status: { in: ['PENDING', 'PROCESSING'] } }, _sum: { amount: true }, _count: true }),
    prisma.user.aggregate({ _sum: { walletBalance: true } }),
    prisma.user.count({ where: { walletBalance: { gt: 0 } } }),
    prisma.order.aggregate({ where: { status: { in: ['HELD', 'REFUND_REQUESTED'] } }, _sum: { amount: true }, _count: true }),
    prisma.refund.aggregate({ where: { status: { in: ['APPROVED', 'PARTIAL_APPROVED'] } }, _sum: { buyerRefundAmount: true }, _count: true }),
    prisma.refund.aggregate({ where: { status: { in: ['REQUESTED', 'PROCESSING'] } }, _sum: { amount: true }, _count: true }),
    // COMMISSION rows exist with both signs (older rows negative on the seller's ledger,
    // completeOrder writes them positive); the platform earned the magnitude either way.
    prisma.walletTransaction.aggregate({ where: { type: 'COMMISSION', amount: { gt: 0 } }, _sum: { amount: true } }),
    prisma.walletTransaction.aggregate({ where: { type: 'COMMISSION', amount: { lt: 0 } }, _sum: { amount: true } }),
    prisma.walletTransaction.aggregate({ where: { type: 'SLOT_RENTAL' }, _sum: { amount: true }, _count: true }),
    prisma.paymongoPayment.findMany({
      where: { status: 'paid' },
      orderBy: { completedAt: 'desc' },
      take: 10,
      select: { id: true, amount: true, completedAt: true, checkoutSessionId: true, user: { select: { fullName: true } } },
    }),
    prisma.cashoutRequest.findMany({
      where: { status: 'PAID' },
      orderBy: { processedAt: 'desc' },
      take: 10,
      select: { id: true, amount: true, processedAt: true, method: true, user: { select: { fullName: true } } },
    }),
    // Phase 5E E3: penalties paid from wallets are the platform's (docs/decisions/penalties-and-manual-payments.md).
    prisma.walletTransaction.aggregate({ where: { type: 'PENALTY' }, _sum: { amount: true }, _count: true }),
    // Phase 5E E6: penalties paid by GCash (an accepted proof) are cash in AND earned (docs/decisions/gcash-qr-and-proofs.md).
    prisma.paymentProof.aggregate({ where: { kind: 'PENALTY', status: 'ACCEPTED' }, _sum: { amount: true }, _count: true }),
  ]);

  const gcashPenalties = sum(penaltiesGcash);
  const cashIn = sum(topUpsPaid) + gcashPenalties;
  const cashOut = sum(cashoutsPaid);
  const cashOnHand = cashIn - cashOut;
  const walletTotal = wallets._sum.walletBalance?.toNumber() ?? 0;
  const toSend = sum(cashoutsOpen);
  const held = sum(escrow);
  const commission = sum(commissionPos) - sum(commissionNeg);
  const slot = sum(slotFees);
  const penalties = sum(penaltiesPaid) + gcashPenalties;
  const earned = commission + slot + penalties;
  const accountedFor = walletTotal + toSend + held + earned;

  const movements = [
    ...recentTopUps.map((t) => ({
      kind: 'in' as const, id: t.id, amount: round2(t.amount.toNumber()), at: t.completedAt,
      who: t.user.fullName, detail: `Top-up ${t.checkoutSessionId}`,
    })),
    ...recentCashouts.map((c) => ({
      kind: 'out' as const, id: c.id, amount: round2(c.amount.toNumber()), at: c.processedAt,
      who: c.user.fullName, detail: `Cashout via ${c.method}`,
    })),
  ]
    .sort((a, b) => (b.at?.getTime() ?? 0) - (a.at?.getTime() ?? 0))
    .slice(0, 12);

  res.json({
    cash: {
      onHand: round2(cashOnHand),
      receivedTotal: round2(cashIn), receivedCount: topUpsPaid._count + penaltiesGcash._count,
      sentTotal: round2(cashOut), sentCount: cashoutsPaid._count,
    },
    owedToUsers: {
      walletBalances: round2(walletTotal), walletHolders,
      cashoutsToSend: round2(toSend), cashoutsToSendCount: cashoutsOpen._count,
      total: round2(walletTotal + toSend),
    },
    escrow: { held: round2(held), orders: escrow._count },
    refunds: {
      returnedToBuyers: round2(refundsReturned._sum.buyerRefundAmount?.toNumber() ?? 0),
      returnedCount: refundsReturned._count,
      pending: round2(sum(refundsOpen)), pendingCount: refundsOpen._count,
    },
    expectedIn: { topUpsAwaiting: round2(sum(topUpsPending)), count: topUpsPending._count },
    earned: { total: round2(earned), commission: round2(commission), slotFees: round2(slot), penalties: round2(penalties) },
    // Should be 0. Positive: cash with no matching obligation. Negative: obligations with no
    // matching cash, e.g. balances created outside an approved top-up (seed or demo accounts).
    books: { accountedFor: round2(accountedFor), difference: round2(cashOnHand - accountedFor) },
    recentMovements: movements,
  });
});

export default router;
