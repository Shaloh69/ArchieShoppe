import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { loginAs } from '../../_visual-helpers';
import { shot, shotTop, test, withState, type PageState } from '../_redesign';

/**
 * pages/shop-item-id (Phase 5D): populated (signed out), signed in, loading, error, not found, no reviews, more-in-category,
 * at every shop viewport with the reduced-motion twin, from frozen API responses. Reference: design/references/pages/shop-home/
 */

const ID = 'cmusqvwee000p12vq5nruw0id';
const SELLER = 'cmusqvwas000612vqd1sujsat';
const ITEM = process.env.ITEM_PATH ?? `/harness/pages/shop-item-id?id=${ID}`;
const REQ = { [`/api/items/${ID}`]: 'item', [`/api/reviews?sellerId=${SELLER}`]: 'reviews', '/api/config/platform-fee': 'fee', '/api/items?category=Tech&limit=5': 'more' };
const ready = (state: string) => `[data-item-ready="${state}"]`;

for (const state of ['populated', 'error', 'loading'] as PageState[]) {
  test(`item ${state}`, { tag: '@pages/shop-item-id' }, async ({ page }) => {
    await withState(page, 'shop/pages/item-id', state, REQ);
    await page.goto(ITEM, { waitUntil: 'load', timeout: 60_000 });
    await page.locator(ready(state === 'error' ? 'failed' : state === 'loading' ? 'loading' : 'ready')).waitFor({ timeout: 30_000 });
    await shot(page, `shop-item-${state}`);
  });
}

test('item signed in', { tag: '@pages/shop-item-id' }, async ({ page }) => {
  await loginAs(page, 'buyer');
  await withState(page, 'shop/pages/item-id', 'populated', REQ);
  await page.goto(ITEM, { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-item-buy="buy"]').waitFor({ timeout: 30_000 });
  await shot(page, 'shop-item-signed-in');
});

test('item not found', { tag: '@pages/shop-item-id' }, async ({ page }) => {
  await page.route((u) => u.pathname === `/api/items/${ID}`, (r) => r.fulfill({ status: 404, json: { message: 'Item not found' } }));
  await page.goto(ITEM, { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-item-state="notfound"]').waitFor({ timeout: 30_000 });
  await shot(page, 'shop-item-not-found');
});

test('item no reviews', { tag: '@pages/shop-item-id' }, async ({ page }) => {
  await withState(page, 'shop/pages/item-id', 'populated', { [`/api/items/${ID}`]: 'item', '/api/config/platform-fee': 'fee', '/api/items?category=Tech&limit=5': 'more' });
  await withState(page, 'shop/pages/item-id', 'empty', { [`/api/reviews?sellerId=${SELLER}`]: 'reviews' });
  await page.goto(ITEM, { waitUntil: 'load', timeout: 60_000 });
  await page.locator(ready('ready')).waitFor({ timeout: 30_000 });
  await page.locator('[data-rating-summary][data-empty]').waitFor({ timeout: 15_000 });
  await shot(page, 'shop-item-no-reviews');
});

test('item more in category', { tag: '@pages/shop-item-id' }, async ({ page }) => {
  await withState(page, 'shop/pages/item-id', 'populated', { [`/api/items/${ID}`]: 'item', [`/api/reviews?sellerId=${SELLER}`]: 'reviews', '/api/config/platform-fee': 'fee' });
  const stub = JSON.parse(readFileSync(join(__dirname, '..', '..', '..', '..', 'fixtures', 'visual', 'redesign', 'shop', 'pages-item-id', 'more.stubbed.json'), 'utf8'));
  await page.route((u) => u.pathname + u.search === '/api/items?category=Tech&limit=5', (r) => r.fulfill({ json: stub }));
  await page.goto(ITEM, { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-item-more]').waitFor({ timeout: 30_000 });
  await shot(page, 'shop-item-more');
});

// Phase 5E E5.3: a stocked listing (5 units), its stock line, and the buy dialog with 2 chosen.
test('item stocked with the quantity picker', { tag: '@pages/shop-item-id' }, async ({ page }) => {
  const dir = join(__dirname, '..', '..', '..', '..', 'fixtures', 'visual', 'redesign', 'shop', 'pages-item-id');
  const body = JSON.parse(readFileSync(join(dir, 'item.populated.json'), 'utf8'));
  (body.item ?? body).stock = 5;
  await loginAs(page, 'buyer');
  await withState(page, 'shop/pages/item-id', 'populated', { [`/api/reviews?sellerId=${SELLER}`]: 'reviews', '/api/config/platform-fee': 'fee', '/api/items?category=Tech&limit=5': 'more' });
  await page.route((u) => u.pathname === `/api/items/${ID}`, (r) => r.fulfill({ json: body }));
  await page.goto(ITEM, { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-item-stock]').waitFor({ timeout: 30_000 });
  await page.locator('[data-item-buy="buy"]').click();
  await page.locator('[data-item-qty-more]').click();
  await page.locator('[data-item-qty="2"]').waitFor();
  await shot(page, 'shop-item-stocked-buy', { fullPage: false });
});

// Phase 5E E11.3: a listing with three photos and a video, shown as the gallery (counter, arrows, thumbnail rail; the video's
// thumbnail last). Photos are the harness imagery set, so the pixels are the same every run.
test('item gallery with photos and a video', { tag: '@pages/shop-item-id' }, async ({ page }) => {
  const dir = join(__dirname, '..', '..', '..', '..', 'fixtures', 'visual', 'redesign', 'shop', 'pages-item-id');
  const body = JSON.parse(readFileSync(join(dir, 'item.populated.json'), 'utf8'));
  const item = body.item ?? body;
  item.imageUrls = ['/harness/imagery/calculator-9x16.jpg', '/harness/imagery/sneaker-4x3.jpg', '/harness/imagery/mug-white-1x1.jpg'];
  item.imageUrl = item.imageUrls[0];
  item.videoUrl = '/harness/imagery/turning-item.webm';
  await withState(page, 'shop/pages/item-id', 'populated', { [`/api/reviews?sellerId=${SELLER}`]: 'reviews', '/api/config/platform-fee': 'fee', '/api/items?category=Tech&limit=5': 'more' });
  await page.route((u) => u.pathname === `/api/items/${ID}`, (r) => r.fulfill({ json: body }));
  await page.goto(ITEM, { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-item-gallery] [data-gallery-slides="4"]').waitFor({ timeout: 30_000 });
  await page.locator('[data-item-gallery] [data-photo-state="loading"]').first().waitFor({ state: 'detached', timeout: 20_000 }).catch(() => {});
  await page.locator('[data-item-gallery] [data-gallery-thumb="1"]').click();
  await page.locator('[data-item-gallery] [data-gallery-slide="1"] [data-photo-state="loaded"]').waitFor({ timeout: 20_000 });
  await page.mouse.move(0, 0);
  await shotTop(page, 'shop-item-gallery'); // pressing the thumbnail scrolled the window: back to the top first
});
