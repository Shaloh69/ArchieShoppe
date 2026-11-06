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
