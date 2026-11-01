import type { Page } from '@playwright/test';
import { elementStates, shot, test } from '../_redesign';

/**
 * shop/components/item-card (Phase 5D): the harness draws tiles in the browse grid (a photo, saved,
 * a long title with a broken photo, saving, signed out, loading) and rows (a photo, saved with no
 * photo, loading) at every shop viewport with the reduced-motion twin; then the states of the tile
 * link (hover underlines the title and lifts the photo, focus rings the tile) and of the heart, not
 * saved and saved.
 * Reference: design/references/shop/components/item-card/
 */

const open = async (page: Page) => {
  await page.goto('/harness/components/item-card', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-harness-ready]').waitFor();
  await page.evaluate(() => document.fonts.ready);
  await page.locator('[data-frame="photo"] [data-photo-state="loaded"] img').evaluate((img: HTMLImageElement) => img.decode());
};

test('item card harness', { tag: '@shop/components/item-card' }, async ({ page }) => {
  await open(page);
  await shot(page, 'shop-components-item-card');
});

test('item card link states', { tag: '@shop/components/item-card' }, async ({ page }) => {
  await open(page);
  const frame = page.locator('[data-frame="photo"] [data-card]');
  await elementStates(page, page.locator('[data-frame="photo"] [data-card-link]'), 'shop-components-item-card-link', 10, frame);
});

for (const [frame, name] of [['photo', 'heart'], ['saved', 'heart-saved']] as const) {
  test(`item card ${name} states`, { tag: '@shop/components/item-card' }, async ({ page }) => {
    await open(page);
    await elementStates(page, page.locator(`[data-frame="${frame}"] [data-card-save]`), `shop-components-item-card-${name}`, 8);
  });
}
