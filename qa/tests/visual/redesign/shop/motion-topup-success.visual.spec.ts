import { shot, test } from '../_redesign';

/**
 * motion/topup-success (Phase 5D): the harness draws the waiting, approved (at rest) and rejected cards at every shop
 * viewport with the reduced-motion twin.
 * Reference: design/references/motion/topup-success/
 */

test('top-up success harness', { tag: '@motion/topup-success' }, async ({ page }) => {
  await page.goto('/harness/motion/topup-success', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-frame="rejected"] [data-topup-moment="rejected"]').waitFor();
  await shot(page, 'shop-motion-topup-success');
});
