import { shot, test } from '../_redesign';

/**
 * motion/wishlist-toggle (Phase 5D): the harness draws the heart at rest (outline, filled) and the save moment still at
 * 0 / 120 / 240 / 420 ms and the unsave swell, at every shop viewport with the reduced-motion twin.
 * Reference: design/references/motion/wishlist-toggle/
 */

test('wishlist toggle harness', { tag: '@motion/wishlist-toggle' }, async ({ page }) => {
  await page.goto('/harness/motion/wishlist-toggle', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-frame="unsave"] svg').waitFor();
  await shot(page, 'shop-motion-wishlist-toggle');
});
