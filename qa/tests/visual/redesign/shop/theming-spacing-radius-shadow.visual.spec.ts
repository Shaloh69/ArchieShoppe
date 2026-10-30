import { shot, test } from '../_redesign';

/**
 * shop/theming/spacing-radius-shadow (Phase 5D): the token layer has no data and no interaction
 * states, so its visual set is the harness at every shop viewport, plus its reduced-motion twin
 * (shot()). Reference: design/references/shop/theming/spacing-radius-shadow/
 */

test('spacing-radius-shadow harness', { tag: '@shop/theming/spacing-radius-shadow' }, async ({ page }) => {
  await page.goto('/harness/theming/spacing-radius-shadow', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-harness-ready]').waitFor();
  await shot(page, 'shop-theming-spacing-radius-shadow');
});
