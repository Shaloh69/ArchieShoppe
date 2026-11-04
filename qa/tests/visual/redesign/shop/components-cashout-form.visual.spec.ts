import type { Page } from '@playwright/test';
import { shot, test } from '../_redesign';

/**
 * components/cashout-form (Phase 5D): the harness draws the form empty, filled, with "Cash out all",
 * refused before sending (nothing entered, below the minimum, above the balance, not a number),
 * sending, refused by the API (insufficient balance, offline), with nothing to cash out, and as the
 * received panel, at every shop viewport with the reduced-motion twin.
 * Reference: design/references/components/cashout-form/
 */

const open = async (page: Page) => {
  await page.goto('/harness/components/cashout-form', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-harness-ready]').waitFor();
  await page.locator('[data-frame="offline"] [data-error-summary]').waitFor();
  await page.evaluate(() => document.fonts.ready);
};

test('cash-out form harness', { tag: '@components/cashout-form' }, async ({ page }) => {
  await open(page);
  await shot(page, 'shop-components-cashout-form');
});
