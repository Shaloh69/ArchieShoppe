import { shot, test } from '../_redesign';

/**
 * sprites/onboarding-art (Phase 5D): the harness draws the eight step arts with their register, the illustrated tour at
 * Buying step 1 and Selling's last step, and the three sizes, at every shop viewport with the reduced-motion twin.
 * Reference: design/references/sprites/onboarding-art/
 */

test('onboarding art harness', { tag: '@sprites/onboarding-art' }, async ({ page }) => {
  await page.goto('/harness/sprites/onboarding-art', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-harness-ready]').waitFor();
  await page.locator('[data-frame="tour-sell-last"] [data-onboarding-art="paid"]').waitFor();
  await page.locator('[data-frame="size-lg"] svg').waitFor();
  await shot(page, 'shop-sprites-onboarding-art');
});
