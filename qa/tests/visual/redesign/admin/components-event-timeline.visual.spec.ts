import type { Page } from '@playwright/test';
import { shot, test } from '../_redesign';

/**
 * components/event-timeline (Phase 5E, admin, from the gated components/order-timeline): a refund's history waiting for the
 * return, returned with and without a photo, approved, part refunded, denied with a reason, closed automatically, an unknown
 * event, loading; at every admin viewport with the reduced-motion twin.
 * Reference: design/references/components/event-timeline/
 */

const open = async (page: Page) => {
  await page.goto('/harness/components/event-timeline', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-harness-ready]').waitFor();
};

test('event timeline harness', { tag: '@components/event-timeline' }, async ({ page }) => {
  await open(page);
  await shot(page, 'admin-components-event-timeline');
});
