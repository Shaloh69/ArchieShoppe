import type { Page } from '@playwright/test';
import { shot, test } from '../_redesign';

/**
 * components/notification-item (Phase 5D): the harness draws the rows (unread, read, long and without a
 * link, marking in progress, every kind) and the lists (grouped, all read, empty, loading, failed), at every
 * shop viewport with the reduced-motion twin.
 * Reference: design/references/components/notification-item/
 */

const open = async (page: Page) => {
  await page.goto('/harness/components/notification-item', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-harness-ready]').waitFor();
  await page.locator('[data-frame="list-failed"] [data-notifications="failed"]').waitFor();
  await page.locator('[data-frame="list"] [data-notification-group="earlier"]').waitFor();
  await page.evaluate(() => document.fonts.ready);
};

test('notification item harness', { tag: '@components/notification-item' }, async ({ page }) => {
  await open(page);
  await shot(page, 'shop-components-notification-item');
});
