import { shot, test } from '../_redesign';

/**
 * motion/modal-motion (Phase 5D): the harness draws a confirm and a form at rest and each held halfway out (the form is a
 * bottom sheet at 390), at every shop viewport with the reduced-motion twin.
 * Reference: design/references/motion/modal-motion/
 */

test('modal motion harness', { tag: '@motion/modal-motion' }, async ({ page }) => {
  await page.goto('/harness/motion/modal-motion', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-frame="form-out"] [data-modal-panel]').waitFor();
  await shot(page, 'shop-motion-modal-motion');
});