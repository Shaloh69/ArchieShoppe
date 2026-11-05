import type { Page } from '@playwright/test';
import { elementStates, shot, test } from '../_redesign';

/**
 * components/connection-banner (Phase 5D): the harness draws the banner still, in context under the top bar with the
 * page pushed down, offline with and without "last reached", UniThrift unreachable, Try again running, back online,
 * at every shop viewport with the reduced-motion twin; then the states of Try again.
 * Reference: design/references/components/connection-banner/
 */

const open = async (page: Page) => {
  await page.goto('/harness/components/connection-banner', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-harness-ready]').waitFor();
  await page.locator('[data-frame="back"] [data-connection-banner="back"]').waitFor();
  await page.evaluate(() => document.fonts.ready);
};

test('connection banner harness', { tag: '@components/connection-banner' }, async ({ page }) => {
  await open(page);
  await shot(page, 'shop-components-connection-banner');
});

test('connection banner Try again states', { tag: '@components/connection-banner' }, async ({ page }) => {
  await open(page);
  await elementStates(page, page.locator('[data-frame="offline"] [data-connection-retry]'), 'shop-components-connection-banner-retry', 8);
});
