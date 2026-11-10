import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { shot, test } from '../_redesign';
import { frozenBuyer } from './_kiosk-visual';
import type { Page } from '@playwright/test';

/**
 * pages/kiosk-buy-item-id (Phase 5D): the real /buy/item/[id] at 1080x1920, each with its reduced-motion twin: populated (a
 * frozen real item and its seller's rating; the wallet covers it), short (the same item, a wallet ₱100 short), loading (held),
 * gone (404) and error (500). Reference: design/references/pages/kiosk-buy-item-id/
 */

const ID = 'cmusqvwee000p12vq5nruw0id';
const DIR = join(__dirname, '..', '..', '..', '..', 'fixtures', 'visual', 'redesign', 'kiosk', 'pages-buy-item-id');
const fixture = (name: string) => JSON.parse(readFileSync(join(DIR, `${name}.populated.json`), 'utf8'));

async function serve(page: Page, item: 'ok' | 'hold' | 404 | 500) {
  await page.route((u) => u.pathname === `/api/items/${ID}`, (r) =>
    item === 'hold' ? undefined : item === 'ok' ? r.fulfill({ json: fixture('item') }) : r.fulfill({ status: item, json: { message: item === 404 ? 'Item not found' : 'Internal server error' } }),
  );
  await page.route((u) => u.pathname === '/api/reviews', (r) => r.fulfill({ json: fixture('reviews') }));
}

const cases: [string, 'ok' | 'hold' | 404 | 500, string, string][] = [
  ['populated', 'ok', '1000.00', 'ready'],
  ['short', 'ok', '710.00', 'ready'],
  ['loading', 'hold', '1000.00', 'loading'],
  ['gone', 404, '1000.00', 'gone'],
  ['error', 500, '1000.00', 'failed'],
];

for (const [name, item, balance, state] of cases) {
  test(`buy-item ${name}`, { tag: '@pages/kiosk-buy-item-id' }, async ({ page }) => {
    await frozenBuyer(page, balance);
    await serve(page, item);
    await page.goto(`/buy/item/${ID}`, { waitUntil: 'load', timeout: 60_000 });
    await page.locator(`[data-buy-item="${state}"]`).waitFor({ timeout: 30_000 });
    if (state === 'ready') await page.locator('[data-bi-rating]').waitFor();
    await shot(page, `kiosk-buy-item-${name}`);
  });
}

// Phase 5E E11.3: a listing with three photos and a video, as the kiosk gallery (touch-scale arrows and thumbnails, the video's
// thumbnail last), on its second photo. The photos are the shop's harness imagery set, served by the test: the same pixels
// every run, nothing added to the kiosk app.
const IMAGERY = join(__dirname, '..', '..', '..', '..', '..', 'client', 'shop', 'public', 'harness', 'imagery');
test('buy-item gallery with photos and a video', { tag: '@pages/kiosk-buy-item-id' }, async ({ page }) => {
  const body = fixture('item');
  const item = body.item ?? body;
  item.imageUrls = ['/media/test/calculator-9x16.jpg', '/media/test/sneaker-4x3.jpg', '/media/test/mug-white-1x1.jpg'];
  item.imageUrl = item.imageUrls[0];
  item.videoUrl = '/media/test/turning-item.webm';
  await frozenBuyer(page, '1000.00');
  await page.route((u) => u.pathname.startsWith('/media/test/'), (r) => {
    const file = new URL(r.request().url()).pathname.split('/').pop()!;
    return r.fulfill({ body: readFileSync(join(IMAGERY, file)), contentType: file.endsWith('.webm') ? 'video/webm' : 'image/jpeg' });
  });
  await page.route((u) => u.pathname === `/api/items/${ID}`, (r) => r.fulfill({ json: body }));
  await page.route((u) => u.pathname === '/api/reviews', (r) => r.fulfill({ json: fixture('reviews') }));
  await page.goto(`/buy/item/${ID}`, { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-buy-item="ready"]').waitFor({ timeout: 30_000 });
  await page.locator('[data-bi-rating]').waitFor();
  const g = page.locator('[data-bi-gallery] .media-gallery');
  await g.locator('[data-gallery-next]').click();
  await g.locator('[data-gallery-slide="1"] [data-photo-state="loaded"]').waitFor({ timeout: 20_000 });
  await page.waitForFunction(() => !document.querySelector('[data-bi-gallery] [data-photo-state="loading"]'), null, { timeout: 20_000 });
  await shot(page, 'kiosk-buy-item-gallery');
});
