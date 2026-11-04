import type { Page } from '@playwright/test';
import { shot, test } from '../_redesign';

/**
 * components/tutorial (Phase 5D): the harness draws the tour in place, Buying at the first, a middle and the
 * last step, Selling at its first and last, at every shop viewport with the reduced-motion twin.
 * Reference: design/references/components/tutorial/
 */

const open = async (page: Page) => {
  await page.goto('/harness/components/tutorial', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-harness-ready]').waitFor();
  await page.locator('[data-frame="sell-last"] [data-tutorial-step="paid"]').waitFor();
  await page.evaluate(() => document.fonts.ready);
};

test('tutorial harness', { tag: '@components/tutorial' }, async ({ page }) => {
  await open(page);
  await shot(page, 'shop-components-tutorial');
});
