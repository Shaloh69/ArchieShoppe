import { shot, test } from '../_redesign';

/**
 * motion/number-change (Phase 5D): the harness draws a balance, a count and a small count with RollingNumber at rest, at
 * every shop viewport with the reduced-motion twin.
 * Reference: design/references/motion/number-change/
 */

test('number change harness', { tag: '@motion/number-change' }, async ({ page }) => {
  await page.goto('/harness/motion/number-change', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-frame="badge"] .rolling-number').waitFor();
  await shot(page, 'shop-motion-number-change');
});