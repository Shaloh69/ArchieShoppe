import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { test, expect } from '../_works';
import { listingPhotos, withPhotos } from '../../_listing-media';

import { kioskSignIn } from './_kiosk';

/**
 * pages/kiosk-buy-item-id (Phase 5D): one listing on the real /buy/item/[id] against the local API and DB.
 * Reference: design/references/pages/kiosk-buy-item-id/
 *
 *   1  signed out, it sends you to /buy/login
 *   2  the facts are the API's: locker, price rows that add up (price + fee = you pay), wallet before and after
 *   3  a wallet that covers it: Buy goes to /buy/confirm for this item
 *   4  a wallet that is short: Buy is disabled and says how much is short
 *   5  an item no longer for sale (bought by someone else): said so, back to the list
 *   6  the item failing to load: the error and Try again
 *   7  Phase 5E E11.3: the listing's own photos in order and its video, which plays, in the kiosk gallery
 *
 * Creates listings: serial, and never beside another listing-creating spec (only S-01..S-03 are free locally).
 */
test.describe.configure({ mode: 'serial' });

const money = (n: number) => `₱${n.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

test('signed out: sign in first', async ({ page }) => {
  await page.goto('/buy/item/does-not-matter', { waitUntil: 'load' });
  await page.waitForURL('**/buy/login', { timeout: 20_000 });
});

test('the facts are the API\'s, the rows add up, and the wallet before and after is the buyer\'s', async ({ page, api, buyer, seller, world }) => {
  const item = await world.listItem(seller, { title: `Works item facts ${Date.now()}`, price: 100 });
  await world.fund(buyer, 300);
  const balance = await world.balance(buyer);
  const api1 = (await (await api.get(`/api/items/${item.id}`)).json()).item;
  const price = Number(api1.price);
  const fee = Number(api1.serviceFee ?? 0);
  const total = Number(api1.displayPrice);
  expect(price + fee).toBeCloseTo(total, 2);

  await kioskSignIn(page, buyer);
  await page.goto(`/buy/item/${item.id}`, { waitUntil: 'load' });
  await page.locator('[data-buy-item="ready"]').waitFor({ timeout: 30_000 });
  await expect(page.getByRole('heading', { name: api1.title })).toBeVisible();
  await expect(page.locator('.bi-where')).toContainText(`In locker ${item.slotId}`);
  await expect(page.locator('[data-bi-total]')).toHaveAttribute('data-bi-total', total.toFixed(2));
  await expect(page.locator('[data-bi-sum]')).toContainText(money(price));
  await expect(page.locator('[data-bi-after]')).toHaveAttribute('data-bi-after', (balance - total).toFixed(2));
  await expect(page.locator('[data-bi-seller]')).toContainText(api1.seller.fullName);
  await expect(page.locator('[data-bi-buy]')).toHaveText(`Buy for ${money(total)}`);
});

test('a wallet that covers it: Buy goes to confirm for this item', async ({ page, buyer, seller, world }) => {
  const item = await world.listItem(seller, { title: `Works item buy ${Date.now()}`, price: 100 });
  await world.fund(buyer, 300);
  await kioskSignIn(page, buyer);
  await page.goto(`/buy/item/${item.id}`, { waitUntil: 'load' });
  await page.locator('[data-bi-buy]').waitFor({ timeout: 30_000 });
  await expect(page.locator('[data-bi-buy]')).toBeEnabled();
  await page.locator('[data-bi-buy]').click();
  await page.waitForURL(`**/buy/confirm?itemId=${item.id}`, { timeout: 15_000 });
});

test('a short wallet: Buy is disabled and the shortfall is stated', async ({ page, buyer, seller, world, api }) => {
  const item = await world.listItem(seller, { title: `Works item short ${Date.now()}`, price: 900 });
  const balance = await world.balance(buyer);
  const total = Number((await (await api.get(`/api/items/${item.id}`)).json()).item.displayPrice);
  test.skip(balance >= total, 'buyer unexpectedly covers it');
  await kioskSignIn(page, buyer);
  await page.goto(`/buy/item/${item.id}`, { waitUntil: 'load' });
  await page.locator('[data-buy-item="ready"]').waitFor({ timeout: 30_000 });
  await expect(page.locator('[data-bi-buy]')).toBeDisabled();
  await expect(page.locator('[data-bi-after]')).toContainText(`${money(total - balance)} short`);
});

test('no longer for sale: said so, and Back to all items goes to the list', async ({ page, buyer, seller, world }) => {
  const item = await world.listItem(seller, { title: `Works item gone ${Date.now()}`, price: 100 });
  await world.fund(buyer, 300);
  await world.buy(buyer, item.id);
  await kioskSignIn(page, buyer);
  await page.goto(`/buy/item/${item.id}`, { waitUntil: 'load' });
  await page.locator('[data-buy-item="gone"]').waitFor({ timeout: 30_000 });
  await expect(page.getByText('Not for sale any more').first()).toBeVisible();
  await page.getByRole('button', { name: 'Back to all items' }).click();
  await page.waitForURL('**/buy/browse', { timeout: 15_000 });
});

test('the item failing to load: the error, and Try again recovers', async ({ page, buyer, seller, world }) => {
  const item = await world.listItem(seller, { title: `Works item fail ${Date.now()}`, price: 100 });
  await kioskSignIn(page, buyer);
  let fail = true;
  await page.route((u) => u.pathname === `/api/items/${item.id}`, (r) => (fail ? r.fulfill({ status: 500, json: { message: 'Internal server error' } }) : r.continue()));
  await page.goto(`/buy/item/${item.id}`, { waitUntil: 'load' });
  await page.locator('[data-buy-item="failed"]').waitFor({ timeout: 30_000 });
  fail = false;
  await page.getByRole('button', { name: 'Try again' }).click();
  await page.locator('[data-buy-item="ready"]').waitFor({ timeout: 20_000 });
});

test('E11.3: the gallery shows the listing photos in order, and its video plays', async ({ page, api, buyer, seller, world }) => {
  const plans = await (await api.get('/api/lockers/plans')).json();
  const plan = [...(Array.isArray(plans) ? plans : plans.plans)].sort((a: any, b: any) => Number(a.price) - Number(b.price))[0];
  await world.fund(seller, Number(plan.price));
  const clip = readFileSync(resolve(__dirname, '../../../fixtures/media/turning-item.webm'));
  const made = await api.post('/api/items', {
    headers: seller.headers,
    multipart: withPhotos(
      { data: JSON.stringify({ title: `Works kiosk gallery ${Date.now()}`, category: 'Tech', condition: 'GOOD', price: 90, description: 'Kiosk gallery works spec.', subscriptionPlanId: plan.id }) },
      { photos: listingPhotos(3), video: { name: 'clip.webm', mimeType: 'video/webm', buffer: clip } },
    ),
  });
  expect(made.status(), await made.text()).toBe(201);
  const item = (await made.json()).item;
  // Only listings for sale show on the kiosk: activate it as the admin does on drop-off.
  expect((await api.patch(`/api/items/${item.id}/activate`, { headers: await world.asAdmin() })).status()).toBe(200);
  await kioskSignIn(page, buyer);
  await page.goto(`/buy/item/${item.id}`, { waitUntil: 'load' });
  await page.locator('[data-buy-item="ready"]').waitFor({ timeout: 30_000 });
  const g = page.locator('[data-bi-gallery] .media-gallery');
  await expect(g).toHaveAttribute('data-gallery-slides', '4');
  for (const [i, url] of (item.imageUrls as string[]).entries()) {
    await expect(g.locator(`[data-gallery-slide="${i}"] img`)).toHaveAttribute('src', url);
  }
  await g.locator('[data-gallery-next]').click();
  await expect(g.locator('[data-gallery-count]')).toHaveText('2 / 4');
  await g.locator('[data-gallery-thumb="3"]').click();
  await g.locator('[data-gallery-play]').click();
  await expect(g).toHaveAttribute('data-gallery-video', 'playing', { timeout: 15_000 });
  await expect.poll(() => g.locator('video').evaluate((v: HTMLVideoElement) => !v.paused && v.currentTime > 0), { timeout: 15_000 }).toBe(true);
});
