import { shot, test } from '../_redesign';

/**
 * theming/iconography (Phase 5D): the token layer and the icon button have no data; the
 * button's states are drawn side by side in the harness, so the visual set is the harness at
 * every shop viewport, plus its reduced-motion twin (shot()).
 * Reference: design/references/theming/iconography/
 */

test('iconography harness', { tag: '@theming/iconography' }, async ({ page }) => {
  await page.goto('/harness/theming/iconography', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-harness-ready]').waitFor();
  await shot(page, 'shop-theming-iconography');
});
