import type { Page } from '@playwright/test';
import { loginAs } from '../../_visual-helpers';
import { shotTop as shot, test, accountLoaded } from '../_redesign';

/**
 * pages/shop-seller (NEW, 2026-11-14, from the template): signed out, loading, failed, empty, and every tab populated, at every
 * shop viewport with the reduced-motion twin, on frozen API responses. Reference: design/references/pages/shop-seller/
 */

test.describe.configure({ timeout: 90_000 });

const SELLER = process.env.SELLER_PATH ?? '/harness/pages/shop-seller';

const FULL = {
  generatedAt: '2026-11-06T04:00:00.000Z',
  totals: {
    items: { draft: 1, active: 3, pending: 1, sold: 4, removed: 0 },
    sales: { count: 5, waitingPickup: 1, completed: 4, refunded: 1, openRefunds: 1 },
    earned: 1340,
    pendingPayout: 250,
    openPenalties: 1,
    openReports: 1,
  },
  earningsByMonth: [
    { month: '2026-06', amount: 0 },
    { month: '2026-07', amount: 120 },
    { month: '2026-08', amount: 340 },
    { month: '2026-09', amount: 0 },
    { month: '2026-10', amount: 560 },
    { month: '2026-11', amount: 320 },
  ],
  lockers: [
    { id: 'sub-1', slotId: 'S-04', status: 'ACTIVE', plan: '30 days', startsAt: '2026-10-20T04:00:00.000Z', endsAt: '2026-11-19T04:00:00.000Z', daysLeft: 13, items: [{ id: 'i-1', title: 'Denim jacket', status: 'ACTIVE' }] },
    { id: 'sub-0', slotId: 'S-02', status: 'EXPIRED', plan: '7 days', startsAt: '2026-09-01T04:00:00.000Z', endsAt: '2026-09-08T04:00:00.000Z', daysLeft: 0, items: [] },
  ],
  openings: [
    { id: 'o-2', slotId: 'S-04', role: 'BUYER', unlockedAt: '2026-11-04T05:00:00.000Z', delivered: true },
    { id: 'o-1', slotId: 'S-04', role: 'SELLER', unlockedAt: '2026-10-21T03:00:00.000Z', delivered: true },
  ],
  sales: [
    { id: 'ord-1', title: 'Calculus textbook', itemId: 'i-9', buyer: 'Ana', amount: 250, status: 'HELD', slotId: 'S-04', createdAt: '2026-11-05T03:00:00.000Z', pickedUpAt: null },
    { id: 'ord-2', title: 'Desk lamp', itemId: 'i-8', buyer: 'Ben', amount: 120, status: 'COMPLETED', slotId: 'S-02', createdAt: '2026-10-12T03:00:00.000Z', pickedUpAt: '2026-10-13T06:00:00.000Z' },
  ],
  refunds: [{ id: 'r-1', orderId: 'ord-3', title: 'Scientific calculator', status: 'REQUESTED', amount: 300, fee: 0, reason: 'The screen is cracked', sellerResponse: null, requestedAt: '2026-11-03T03:00:00.000Z' }],
  penalties: [{ id: 'p-1', kind: 'LOCKER_LEFT_OPEN', amount: 30, status: 'OPEN', reason: 'Locker S-04 was left open after a drop-off', disputedAt: null, disputeDecision: null, createdAt: '2026-11-05T03:00:00.000Z' }],
  reportsOnMe: [{ id: 'rp-1', target: 'LISTING', reason: 'OTHER', status: 'OPEN', createdAt: '2026-11-04T03:00:00.000Z' }],
};
const EMPTY = {
  generatedAt: FULL.generatedAt,
  totals: { items: { draft: 0, active: 0, pending: 0, sold: 0, removed: 0 }, sales: { count: 0, waitingPickup: 0, completed: 0, refunded: 0, openRefunds: 0 }, earned: 0, pendingPayout: 0, openPenalties: 0, openReports: 0 },
  earningsByMonth: FULL.earningsByMonth.map((m) => ({ ...m, amount: 0 })),
  lockers: [],
  openings: [],
  sales: [],
  refunds: [],
  penalties: [],
  reportsOnMe: [],
};

async function serve(page: Page, body: 'loading' | 'error' | object) {
  await page.route((u) => u.pathname === '/api/auth/me', async (route) => {
    const res = await route.fetch();
    const json = await res.json();
    json.user.walletBalance = '1000.00';
    await route.fulfill({ response: res, json });
  });
  await page.route((u) => u.pathname === '/api/seller/dashboard', async (r) => {
    if (body === 'loading') return;
    if (body === 'error') return r.fulfill({ status: 500, json: { message: 'Internal server error' } });
    return r.fulfill({ json: body });
  });
}

async function open(page: Page, state: string, tab = 'overview') {
  await page.goto(`${SELLER}${tab === 'overview' ? '' : `?tab=${tab}`}`, { waitUntil: 'load', timeout: 60_000 });
  await accountLoaded(page);
  await page.locator(`[data-seller-ready="${state}"]`).waitFor({ timeout: 30_000 });
}

test('seller signed out', { tag: '@pages/shop-seller' }, async ({ page }) => {
  await open(page, 'signed-out');
  await shot(page, 'shop-seller-signed-out');
});

for (const [name, body, state, tab] of [
  ['overview', FULL, 'ready', 'overview'],
  ['lockers', FULL, 'ready', 'lockers'],
  ['sales', FULL, 'ready', 'sales'],
  ['returns', FULL, 'ready', 'returns'],
  ['empty-overview', EMPTY, 'ready', 'overview'],
  ['empty-lockers', EMPTY, 'ready', 'lockers'],
  ['empty-sales', EMPTY, 'ready', 'sales'],
  ['empty-returns', EMPTY, 'ready', 'returns'],
  ['loading', 'loading', 'loading', 'overview'],
  ['error', 'error', 'failed', 'overview'],
] as const) {
  test(`seller ${name}`, { tag: '@pages/shop-seller' }, async ({ page }) => {
    await loginAs(page, 'sales');
    await serve(page, body as never);
    await open(page, state, tab);
    await page.getByText('₱1,000.00').first().waitFor();
    await shot(page, `shop-seller-${name}`);
  });
}
