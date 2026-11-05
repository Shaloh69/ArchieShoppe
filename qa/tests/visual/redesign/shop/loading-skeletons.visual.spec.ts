import { shot, test } from '../_redesign';

/**
 * loading/skeletons (Phase 5D): the harness draws a progressive page (real heading over a skeleton grid), list rows with
 * thumbs and avatars, an item page, a paragraph and a list on a raised card, at every shop viewport with the
 * reduced-motion twin (QA mode holds the shimmer off).
 * Reference: design/references/loading/skeletons/
 */

test('skeletons harness', { tag: '@loading/skeletons' }, async ({ page }) => {
  await page.goto('/harness/loading/skeletons', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-frame="raised"] [data-skeleton-list]').waitFor();
  await shot(page, 'shop-loading-skeletons');
});
