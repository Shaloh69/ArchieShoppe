import { shot, test } from '../_redesign';

/**
 * loading/page-loading (Phase 5D): the harness draws the route bar waiting (still) and arriving on a top-bar stand-in,
 * and the content wait with and without a sub-line, at every shop viewport with the reduced-motion twin.
 * Reference: design/references/loading/page-loading/
 */

test('page loading harness', { tag: '@loading/page-loading' }, async ({ page }) => {
  await page.goto('/harness/loading/page-loading', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-frame="content-sub"] [data-page-loading="shown"]').waitFor();
  await shot(page, 'shop-loading-page-loading');
});
