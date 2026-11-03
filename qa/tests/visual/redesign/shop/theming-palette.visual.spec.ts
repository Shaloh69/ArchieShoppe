import { shot, test } from '../_redesign';

/**
 * theming/palette (Phase 5D): the token layer has no data and no interaction states, so
 * its visual set is the harness at every shop viewport, plus its reduced-motion twin (shot()).
 * Reference: design/references/theming/palette/
 */

test('palette harness', { tag: '@theming/palette' }, async ({ page }) => {
  await page.goto('/harness/theming/palette', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-harness-ready]').waitFor();
  await shot(page, 'shop-theming-palette');
});
