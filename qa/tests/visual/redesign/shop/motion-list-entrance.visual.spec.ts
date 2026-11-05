import { shot, test } from '../_redesign';

/**
 * motion/list-entrance (Phase 5D): the harness draws a list of 12 at rest with the delay each item gets, at every shop
 * viewport with the reduced-motion twin.
 * Reference: design/references/motion/list-entrance/
 */

test('list entrance harness', { tag: '@motion/list-entrance' }, async ({ page }) => {
  await page.goto('/harness/motion/list-entrance', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-fixed-list] .stagger-item').nth(11).waitFor();
  await shot(page, 'shop-motion-list-entrance');
});
