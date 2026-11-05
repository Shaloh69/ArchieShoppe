import { shot, test } from '../_redesign';

/**
 * sprites/mascot (Phase 5D): the harness draws Tote's eight poses at lg, the five sizes and three poses on a
 * raised card, at every shop viewport with the reduced-motion twin (QA mode draws every pose at rest).
 * Reference: design/references/sprites/mascot/
 */

test('mascot harness', { tag: '@sprites/mascot' }, async ({ page }) => {
  await page.goto('/harness/sprites/mascot', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-harness-ready]').waitFor();
  await page.locator('[data-frame="card"] [data-mascot-pose="oops"]').waitFor();
  await shot(page, 'shop-sprites-mascot');
});
