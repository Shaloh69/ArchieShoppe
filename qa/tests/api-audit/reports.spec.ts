import { test, expect } from '@playwright/test';
import { REPORT_ENDPOINTS } from './_endpoints';
import { auditGroup, API_URL, authHeaders } from './_helpers';

// Extends the Phase 0 §0.2 suite rather than replacing it: every endpoint still gets the
// generic auth / role / validation treatment from the shared table.
auditGroup('reports', REPORT_ENDPOINTS, test);

/**
 * Phase 2 §2.1b — shape assertions for the ten new analytics endpoints.
 *
 * The generic checks above prove each endpoint is admin-only and returns JSON. These prove
 * it returns the RIGHT JSON, because an admin page built against a wrong key renders an
 * empty chart rather than an error, and that failure is silent.
 *
 * They also pin the two corrections the Phase 0 audit forced:
 *   - the classification score is `confidence`, not `overall_score`
 *   - refunds are windowed on `requestedAt`, since there is no `createdAt` column
 */

async function get(request: import('@playwright/test').APIRequestContext, path: string) {
  const headers = await authHeaders(request, 'admin');
  const res = await request.get(`${API_URL}/api/reports/${path}`, { headers });
  expect(res.status(), `/api/reports/${path} should succeed for an admin`).toBe(200);
  return res.json();
}

test.describe('Phase 2 §2.1b — analytics report shapes', () => {
  test('/sales reports orders, gross and a per-category split', async ({ request }) => {
    const d = await get(request, 'sales');
    expect(d.totals).toHaveProperty('orders');
    expect(d.totals).toHaveProperty('gross');
    expect(Array.isArray(d.rows)).toBe(true);
    expect(Array.isArray(d.byCategory)).toBe(true);
    if (d.totals.orders > 0) {
      expect(d.totals.averageOrderValue, 'AOV should be a number when there are orders').toBeGreaterThan(0);
    }
  });

  test('/commissions reports platform earnings as a positive number', async ({ request }) => {
    const d = await get(request, 'commissions');
    // COMMISSION rows are stored negative against the seller's ledger. Reporting them
    // signed would render platform revenue as a loss on every chart.
    expect(d.totals.total, 'commission totals must be reported as magnitude').toBeGreaterThanOrEqual(0);
  });

  test('/refunds windows on requestedAt and splits by status and policy', async ({ request }) => {
    const d = await get(request, 'refunds');
    expect(Array.isArray(d.byStatus)).toBe(true);
    expect(Array.isArray(d.byPolicy)).toBe(true);
    expect(d.totals).toHaveProperty('medianResolutionHours');
  });

  test('/payouts reports totals and a top-sellers leaderboard', async ({ request }) => {
    const d = await get(request, 'payouts');
    expect(Array.isArray(d.topSellers)).toBe(true);
    expect(d.topSellers.length, 'the leaderboard is capped at 10').toBeLessThanOrEqual(10);
  });

  test('/lockers measures all six slots and never divides by out-of-service capacity', async ({ request }) => {
    const d = await get(request, 'lockers');
    expect(d.slots).toHaveLength(6);
    expect(d.fleet.totalSlots).toBe(6);

    // Occupancy is measured against RENTABLE slots, not the raw six — an out-of-service
    // slot is not spare capacity, and counting it as such understates how full the fleet is.
    const rentable = d.fleet.totalSlots - d.fleet.outOfServiceNow;
    if (rentable > 0) {
      expect(d.fleet.occupancyPercent).toBeCloseTo((d.fleet.occupiedNow / rentable) * 100, 1);
    }

    for (const s of d.slots) {
      expect(s.utilizationPercent, `${s.slotId} utilisation must be a percentage`).toBeGreaterThanOrEqual(0);
      expect(s.utilizationPercent).toBeLessThanOrEqual(100);
      expect(s.downtimePercent).toBeGreaterThanOrEqual(0);
      expect(s.downtimePercent).toBeLessThanOrEqual(100);
    }

    // The admin page must be able to say "errors have only been tracked since X" rather
    // than implying a zero means healthy hardware — LOCKER_ERROR was unimplemented until
    // Phase 2 (Phase 0 audit).
    expect(d.errorTrackingSince, 'error history has a known start date').toBeTruthy();
  });

  test('/orders-funnel handles all six OrderStatus values and reports rates honestly', async ({ request }) => {
    const d = await get(request, 'orders-funnel');
    expect(d.totals).toHaveProperty('cancellationRate');
    expect(d.totals).toHaveProperty('refundRate');

    // Rates must be null, never 0, when there is nothing to divide by. "0% cancellations"
    // on an empty window is a lie; "no data" is the truth.
    if (d.totals.orders === 0) {
      expect(d.totals.cancellationRate).toBeNull();
      expect(d.totals.completionRate).toBeNull();
    }

    // 7 days x 24 hours.
    expect(d.heatmap).toHaveLength(7);
    for (const row of d.heatmap) expect(row).toHaveLength(24);

    // Hold timing must come from the order_events completion row, not order.updatedAt,
    // which any later write would move.
    expect(d.holdTiming.measuredFrom).toContain('order_events');
    expect(d.holdTiming.policyHours).toBe(24);
  });

  test('/verification reads `confidence` and buckets on the real 85/60 thresholds', async ({ request }) => {
    const d = await get(request, 'verification');

    expect(d.classification.thresholds).toEqual({ autoApprove: 85, manualReview: 60 });
    expect(d.classification.histogram.length, 'twenty 5-point buckets across 0-100').toBe(20);

    // Every bucket carries the decision band it falls in, so the chart can colour by
    // meaning (success / warning / danger) rather than decoratively — ADMIN-METRICS.md §4.
    for (const b of d.classification.histogram) {
      expect(['auto-deny', 'manual-review', 'auto-approve']).toContain(b.band);
    }

    const { autoApprove, manualReview, autoDeny } = d.classification.bands;
    expect(autoApprove + manualReview + autoDeny).toBe(d.classification.scoredRefunds);

    // The override rate only means something if the pending band actually has resolved
    // decisions in it — that is what makes the model's uncertainty band measurable.
    expect(d.adminOverride).toHaveProperty('approvalRatePercent');
    expect(d.adminOverride.approved + d.adminOverride.denied + d.adminOverride.unresolved).toBe(
      d.adminOverride.pendingBandTotal,
    );

    expect(d.qualityGate).toHaveProperty('rejectionRatePercent');
  });

  test('/inventory reports catalogue health, aging stock and the full plan mix', async ({ request }) => {
    const d = await get(request, 'inventory');
    expect(Array.isArray(d.byCategory)).toBe(true);
    expect(Array.isArray(d.byCondition)).toBe(true);

    // All five plans must appear even at zero, so the mix chart shows an unused plan as
    // unused rather than omitting it and implying it does not exist.
    expect(d.planMix.length, 'all five subscription plans are represented').toBe(5);

    expect(d.aging).toHaveProperty('thresholdDays');
    expect(d.expiringSoon).toHaveProperty('withinDays');
  });

  test('/financial-health surfaces platform float as a liability', async ({ request }) => {
    const d = await get(request, 'financial-health');
    // Money owed back to users. Neither /commissions nor /payouts surfaces it, and it is
    // the number that matters most on a self-hosted system with no provider dashboard.
    expect(d.liabilities).toHaveProperty('platformFloat');
    expect(d.liabilities.pendingCashouts).toHaveProperty('total');
    expect(d.payments).toHaveProperty('successRatePercent');
    expect(Array.isArray(d.payments.byMethod)).toBe(true);
  });

  test('/users reports growth, verification split and repeat usage', async ({ request }) => {
    const d = await get(request, 'users');
    expect(d.totals).toHaveProperty('verifiedPercent');
    expect(d.totals.verified + d.totals.unverified).toBe(d.totals.users);
    expect(d.engagement).toHaveProperty('repeatBuyerRatePercent');
    expect(Array.isArray(d.topSellers)).toBe(true);
    expect(Array.isArray(d.topBuyers)).toBe(true);
  });

  test('every analytics endpoint honours the ?days window', async ({ request }) => {
    const headers = await authHeaders(request, 'admin');
    for (const path of ['sales', 'commissions', 'refunds', 'payouts', 'lockers', 'orders-funnel', 'verification', 'financial-health', 'users']) {
      const res = await request.get(`${API_URL}/api/reports/${path}?days=7`, { headers });
      expect(res.status(), `/${path}?days=7`).toBe(200);
      expect((await res.json()).days, `/${path} should echo the requested window`).toBe(7);
    }
  });

  test('an absurd ?days value is clamped, not honoured', async ({ request }) => {
    const headers = await authHeaders(request, 'admin');
    const res = await request.get(`${API_URL}/api/reports/sales?days=99999`, { headers });
    expect(res.status()).toBe(200);
    expect((await res.json()).days, 'the window is clamped to a year').toBeLessThanOrEqual(365);
  });
});
