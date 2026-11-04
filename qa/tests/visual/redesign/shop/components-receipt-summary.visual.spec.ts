import type { Page } from '@playwright/test';
import { shot, test } from '../_redesign';

/**
 * components/receipt-summary (Phase 5D): the harness draws the order receipt for its buyer in every
 * order status (ready, late, complete, refund requested, refunded, part refunded, cancelled, an older
 * order with no recorded split), for its seller, the refund receipt (full, 75%, approved, part
 * approved, denied), loading, failed and offline, at every shop viewport with the reduced-motion twin.
 * Reference: design/references/components/receipt-summary/
 */

const open = async (page: Page) => {
  await page.goto('/harness/components/receipt-summary', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-harness-ready]').waitFor();
  await page.locator('[data-frame="offline"] [data-receipt="failed"]').waitFor();
  await page.evaluate(() => document.fonts.ready);
};

test('receipt summary harness', { tag: '@components/receipt-summary' }, async ({ page }) => {
  await open(page);
  await shot(page, 'shop-components-receipt-summary');
});
