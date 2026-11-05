import { elementStates, shot, test } from '../_redesign';

/**
 * sprites/icon-set (Phase 5D): the harness draws the whole set by domain in regular, Shop and Money in duotone
 * at xl and in fill, and the no-match state, at every shop viewport with the reduced-motion twin; the live
 * catalogue's copy cell in default, hover, focus-visible and active.
 * Reference: design/references/sprites/icon-set/
 */

test('icon set harness', { tag: '@sprites/icon-set' }, async ({ page }) => {
  await page.goto('/harness/sprites/icon-set', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-harness-ready]').waitFor();
  await page.locator('[data-frame="no-match"] button').waitFor();
  await shot(page, 'shop-sprites-icon-set');
});

test('icon set copy cell states', { tag: '@sprites/icon-set' }, async ({ page }) => {
  await page.goto('/harness/sprites/icon-set?live=icons', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-copy="home"]').waitFor();
  await elementStates(page, page.locator('[data-copy="home"]'), 'shop-sprites-icon-set-copy');
});
