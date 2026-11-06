import { test, expect } from '../_works';

import { kioskSignIn } from './_kiosk';

/**
 * pages/kiosk-buy-confirm (Phase 5D): paying, on the real /buy/confirm against the local API and DB.
 * Reference: design/references/pages/kiosk-buy-confirm/
 *
 *   1  signed out, it sends you to /buy/login
 *   2  the ledger is the buyer's: wallet now, minus the API's displayPrice, equals wallet after
 *   3  Pay creates the real order: the wallet falls by exactly displayPrice, the order is in the DB (HELD, this item and slot),
 *      and the next screen carries its code
 *   4  a short wallet: Pay is disabled, nothing is charged
 *   5  an item someone else bought: said so, nothing charged
 *   6  the API refusing the order (409): the reason and "Nothing was taken", the wallet unchanged
 *
 * Creates listings: serial, and never beside another listing-creating spec (only S-01..S-03 are free locally).
 */
test.describe.configure({ mode: 'serial' });

const money = (n: number) => `₱${n.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

async function open(page: any, buyer: { email: string; password: string }, itemId: string) {
  await kioskSignIn(page, buyer);
  await page.goto(`/buy/confirm?itemId=${itemId}`, { waitUntil: 'load' });
}

test('signed out: sign in first', async ({ page }) => {
  await page.goto('/buy/confirm?itemId=x', { waitUntil: 'load' });
  await page.waitForURL('**/buy/login', { timeout: 20_000 });
});

test('the ledger: wallet now minus the price is wallet after', async ({ page, api, buyer, seller, world }) => {
  const item = await world.listItem(seller, { title: `Works confirm ledger ${Date.now()}`, price: 100 });
  await world.fund(buyer, 300);
  const balance = await world.balance(buyer);
  const total = Number((await (await api.get(`/api/items/${item.id}`)).json()).item.displayPrice);

  await open(page, buyer, item.id);
  await page.locator('[data-buy-confirm="ready"]').waitFor({ timeout: 30_000 });
  await expect(page.locator('[data-bc-total]')).toHaveAttribute('data-bc-total', total.toFixed(2));
  await expect(page.locator('[data-bc-after]')).toHaveAttribute('data-bc-after', (balance - total).toFixed(2));
  await expect(page.locator('[data-bc-locker]')).toHaveAttribute('data-bc-locker', item.slotId);
  await expect(page.locator('[data-bc-pay]')).toHaveText(`Pay ${money(total)}`);
});

test('Pay: the wallet falls by the price, the order exists, the next screen has its code', async ({ page, api, buyer, seller, world }) => {
  const item = await world.listItem(seller, { title: `Works confirm pay ${Date.now()}`, price: 100 });
  await world.fund(buyer, 300);
  const before = await world.balance(buyer);
  const total = Number((await (await api.get(`/api/items/${item.id}`)).json()).item.displayPrice);

  await open(page, buyer, item.id);
  await page.locator('[data-buy-confirm="ready"]').waitFor({ timeout: 30_000 });
  await page.waitForFunction(() => {
    const el = document.querySelector('[data-bc-pay]');
    return !!el && Object.keys(el).some((k) => k.startsWith('__reactFiber'));
  });
  await page.locator('[data-bc-pay]').click();
  await page.waitForURL('**/buy/success**', { timeout: 20_000 });

  const url = new URL(page.url());
  const orderId = url.searchParams.get('orderId')!;
  expect(url.searchParams.get('code')).toMatch(/^[A-Z2-9]{6}$/);
  expect(url.searchParams.get('slot')).toBe(item.slotId);
  expect(await world.balance(buyer)).toBeCloseTo(before - total, 2);
  const order = (await (await api.get(`/api/orders/${orderId}`, { headers: buyer.headers })).json()).order;
  expect(order.itemId).toBe(item.id);
  expect(order.status).toBe('HELD');
});

test('a short wallet: Pay is disabled and nothing is charged', async ({ page, api, buyer, seller, world }) => {
  const item = await world.listItem(seller, { title: `Works confirm short ${Date.now()}`, price: 900 });
  const before = await world.balance(buyer);
  const total = Number((await (await api.get(`/api/items/${item.id}`)).json()).item.displayPrice);
  test.skip(before >= total, 'buyer unexpectedly covers it');
  await open(page, buyer, item.id);
  await page.locator('[data-buy-confirm="ready"]').waitFor({ timeout: 30_000 });
  await expect(page.locator('[data-bc-pay]')).toBeDisabled();
  expect(await world.balance(buyer)).toBeCloseTo(before, 2);
});

test('an item someone else bought: said so, nothing charged', async ({ page, buyer, seller, world }) => {
  const item = await world.listItem(seller, { title: `Works confirm gone ${Date.now()}`, price: 100 });
  await world.fund(buyer, 300);
  await world.buy(buyer, item.id);
  const before = await world.balance(buyer);
  await open(page, buyer, item.id);
  await page.locator('[data-buy-confirm="gone"]').waitFor({ timeout: 30_000 });
  await expect(page.getByText('This item is not available').first()).toBeVisible();
  expect(await world.balance(buyer)).toBeCloseTo(before, 2);
});

test('the API refusing the order: the reason, "Nothing was taken", wallet unchanged', async ({ page, buyer, seller, world }) => {
  const item = await world.listItem(seller, { title: `Works confirm refuse ${Date.now()}`, price: 100 });
  await world.fund(buyer, 300);
  const before = await world.balance(buyer);
  await page.route((u) => u.pathname === '/api/orders', (r) => (r.request().method() === 'POST' ? r.fulfill({ status: 409, json: { message: 'Someone else bought this item a moment ago.' } }) : r.continue()));
  await open(page, buyer, item.id);
  await page.locator('[data-buy-confirm="ready"]').waitFor({ timeout: 30_000 });
  await page.waitForFunction(() => {
    const el = document.querySelector('[data-bc-pay]');
    return !!el && Object.keys(el).some((k) => k.startsWith('__reactFiber'));
  });
  await page.locator('[data-bc-pay]').click();
  await expect(page.locator('[data-bc-refusal]')).toContainText('Nothing was taken from your wallet');
  await expect(page).toHaveURL(/\/buy\/confirm/);
  expect(await world.balance(buyer)).toBeCloseTo(before, 2);
});
