import type { Page } from '@playwright/test';
import { expect, settle, shot, test } from '../_redesign';

/**
 * shop/components/state-block (Phase 5D): the harness draws the six variants (empty, empty after a
 * filter, error, error while retrying, offline, not found with a second way out, runtime error,
 * a long heading) and the page-sized block, at every shop viewport with the reduced-motion twin;
 * then the runtime error with its Details opened.
 * Reference: design/references/shop/components/state-block/
 */

const open = async (page: Page) => {
  await page.goto('/harness/components/state-block', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-harness-ready]').waitFor();
  await page.evaluate(() => document.fonts.ready);
};

test('state block harness', { tag: '@shop/components/state-block' }, async ({ page }) => {
  await open(page);
  await shot(page, 'shop-components-state-block');
});

test('state block runtime details open', { tag: '@shop/components/state-block' }, async ({ page }) => {
  await open(page);
  const frame = page.locator('[data-frame="runtime"]');
  await frame.locator('summary').click();
  await settle(page);
  await frame.scrollIntoViewIfNeeded();
  const b = (await frame.boundingBox())!;
  const m = 8;
  await expect(page).toHaveScreenshot('shop-components-state-block-details-open.png', {
    clip: { x: Math.max(0, b.x - m), y: Math.max(0, b.y - m), width: b.width + 2 * m, height: b.height + 2 * m },
    animations: 'disabled',
  });
});
