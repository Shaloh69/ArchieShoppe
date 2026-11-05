import { shot, test } from '../_redesign';

/**
 * sprites/empty-state-art (Phase 5D): the harness draws the ten arts with their register, each composed in a
 * StateBlock with the page's copy, and the three sizes, at every shop viewport with the reduced-motion twin.
 * Reference: design/references/sprites/empty-state-art/
 */

test('empty-state art harness', { tag: '@sprites/empty-state-art' }, async ({ page }) => {
  await page.goto('/harness/sprites/empty-state-art', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-harness-ready]').waitFor();
  await page.locator('[data-frame="size-lg"] svg').waitFor();
  await shot(page, 'shop-sprites-empty-state-art');
});
