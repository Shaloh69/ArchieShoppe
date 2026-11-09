import { test } from '@playwright/test';
import { expectLoadingStateScreenshot, expectRouteScreenshot, loginAs, serveFixture } from './_visual-helpers';

/**
 * Phase 5 §5.3 — pixel-diff regression baselines for every admin route (Phase 2's own
 * checklist). See shop-visual.spec.ts for the shared strategy note, and
 * _visual-helpers.ts's loginAs() doc comment for why each test logs in fresh rather than
 * sharing a saved storageState (refresh-token rotation makes sharing one race).
 */

test('auth/login', async ({ page }) => {
  await expectRouteScreenshot(page, '/auth/login', 'admin-auth-login.png');
});

test.describe('admin — authenticated routes', () => {
  test.beforeEach(async ({ page }) => {
    await loginAs(page, 'admin');
  });

  // maskTableBody: true for every route whose <Table> lists real, constantly-churning
  // rows from this shared dev DB (see _visual-helpers.ts's expectRouteScreenshot doc).
  // /lockers (a fixed 6-cell fleet grid), /monitor, /settings, /kiosk-ads (admin-owned
  // content, not auto-growing) and most /analytics/* pages are real exceptions — their
  // content is NOT test-churn-driven, so left unmasked deliberately, not an oversight.
  //
  // /analytics/inventory is fullPage:false for a measured, different reason: its "Aging
  // listings" worklist (client/admin/app/(workspace)/analytics/inventory/page.tsx,
  // `aging.items.slice(0, 8)`) is a plain list, not a <table> maskTableBody can target,
  // and its real row COUNT varies with live DB churn — that changes the page's total
  // HEIGHT, not just pixels within a fixed area, which `mask` cannot paper over (a
  // dimension mismatch fails toHaveScreenshot before any pixel comparison even runs).
  // Confirmed by measurement: this page genuinely diffed 1440x1121 vs 1440x1161 between
  // two runs with zero app changes in between. Capturing just the viewport keeps the
  // regression check meaningful for the stable KPI/chart area above the fold.
  const routes: Array<[path: string, name: string, maskTableBody?: boolean, fullPage?: boolean]> = [
    ['/overview', 'admin-overview.png', true],
    ['/lockers', 'admin-lockers.png'],
    ['/monitor', 'admin-monitor.png'],
    ['/listings', 'admin-listings.png', true],
    ['/transactions', 'admin-transactions.png', true],
    ['/top-ups', 'admin-top-ups.png', true],
    ['/cashouts', 'admin-cashouts.png', true],
    ['/refunds', 'admin-refunds.png', true],
    ['/users', 'admin-users.png', true],
    ['/audit', 'admin-audit.png', true],
    ['/settings', 'admin-settings.png'],
    ['/analytics/verification', 'admin-analytics-verification.png'],
    ['/analytics/inventory', 'admin-analytics-inventory.png', false, false],
    ['/kiosk-ads', 'admin-kiosk-ads.png'],
  ];

  // Frozen real responses (qa/scripts/capture-visual-fixtures.ts) for the routes whose data
  // only ever grows here: every kiosk buy-flow run adds an order and a refund, so /overview's
  // KPIs and both pages' table heights drifted past the tolerance with no app change
  // (measured 2026-10-29: orders 90 -> 112, pending refunds 4 -> 5).
  const frozen: Record<string, Array<[apiPath: string, fixture: string]>> = {
    '/overview': [
      ['/api/reports/overview', 'admin-overview.json'],
      ['/api/orders/admin/all?status=HELD&limit=10', 'admin-orders-held-10.json'],
      ['/api/refunds/admin/all?status=PENDING&limit=10', 'admin-refunds-pending-10.json'],
      ['/api/lockers', 'admin-lockers.json'],
      // Phase 5E E8.1: the "Waiting on you" row (GET /api/reports/queue), frozen like the KPIs above it.
      ['/api/reports/queue', 'admin-reports-queue.json'],
    ],
    // Frozen 2026-11-08 (Phase 5E): both drifted with the shared dev DB alone (the diff was rows and counts, the chrome
    // unchanged), so their baselines were re-read and re-taken once on these responses.
    // Rebuilt 2026-11-10 (Phase 5E E8.3, design/references/pages/admin-users/): the page asks for the newest 200; same frozen rows.
    '/users': [['/api/users/admin/all?limit=200', 'admin-users-all.json']],
    // Rebuilt 2026-11-10 by the owner's request (Phase 5E E8.2, design/references/pages/admin-lockers/): the page now also reads
    // the 30-day report and the camera status, and the board's state from the admin socket (mocked below), all frozen here; its
    // states are covered in full by qa/tests/visual/redesign/admin/pages-lockers.visual.spec.ts.
    '/lockers': [
      ['/api/lockers', 'admin-lockers.json'],
      ['/api/reports/lockers?days=30', 'admin-reports-lockers-30.json'],
      ['/api/lockers/camera-status', 'admin-camera-status.json'],
    ],
    // The page asks for 30 days; it is served the real 90-day response (populated charts; the page never prints `days`).
    '/analytics/verification': [['/api/reports/verification?days=30', 'admin-reports-verification-90.json']],
    // Frozen 2026-11-08 (session 13): a waiting top-up left by a works run and the growing approved count moved it; the
    // fixture holds the baseline's own numbers (0 waiting, 258 approved, 43 rejected), so the baseline was not touched.
    '/top-ups': [['/api/wallet/admin/top-ups?status=pending&limit=50', 'admin-top-ups-pending-50.json']],
    '/refunds': [
      ['/api/reports/overview', 'admin-overview.json'],
      ['/api/refunds/admin/all?status=PENDING', 'admin-refunds-pending.json'],
      ['/api/lockers', 'admin-lockers.json'],
    ],
  };

  for (const [path, name, maskTableBody, fullPage] of routes) {
    test(path, async ({ page }) => {
      for (const [apiPath, fixture] of frozen[path] ?? []) await serveFixture(page, apiPath, fixture);
      if (path === '/lockers') {
        // The board's state arrives on the admin socket; a fixed "offline" keeps the health row the same every run.
        await page.routeWebSocket(/\/ws\/admin/, (ws) => {
          ws.onMessage(() => {});
          ws.send(JSON.stringify({ type: 'ESP_HEALTH', connected: false, deviceId: 'Kiosk-1', lastSeen: 0, heartbeatCount: 0, rssi: null, uptime: null, freeHeap: null, slots: [] }));
        });
      }
      await expectRouteScreenshot(page, path, name, { maskTableBody, fullPage });
    });
  }

  // /money (owner request 2026-10-26). Its live numbers move on every API test run (each
  // run approves throwaway top-ups), so a baseline of live data would fail every time.
  // These serve a fixed GET /api/reports/money response instead: the check is the page's
  // layout and wording for a balanced and an unbalanced set of books, not today's totals
  // (the totals themselves are pinned against the DB by the API audit's money checks).
  const money = (difference: number) => ({
    cash: { onHand: 48250, receivedTotal: 52300, receivedCount: 61, sentTotal: 4050, sentCount: 7 },
    owedToUsers: { walletBalances: 31800, walletHolders: 42, cashoutsToSend: 2600, cashoutsToSendCount: 3, total: 34400 },
    escrow: { held: 1850, orders: 4 },
    refunds: { returnedToBuyers: 2140, returnedCount: 6, pending: 920, pendingCount: 2 },
    expectedIn: { topUpsAwaiting: 1500, count: 3 },
    earned: { total: 12000 - difference, commission: 4300, slotFees: 7700 - difference },
    books: { accountedFor: 48250 - difference, difference },
    recentMovements: [
      { kind: 'in', id: 'm1', amount: 500, at: '2026-10-25T09:12:00.000Z', who: 'Maria Santos', detail: 'Top-up UT-7KQ4MX' },
      { kind: 'out', id: 'm2', amount: 1200, at: '2026-10-24T16:40:00.000Z', who: 'Juan Dela Cruz', detail: 'Cashout via GCASH' },
      { kind: 'in', id: 'm3', amount: 300, at: '2026-10-24T08:05:00.000Z', who: 'Ana Reyes', detail: 'Top-up UT-P3RT9Z' },
    ],
  });
  for (const [name, difference] of [['admin-money.png', 0], ['admin-money-books-off.png', -1250]] as const) {
    test(`/money${difference ? ' — books off' : ''}`, async ({ page }) => {
      await page.route('**/api/reports/money', (route) => route.fulfill({ json: money(difference) }));
      await expectRouteScreenshot(page, '/money', name);
    });
  }

  // /reports and /analytics/orders chart a rolling window that ends today, so their live
  // baselines drifted daily with no app change. Frozen real responses instead
  // (qa/fixtures/visual/, capture-visual-fixtures.ts); the default 30-day range is what
  // both pages request on load.
  test('/reports', async ({ page }) => {
    await serveFixture(page, '/api/reports/daily?days=30', 'admin-reports-daily.json');
    await serveFixture(page, '/api/reports/financial-health?days=30', 'admin-reports-financial-health.json');
    await serveFixture(page, '/api/reports/users?days=30', 'admin-reports-users.json');
    await expectRouteScreenshot(page, '/reports', 'admin-reports.png');
  });

  test('/analytics/orders', async ({ page }) => {
    await serveFixture(page, '/api/reports/orders-funnel?days=30', 'admin-orders-funnel.json');
    await expectRouteScreenshot(page, '/analytics/orders', 'admin-analytics-orders.png');
  });

  // Phase 5B §5B.5: a KPI-tile-shaped skeleton (not a product card) + the tote-drop chip.
  test('/overview — loading state', async ({ page }) => {
    await expectLoadingStateScreenshot(page, '/overview', '**/api/reports/overview', 'admin-overview-loading.png');
  });
});
