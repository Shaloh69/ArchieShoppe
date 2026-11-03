import type { Page } from '@playwright/test';
import { shot, test } from '../_redesign';

/**
 * components/top-up-form (Phase 5D): the harness draws the form empty, with a chip chosen, with a
 * typed amount, refused before sending (below, above, not a number, too many decimals), sending,
 * refused by the API (409, 503, offline) and as the receipt, at every shop viewport with the
 * reduced-motion twin. Reference: design/references/components/top-up-form/
 */

const open = async (page: Page) => {
  await page.goto('/harness/components/top-up-form', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-harness-ready]').waitFor();
  await page.locator('[data-frame="offline"] [data-error-summary]').waitFor();
  await page.evaluate(() => document.fonts.ready);
};

test('top-up form harness', { tag: '@components/top-up-form' }, async ({ page }) => {
  await open(page);
  await shot(page, 'shop-components-top-up-form');
});
