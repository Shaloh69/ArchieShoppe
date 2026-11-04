import type { Page } from '@playwright/test';
import { shot, test } from '../_redesign';

/**
 * components/order-timeline (Phase 5D): the harness draws an order's history for its buyer (waiting
 * for pickup, pickup time over, completed by an admin or when the hold ran out, refund asked, refunded,
 * part refunded, denied automatically or by an admin, cancelled), for its seller (waiting, complete),
 * loading and failed, at every shop viewport with the reduced-motion twin.
 * Reference: design/references/components/order-timeline/
 */

const open = async (page: Page) => {
  await page.goto('/harness/components/order-timeline', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-harness-ready]').waitFor();
  await page.locator('[data-frame="failed"] [data-timeline="failed"]').waitFor();
  await page.evaluate(() => document.fonts.ready);
};

test('order timeline harness', { tag: '@components/order-timeline' }, async ({ page }) => {
  await open(page);
  await shot(page, 'shop-components-order-timeline');
});
