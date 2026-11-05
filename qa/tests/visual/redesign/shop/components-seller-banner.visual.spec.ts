import type { Page } from '@playwright/test';
import { elementStates, shot, test } from '../_redesign';

/**
 * components/seller-banner (Phase 5D): the harness draws the invite (facts ready, loading, failed), the confirm, the
 * confirm running, the API's refusal, offline and done, on frozen fixture facts, at every shop viewport with the
 * reduced-motion twin; then the states of Start selling and of the close.
 * Reference: design/references/components/seller-banner/
 */

const open = async (page: Page) => {
  await page.goto('/harness/components/seller-banner', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-harness-ready]').waitFor();
  await page.locator('[data-frame="done"] [data-seller-banner="done"]').waitFor();
  await page.evaluate(() => document.fonts.ready);
};

test('seller banner harness', { tag: '@components/seller-banner' }, async ({ page }) => {
  await open(page);
  await shot(page, 'shop-components-seller-banner');
});

test('seller banner Start selling states', { tag: '@components/seller-banner' }, async ({ page }) => {
  await open(page);
  await elementStates(page, page.locator('[data-frame="invite"] [data-seller-start]'), 'shop-components-seller-banner-start', 8);
});

test('seller banner close states', { tag: '@components/seller-banner' }, async ({ page }) => {
  await open(page);
  await elementStates(page, page.locator('[data-frame="invite"] [data-seller-close]'), 'shop-components-seller-banner-close', 8);
});
