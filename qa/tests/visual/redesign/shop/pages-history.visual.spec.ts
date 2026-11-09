import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { loginAs } from '../../_visual-helpers';
import { shotTop as shot, test, withState, type PageState, accountLoaded } from '../_redesign';

/**
 * pages/shop-history (Phase 5D): signed out, purchases (populated / empty / error / loading) and sales, at every shop viewport with
 * the reduced-motion twin, from frozen API responses. Reference: design/references/pages/shop-home/
 */

const HISTORY = process.env.HISTORY_PATH ?? '/harness/pages/shop-history';

// Each test signs in through the real form, then loads the page on a dev server that may still be compiling under three
// workers: 30 s timed out once in a gate's stability run (2026-11-08), so the whole file gets 90 s. Screenshots are unchanged.
test.describe.configure({ timeout: 90_000 });

async function frozenMe(page: any) {
  await page.route((u: URL) => u.pathname === '/api/auth/me', async (route: any) => {
    const res = await route.fetch();
    const body = await res.json();
    body.user.walletBalance = '1000.00';
    await route.fulfill({ response: res, json: body });
  });
}

test('orders signed out', { tag: '@pages/shop-history' }, async ({ page }) => {
  await page.goto(HISTORY, { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-orders-ready="signed-out"]').waitFor({ timeout: 30_000 });
  await shot(page, 'shop-history-signed-out');
});

for (const state of ['populated', 'empty', 'error', 'loading'] as PageState[]) {
  test(`orders purchases ${state}`, { tag: '@pages/shop-history' }, async ({ page }) => {
    await loginAs(page, 'history');
    await frozenMe(page);
    await withState(page, 'shop/pages/history', state, { '/api/orders/my/purchases?limit=50': 'purchases' });
    await page.goto(HISTORY, { waitUntil: 'load', timeout: 60_000 });
    await accountLoaded(page); // the marker reads "loading" before sign-in too (_redesign.ts)
    await page.locator(`[data-orders-ready="${state === 'error' ? 'failed' : state === 'loading' ? 'loading' : 'ready'}"]`).waitFor({ timeout: 30_000 });
    await shot(page, `shop-history-purchases-${state}`);
  });
}

test('orders sales', { tag: '@pages/shop-history' }, async ({ page }) => {
  await loginAs(page, 'sales');
  await frozenMe(page);
  await withState(page, 'shop/pages/history', 'populated', { '/api/orders/my/sales?limit=50': 'sales' });
  await page.goto(`${HISTORY}?tab=sales`, { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-orders-ready="ready"]').waitFor({ timeout: 30_000 });
  await shot(page, 'shop-history-sales');
});

/**
 * Phase 5E E1.4: where a return stands, on the frozen responses with their first three orders turned into returns in each state
 * (waiting for the item with its deadline, back and being checked, closed because it never came back).
 */
const FIXTURES = join(__dirname, '..', '..', '..', '..', 'fixtures', 'visual', 'redesign', 'shop', 'pages-history');
function returning(name: 'purchases' | 'sales') {
  const body = JSON.parse(readFileSync(join(FIXTURES, `${name}.populated.json`), 'utf8'));
  const [a, b, c] = body.orders;
  const refund = (o: any, status: string, extra: object = {}) => ({
    ...(o.refund ?? {}),
    id: `frame-refund-${o.id}`,
    orderId: o.id,
    policy: 'FULL',
    status,
    adminNotes: null,
    processedAt: null,
    requestedAt: '2026-11-06T02:00:00.000Z',
    returnDeadline: '2026-11-07T02:00:00.000Z',
    ...extra,
  });
  a.status = 'REFUND_REQUESTED';
  a.refund = refund(a, 'REQUESTED');
  b.status = 'REFUND_REQUESTED';
  b.refund = refund(b, 'PROCESSING');
  c.status = 'COMPLETED';
  c.refund = refund(c, 'DENIED', { adminNotes: 'Not returned in time', processedAt: '2026-11-07T02:05:00.000Z' });
  return body;
}

for (const name of ['purchases', 'sales'] as const) {
  test(`orders ${name} returning`, { tag: '@pages/shop-history' }, async ({ page }) => {
    await loginAs(page, name === 'purchases' ? 'history' : 'sales');
    await frozenMe(page);
    const api = `/api/orders/my/${name}?limit=50`;
    const body = returning(name);
    await page.route((u: URL) => u.pathname + u.search === api, (route: any) => route.fulfill({ json: body }));
    await page.goto(name === 'sales' ? `${HISTORY}?tab=sales` : HISTORY, { waitUntil: 'load', timeout: 60_000 });
    await page.locator('[data-orders-ready="ready"]').waitFor({ timeout: 30_000 });
    await page.locator('[data-order-return="waiting"]').waitFor();
    await shot(page, `shop-history-${name}-returning`);
  });
}
