import { loginAs } from '../../_visual-helpers';
import { shotTop as shot, test } from '../_redesign';

/**
 * pages/shop-refunds-new (Phase 5D): signed out, no order, not found, ready, field error, sent, ineligible, at every shop viewport
 * with the reduced-motion twin. The order is a frozen HELD order and the clock is fixed, so "in 10 h" never moves.
 * Reference: design/references/pages/shop-home/
 */

const REFUND = process.env.REFUND_PATH ?? '/harness/pages/shop-refunds-new';
const NOW = new Date('2026-11-05T12:00:00+08:00');
const ORDER = {
  id: 'frozen-order',
  itemId: 'frozen-item',
  buyerId: 'b',
  sellerId: 's',
  amount: '810.00',
  status: 'HELD',
  slotId: 'S-02',
  holdEndsAt: '2026-11-06T10:00:00+08:00',
  createdAt: '2026-11-05T10:00:00+08:00',
  item: { id: 'frozen-item', title: 'Desk Lamp with Clamp', category: 'Tech', condition: 'LIKE_NEW', price: '750', status: 'PENDING', sellerId: 's', description: 'x', createdAt: '2026-09-22T00:00:00.000Z', updatedAt: '2026-09-22T00:00:00.000Z' },
};

async function frozen(page: any, order: unknown = ORDER, status = 200) {
  await page.clock.setFixedTime(NOW);
  await page.route((u: URL) => u.pathname === '/api/auth/me', async (route: any) => {
    const res = await route.fetch();
    const body = await res.json();
    Object.assign(body.user, { fullName: 'Demo Buyer', walletBalance: '1000.00' });
    await route.fulfill({ response: res, json: body });
  });
  await page.route((u: URL) => u.pathname === '/api/orders/frozen-order', (r: any) => r.fulfill(status === 200 ? { json: { order } } : { status, json: { message: 'Order not found' } }));
}

test('refund signed out', { tag: '@pages/shop-refunds-new' }, async ({ page }) => {
  await page.goto(`${REFUND}?orderId=frozen-order`, { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-refund-ready="signed-out"]').waitFor({ timeout: 30_000 });
  await shot(page, 'shop-refund-signed-out');
});

test('refund no order', { tag: '@pages/shop-refunds-new' }, async ({ page }) => {
  await loginAs(page, 'buyer');
  await frozen(page);
  await page.goto(REFUND, { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-refund-ready="none"]').waitFor({ timeout: 30_000 });
  await shot(page, 'shop-refund-none');
});

test('refund not found', { tag: '@pages/shop-refunds-new' }, async ({ page }) => {
  await loginAs(page, 'buyer');
  await frozen(page, ORDER, 404);
  await page.goto(`${REFUND}?orderId=frozen-order`, { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-refund-ready="notfound"]').waitFor({ timeout: 30_000 });
  await shot(page, 'shop-refund-not-found');
});

test('refund ready', { tag: '@pages/shop-refunds-new' }, async ({ page }) => {
  await loginAs(page, 'buyer');
  await frozen(page);
  await page.goto(`${REFUND}?orderId=frozen-order`, { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-refund-ready="ready"]').waitFor({ timeout: 30_000 });
  await shot(page, 'shop-refund-ready');
});

test('refund field error', { tag: '@pages/shop-refunds-new' }, async ({ page }) => {
  await loginAs(page, 'buyer');
  await frozen(page);
  await page.goto(`${REFUND}?orderId=frozen-order`, { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-refund-ready="ready"]').waitFor({ timeout: 30_000 });
  await page.getByLabel('Reason').fill('short');
  await page.locator('[data-refund-submit]').click();
  await page.getByRole('alert').first().waitFor();
  await shot(page, 'shop-refund-field-error');
});

test('refund sent', { tag: '@pages/shop-refunds-new' }, async ({ page }) => {
  await loginAs(page, 'buyer');
  await frozen(page);
  await page.route((u: URL) => u.pathname === '/api/refunds', (r: any) => r.fulfill({ status: 201, json: { refund: { id: 'r', orderId: 'frozen-order', status: 'REQUESTED', policy: 'FULL', buyerRefundAmount: '810.00' } } }));
  await page.goto(`${REFUND}?orderId=frozen-order`, { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-refund-ready="ready"]').waitFor({ timeout: 30_000 });
  await page.getByLabel('Reason').fill('The item is not what the listing described.');
  await page.locator('[data-refund-submit]').click();
  await page.locator('[data-refund-done]').waitFor({ timeout: 20_000 });
  await shot(page, 'shop-refund-sent');
});

test('refund ineligible', { tag: '@pages/shop-refunds-new' }, async ({ page }) => {
  await loginAs(page, 'buyer');
  await frozen(page, { ...ORDER, status: 'REFUND_REQUESTED', refund: { id: 'r', status: 'REQUESTED' } });
  await page.goto(`${REFUND}?orderId=frozen-order`, { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-refund-ready="ineligible"]').waitFor({ timeout: 30_000 });
  await shot(page, 'shop-refund-ineligible');
});
