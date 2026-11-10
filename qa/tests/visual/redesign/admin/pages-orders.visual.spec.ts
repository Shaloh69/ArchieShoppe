import type { Page } from '@playwright/test';
import { loginAs } from '../../_visual-helpers';
import { FROZEN_NOW, shot, test } from '../_redesign';

/**
 * pages/admin-orders (Phase 5E E11.7a, NEW /orders from the template): every order with its status chips and counts, a search with
 * a status picked, no orders at all, a search nothing matches, a refused date range, loading and failed, at 390/768/1440 with the
 * reduced-motion twin, on frozen API responses. The fixture rows carry a pickup code, as the real API's do; none is ever drawn.
 * Reference: design/references/pages/admin-orders/
 */

test.describe.configure({ timeout: 90_000 });

const AT = (min: number) => new Date(FROZEN_NOW.getTime() - min * 60_000).toISOString();
const person = (id: string, fullName: string, email: string) => ({ id, fullName, email });
const BUYERS = [person('u-b1', 'Andrea Villanueva', 'andrea.v@uclm.edu.ph'), person('u-b2', 'Paolo Ramos', 'paolo.r@uclm.edu.ph')];
const SELLERS = [person('u-s1', 'Mika Santos', 'mika.s@uclm.edu.ph'), person('u-s2', 'Jerome Uy', 'jerome.u@uclm.edu.ph')];

const ROWS = [
  ['cmwordr0000001held01', 'S-02', 'HELD', 'Casio fx-991ES Plus calculator', 450, 35, 0, 0, null],
  ['cmwordr0000002rfreq2', 'S-05', 'REFUND_REQUESTED', 'Desk lamp with clamp', 320, 300, 1, 1, null],
  ['cmwordr0000003cmpl03', 'S-01', 'COMPLETED', 'Engineering drawing set', 275, 1500, 0, 1, null],
  ['cmwordr0000004cmpl04', 'S-04', 'COMPLETED', 'Scientific notebook, 3 pieces', 180, 2900, 1, 0, 3],
  ['cmwordr0000005rfnd05', 'S-03', 'REFUNDED', 'USB-C hub', 520, 4300, 0, 0, null],
  ['cmwordr0000006cncl06', 'S-06', 'CANCELLED', 'Lab gown, size M', 150, 7200, 1, 1, null],
] as const;

const ORDERS = ROWS.map(([id, slotId, status, title, amount, min, b, s, quantity], i) => ({
  id,
  itemId: `i-${i}`,
  item: { id: `i-${i}`, title, imageUrl: null },
  buyerId: BUYERS[b].id,
  buyer: BUYERS[b],
  sellerId: SELLERS[s].id,
  seller: SELLERS[s],
  amount: amount.toFixed(2),
  status,
  slotId,
  personalCode: `PC${i}X9Z`,
  holdEndsAt: new Date(new Date(AT(min)).getTime() + 24 * 3_600_000).toISOString(),
  quantity,
  createdAt: AT(min),
  updatedAt: AT(min),
}));
const ZERO = { HELD: 0, COMPLETED: 0, REFUND_REQUESTED: 0, REFUNDED: 0, PARTIAL_REFUND: 0, CANCELLED: 0 };

type Opts = { held?: boolean; failed?: boolean; none?: boolean };

async function open(page: Page, query: string, opts: Opts = {}) {
  await page.route((u) => u.pathname === '/api/orders/admin/all', async (r) => {
    if (opts.held) return;
    if (opts.failed) return r.fulfill({ status: 500, json: { message: 'Internal server error' } });
    if (opts.none) return r.fulfill({ json: { total: 0, page: 1, limit: 20, orders: [], counts: ZERO } });
    const u = new URL(r.request().url());
    const status = u.searchParams.get('status');
    const q = (u.searchParams.get('q') ?? '').toLowerCase();
    // Like the API: the search narrows everything, the status only the rows; counts are every status under the search.
    const matched = ORDERS.filter((o) => !q || [o.item.title, o.buyer.fullName, o.buyer.email, o.seller.fullName, o.seller.email, o.id].some((t) => t.toLowerCase().includes(q)));
    const rows = matched.filter((o) => !status || o.status === status);
    const counts = Object.fromEntries(Object.keys(ZERO).map((k) => [k, matched.filter((o) => o.status === k).length]));
    return r.fulfill({ json: { total: rows.length, page: 1, limit: 20, orders: rows, counts } });
  });
  await loginAs(page, 'admin');
  await page.goto(`/orders${query}`, { waitUntil: 'load', timeout: 60_000 });
  await page.locator(`[data-orders="${opts.held ? 'loading' : opts.failed ? 'failed' : 'ready'}"]`).waitFor({ timeout: 30_000 });
}

for (const [name, query, opts] of [
  ['all', '', {}],
  ['held-search', '?status=HELD&q=casio', {}],
  ['no-orders', '', { none: true }],
  ['no-match', '?q=nothing&from=2026-11-01&to=2026-11-02', {}],
  ['loading', '', { held: true }],
  ['error', '', { failed: true }],
] as const) {
  test(`orders: ${name}`, { tag: '@pages/admin-orders' }, async ({ page }) => {
    await open(page, query, opts as Opts);
    await shot(page, `admin-orders-${name}`);
  });
}

test('orders: dates the wrong way round', { tag: '@pages/admin-orders' }, async ({ page }) => {
  await open(page, '');
  await page.locator('input[name="from"]').fill('2026-11-05');
  await page.locator('input[name="to"]').fill('2026-11-01');
  await page.locator('[data-orders-apply]').click();
  await page.getByText('The first day comes after the last.').waitFor();
  await shot(page, 'admin-orders-date-error');
});
