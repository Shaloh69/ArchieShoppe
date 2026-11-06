import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { shot, test } from '../_redesign';
import { frozenBuyer } from './_kiosk-visual';
import type { Page } from '@playwright/test';

/**
 * pages/kiosk-buy-confirm (Phase 5D): the real /buy/confirm at 1080x1920, each with its reduced-motion twin: populated (a frozen
 * real item; the wallet covers it), short (a wallet ₱100 short: Pay disabled), loading (held), gone (404), error (500) and
 * refused (the order POST answers 409: the reason and "nothing was taken"). Reference: design/references/pages/kiosk-buy-confirm/
 */

const ID = 'cmusqvwee000p12vq5nruw0id';
const DIR = join(__dirname, '..', '..', '..', '..', 'fixtures', 'visual', 'redesign', 'kiosk', 'pages-buy-confirm');
const item = JSON.parse(readFileSync(join(DIR, 'item.populated.json'), 'utf8'));

type Mode = 'ok' | 'hold' | 404 | 500;

async function serve(page: Page, mode: Mode) {
  await page.route((u) => u.pathname === `/api/items/${ID}`, (r) =>
    mode === 'hold' ? undefined : mode === 'ok' ? r.fulfill({ json: item }) : r.fulfill({ status: mode, json: { message: mode === 404 ? 'Item not found' : 'Internal server error' } }),
  );
}

const cases: [string, Mode, string, string][] = [
  ['populated', 'ok', '1000.00', 'ready'],
  ['short', 'ok', '710.00', 'ready'],
  ['loading', 'hold', '1000.00', 'loading'],
  ['gone', 404, '1000.00', 'gone'],
  ['error', 500, '1000.00', 'failed'],
  ['refused', 'ok', '1000.00', 'ready'],
];

for (const [name, mode, balance, state] of cases) {
  test(`buy-confirm ${name}`, { tag: '@pages/kiosk-buy-confirm' }, async ({ page }) => {
    await frozenBuyer(page, balance);
    await serve(page, mode);
    if (name === 'refused') {
      await page.route((u) => u.pathname === '/api/orders', (r) => r.fulfill({ status: 409, json: { message: 'Someone else bought this item a moment ago.' } }));
    }
    await page.goto(`/buy/confirm?itemId=${ID}`, { waitUntil: 'load', timeout: 60_000 });
    await page.locator(`[data-buy-confirm="${state}"]`).waitFor({ timeout: 30_000 });
    if (name === 'refused') {
      await page.waitForFunction(() => {
        const el = document.querySelector('[data-bc-pay]');
        return !!el && Object.keys(el).some((k) => k.startsWith('__reactFiber'));
      });
      await page.locator('[data-bc-pay]').click();
      await page.locator('[data-bc-refusal]').waitFor();
    }
    await shot(page, `kiosk-buy-confirm-${name}`);
  });
}
