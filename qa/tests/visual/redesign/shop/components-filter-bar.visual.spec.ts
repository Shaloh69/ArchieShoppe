import type { Page } from '@playwright/test';
import { elementStates, shot, test } from '../_redesign';

/**
 * shop/components/filter-bar (Phase 5D): the harness draws the bar with nothing set, with the search
 * and every filter set, loading, nothing matching and failed, then each card held open (a popover
 * from 768, the bottom sheet on a phone) with the price refusals, at every shop viewport with the
 * reduced-motion twin; then the states of a pill at rest, a pill with a value, and the search field.
 * Reference: design/references/shop/components/filter-bar/
 */

const open = async (page: Page) => {
  await page.goto('/harness/components/filter-bar', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-harness-ready]').waitFor();
  await page.evaluate(() => document.fonts.ready);
};

test('filter bar harness', { tag: '@shop/components/filter-bar' }, async ({ page }) => {
  await open(page);
  await shot(page, 'shop-components-filter-bar');
});

for (const [frame, name] of [['rest', 'pill'], ['set', 'pill-set']] as const) {
  test(`filter bar ${name} states`, { tag: '@shop/components/filter-bar' }, async ({ page }) => {
    await open(page);
    await elementStates(page, page.locator(`[data-frame="${frame}"] [data-filter-pill="category"]`), `shop-components-filter-bar-${name}`, 8);
  });
}

test('filter bar search states', { tag: '@shop/components/filter-bar' }, async ({ page }) => {
  await open(page);
  const input = page.locator('[data-frame="set"] input[data-filter-search]');
  await elementStates(page, input, 'shop-components-filter-bar-search', 6, page.locator('[data-frame="set"] [data-box]'));
});
