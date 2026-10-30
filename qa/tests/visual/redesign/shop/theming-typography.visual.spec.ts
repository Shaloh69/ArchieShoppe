import { shot, test } from '../_redesign';

/**
 * shop/theming/typography (Phase 5D): the token layer has no data and no interaction states, so
 * its visual set is the harness at every shop viewport, plus its reduced-motion twin (shot()).
 * Reference: design/references/shop/theming/typography/
 */

test('typography harness', { tag: '@shop/theming/typography' }, async ({ page }) => {
  await page.goto('/harness/theming/typography', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-harness-ready]').waitFor();
  await shot(page, 'shop-theming-typography');
});
