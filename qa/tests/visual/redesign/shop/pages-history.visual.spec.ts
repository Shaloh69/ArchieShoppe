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

/**
 * Phase 5E E11.19 (owner 2026-11-11: cancel before pickup, free): a purchase waiting at its locker, with Cancel order beside Request
 * a refund, and the confirmation; since E11.15 it also says "Pick up by" its deadline. The frozen purchases have none waiting, so the first one is turned into one (FROZEN_NOW is
 * 2026-11-06 12:00 Manila; its hold runs to the next day).
 */
function waiting() {
  const body = JSON.parse(readFileSync(join(FIXTURES, 'purchases.populated.json'), 'utf8'));
  const [a] = body.orders;
  a.status = 'HELD';
  a.refund = null;
  a.review = null;
  a.personalCode = 'K7Q2M9';
  a.createdAt = '2026-11-06T02:00:00.000Z';
  a.holdEndsAt = '2026-11-07T02:00:00.000Z';
  return body;
}

for (const [name, open] of [['waiting', false], ['cancel-confirm', true]] as const) {
  test(`orders purchases ${name}`, { tag: '@pages/shop-history' }, async ({ page }) => {
    await loginAs(page, 'history');
    await frozenMe(page);
    const body = waiting();
    await page.route((u: URL) => u.pathname + u.search === '/api/orders/my/purchases?limit=50', (route: any) => route.fulfill({ json: body }));
    await page.goto(HISTORY, { waitUntil: 'load', timeout: 60_000 });
    await page.locator('[data-orders-ready="ready"]').waitFor({ timeout: 30_000 });
    await page.locator('[data-order-cancel]').waitFor();
    if (open) {
      await page.locator('[data-order-cancel]').click();
      await page.locator('[data-order-cancel-dialog]').getByRole('button', { name: 'Cancel the order' }).waitFor();
    }
    await shot(page, `shop-history-purchases-${name}`);
  });
}

/**
 * Phase 5E E11.15 (docs/decisions/pickup-clock-and-collection.md): after the pickup, "Report a problem by" the end of the 24 h
 * window with All good beside Request a refund (no Cancel), the All good confirmation, and the seller's side of the same order
 * ("reaches your wallet by"). The first frozen order of each list is turned into one picked up an hour before FROZEN_NOW.
 */
function pickedUp(name: 'purchases' | 'sales') {
  const body = JSON.parse(readFileSync(join(FIXTURES, `${name}.populated.json`), 'utf8'));
  const [a] = body.orders;
  a.status = 'HELD';
  a.refund = null;
  a.review = null;
  if (name === 'purchases') a.personalCode = 'K7Q2M9';
  a.createdAt = '2026-11-06T01:00:00.000Z';
  a.pickedUpAt = '2026-11-06T03:00:00.000Z';
  a.holdEndsAt = '2026-11-07T03:00:00.000Z';
  return body;
}

for (const [name, list, open] of [
  ['purchases-picked-up', 'purchases', false],
  ['purchases-confirm', 'purchases', true],
  ['sales-picked-up', 'sales', false],
] as const) {
  test(`orders ${name}`, { tag: '@pages/shop-history' }, async ({ page }) => {
    await loginAs(page, list === 'purchases' ? 'history' : 'sales');
    await frozenMe(page);
    const api = `/api/orders/my/${list}?limit=50`;
    const body = pickedUp(list);
    await page.route((u: URL) => u.pathname + u.search === api, (route: any) => route.fulfill({ json: body }));
    await page.goto(list === 'sales' ? `${HISTORY}?tab=sales` : HISTORY, { waitUntil: 'load', timeout: 60_000 });
    await page.locator('[data-orders-ready="ready"]').waitFor({ timeout: 30_000 });
    await page.locator('[data-order-clock="inspect"]').waitFor();
    if (open) {
      await page.locator('[data-order-confirm]').click();
      await page.locator('[data-order-confirm-dialog]').getByRole('button', { name: 'Yes, complete the sale' }).waitFor();
    }
    await shot(page, `shop-history-${name}`);
  });
}
