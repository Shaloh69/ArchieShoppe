import { shot, test } from '../_redesign';

/**
 * motion/page-transitions (Phase 5D): the harness lists the shop's real route moves with the transition each gets and a
 * page at rest inside PageTransition, at every shop viewport with the reduced-motion twin.
 * Reference: design/references/motion/page-transitions/
 */

test('page transitions harness', { tag: '@motion/page-transitions' }, async ({ page }) => {
  await page.goto('/harness/motion/page-transitions', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-frame="rest"] [data-transition]').waitFor();
  await shot(page, 'shop-motion-page-transitions');
});
