import { shot, test } from '../_redesign';

/**
 * motion/toast-motion (Phase 5D): the harness draws three toasts, the middle one leaving held at its midpoint, and the two
 * left after the reflow, at every shop viewport with the reduced-motion twin.
 * Reference: design/references/motion/toast-motion/
 */

test('toast motion harness', { tag: '@motion/toast-motion' }, async ({ page }) => {
  await page.goto('/harness/motion/toast-motion', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-frame="after"] .toast').nth(1).waitFor();
  await shot(page, 'shop-motion-toast-motion');
});
