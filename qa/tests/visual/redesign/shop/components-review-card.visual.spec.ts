import type { Page } from '@playwright/test';
import { shot, test } from '../_redesign';

/**
 * components/review-card (Phase 5D): the harness draws the review cards (comment, stars only, long and
 * clamped, one star, no name), the summary with its list and with no reviews, loading and failed, and the
 * write form empty and refused before sending, at every shop viewport with the reduced-motion twin.
 * Reference: design/references/components/review-card/
 */

const open = async (page: Page) => {
  await page.goto('/harness/components/review-card', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-harness-ready]').waitFor();
  await page.locator('[data-frame="list-failed"] [data-reviews="failed"]').waitFor();
  await page.locator('[data-frame="write-refused"] [data-error-summary]').waitFor();
  await page.locator('[data-frame="long"] [data-review-more]').waitFor();
  await page.evaluate(() => document.fonts.ready);
};

test('review card harness', { tag: '@components/review-card' }, async ({ page }) => {
  await open(page);
  await shot(page, 'shop-components-review-card');
});
