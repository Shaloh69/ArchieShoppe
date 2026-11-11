import { loginAs } from '../../_visual-helpers';
import { frozenWallet, shotTop as shot, test, withState, type PageState, accountLoaded } from '../_redesign';

/**
 * pages/shop-listings (Phase 5D): signed out, populated / empty / error / loading, a status tab, the drop-off code opened and the
 * Unlist dialog, at every shop viewport with the reduced-motion twin, from frozen API responses (the populated list is written by
 * hand from a real item's shape: the demo seller has no listings locally). Reference: design/references/pages/shop-home/
 */

const LISTINGS = process.env.LISTINGS_PATH ?? '/harness/pages/shop-listings';
const REQ = { '/api/items/my/listings': 'listings' };
const ready = (state: string) => `[data-listings-ready="${state}"]`;

test('listings signed out', { tag: '@pages/shop-listings' }, async ({ page }) => {
  await page.goto(LISTINGS, { waitUntil: 'load', timeout: 60_000 });
  await page.locator(ready('signed-out')).waitFor({ timeout: 30_000 });
  await shot(page, 'shop-listings-signed-out');
});

for (const state of ['populated', 'empty', 'error', 'loading'] as PageState[]) {
  test(`listings ${state}`, { tag: '@pages/shop-listings' }, async ({ page }) => {
    await loginAs(page, 'seller');
    await frozenWallet(page);
    await withState(page, 'shop/pages/listings', state, REQ);
    await page.goto(LISTINGS, { waitUntil: 'load', timeout: 60_000 });
    await accountLoaded(page); // the marker reads "loading" before sign-in too (_redesign.ts)
    await page.locator(ready(state === 'error' ? 'failed' : state === 'loading' ? 'loading' : 'ready')).waitFor({ timeout: 30_000 });
    await shot(page, `shop-listings-${state}`);
  });
}

test('listings drafts tab with the code open', { tag: '@pages/shop-listings' }, async ({ page }) => {
  await loginAs(page, 'seller');
    await frozenWallet(page);
  await withState(page, 'shop/pages/listings', 'populated', REQ);
  await page.goto(`${LISTINGS}${LISTINGS.includes('?') ? '&' : '?'}status=DRAFT`, { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-listings-count="1"]').waitFor({ timeout: 30_000 });
  await page.locator('.listing-code summary').first().click();
  await shot(page, 'shop-listings-draft-code');
});

test('listings unlist dialog', { tag: '@pages/shop-listings' }, async ({ page }) => {
  await loginAs(page, 'seller');
    await frozenWallet(page);
  await withState(page, 'shop/pages/listings', 'populated', REQ);
  await page.goto(LISTINGS, { waitUntil: 'load', timeout: 60_000 });
  await page.locator(ready('ready')).waitFor({ timeout: 30_000 });
  await page.locator('[data-listing-unlist]').first().click();
  await page.locator('[data-listings-confirm]').waitFor({ timeout: 15_000 });
  await shot(page, 'shop-listings-unlist', { fullPage: false });
});

// Phase 5E E8.4: the edit dialog, prefilled from the first frozen listing, with a field error (a too-short title).
test('listings edit dialog', { tag: '@pages/shop-listings' }, async ({ page }) => {
  await loginAs(page, 'seller');
  await frozenWallet(page);
  await withState(page, 'shop/pages/listings', 'populated', REQ);
  await page.goto(LISTINGS, { waitUntil: 'load', timeout: 60_000 });
  await page.locator(ready('ready')).waitFor({ timeout: 30_000 });
  await page.locator('[data-listing-edit]').first().click();
  const dialog = page.locator('[data-listing-edit-dialog]');
  await dialog.locator('input[name="title"]').fill('ab');
  await dialog.getByRole('button', { name: 'Save changes' }).click();
  await dialog.getByText('At least 3 characters.').waitFor({ timeout: 15_000 });
  await shot(page, 'shop-listings-edit', { fullPage: false });
});

// Phase 5E E5.3: a stocked listing's tools (stock line, Restock, Count) on the first frozen listing.
test('listings stocked', { tag: '@pages/shop-listings' }, async ({ page }) => {
  const { readFileSync } = await import('node:fs');
  const { join } = await import('node:path');
  const dir = join(__dirname, '..', '..', '..', '..', 'fixtures', 'visual', 'redesign', 'shop', 'pages-listings');
  const body = JSON.parse(readFileSync(join(dir, 'listings.populated.json'), 'utf8'));
  const active = body.items.find((i: { status: string }) => i.status === 'ACTIVE') ?? body.items[0];
  active.stock = 4;
  await loginAs(page, 'seller');
  await frozenWallet(page);
  await page.route((u) => u.pathname + u.search === '/api/items/my/listings', (r) => r.fulfill({ json: body }));
  await page.goto(LISTINGS, { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-listing-stock]').waitFor({ timeout: 30_000 });
  await shot(page, 'shop-listings-stocked');
});

// Phase 5E E11.4: a listing an admin did not approve shows why ("Not approved: <reason>"), on the Removed tab.
test('listings not approved', { tag: '@pages/shop-listings' }, async ({ page }) => {
  const { readFileSync } = await import('node:fs');
  const { join } = await import('node:path');
  const dir = join(__dirname, '..', '..', '..', '..', 'fixtures', 'visual', 'redesign', 'shop', 'pages-listings');
  const body = JSON.parse(readFileSync(join(dir, 'listings.populated.json'), 'utf8'));
  const removed = body.items.find((i: { status: string }) => i.status === 'REMOVED');
  removed.removedReason = 'The photos show a different belt from the one in the locker.';
  await loginAs(page, 'seller');
  await frozenWallet(page);
  await page.route((u) => u.pathname === '/api/items/my/listings', (r) => r.fulfill({ json: body }));
  await page.goto(`${LISTINGS}${LISTINGS.includes('?') ? '&' : '?'}status=REMOVED`, { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-listing-why]').waitFor({ timeout: 30_000 });
  await shot(page, 'shop-listings-not-approved');
});

/**
 * Phase 5E E11.22 (docs/decisions/pickup-clock-and-collection.md): a listing whose locker rental ended with the item inside, on the
 * Removed tab: the "Collect it" pill, the collect line with the day to collect it by, the collection code open. The first ACTIVE
 * frozen listing is turned into one (ended a day before FROZEN_NOW, 2026-11-06 12:00 Manila).
 */
test('listings awaiting collection', { tag: '@pages/shop-listings' }, async ({ page }) => {
  const { readFileSync } = await import('node:fs');
  const { join } = await import('node:path');
  const dir = join(__dirname, '..', '..', '..', '..', 'fixtures', 'visual', 'redesign', 'shop', 'pages-listings');
  const body = JSON.parse(readFileSync(join(dir, 'listings.populated.json'), 'utf8'));
  const waiting = body.items.find((i: { status: string }) => i.status === 'ACTIVE');
  waiting.status = 'REMOVED';
  waiting.awaitingCollectionSince = '2026-11-05T04:00:00.000Z';
  await loginAs(page, 'seller');
  await frozenWallet(page);
  await page.route((u) => u.pathname === '/api/items/my/listings', (r) => r.fulfill({ json: body }));
  await page.goto(`${LISTINGS}${LISTINGS.includes('?') ? '&' : '?'}status=REMOVED`, { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-listing-collect]').waitFor({ timeout: 30_000 });
  await shot(page, 'shop-listings-awaiting-collection');
});
