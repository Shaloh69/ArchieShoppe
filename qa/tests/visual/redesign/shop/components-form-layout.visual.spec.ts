import type { Page } from '@playwright/test';
import { expect, settle, shot, test } from '../_redesign';

/**
 * shop/components/form-layout (Phase 5D): the harness draws the profile form at rest, with its
 * fields refused under the error summary, refused by the API, sending and saved, and a longer
 * sell-style form (sections with a glyph and a hint, a row of two, short and medium widths, the
 * actions sticky inside a scrolling frame), at every shop viewport with the reduced-motion twin;
 * then the error summary when it has taken focus, and the long form scrolled to its end.
 * Reference: design/references/shop/components/form-layout/
 */

const open = async (page: Page) => {
  await page.goto('/harness/components/form-layout', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-harness-ready]').waitFor();
  await page.evaluate(() => document.fonts.ready);
};

test('form layout harness', { tag: '@shop/components/form-layout' }, async ({ page }) => {
  await open(page);
  await shot(page, 'shop-components-form-layout');
});

test('form layout error summary focused', { tag: '@shop/components/form-layout' }, async ({ page }) => {
  await open(page);
  const summary = page.locator('[data-frame="fields"] [data-error-summary]');
  await summary.scrollIntoViewIfNeeded();
  await page.keyboard.press('Tab');
  await summary.focus();
  await settle(page);
  await expect(summary).toBeFocused();
  const b = (await summary.boundingBox())!;
  const m = 8;
  await expect(page).toHaveScreenshot('shop-components-form-layout-summary-focus.png', {
    clip: { x: Math.max(0, b.x - m), y: Math.max(0, b.y - m), width: b.width + 2 * m, height: b.height + 2 * m },
    animations: 'disabled',
  });
});

test('form layout long form scrolled to its end', { tag: '@shop/components/form-layout' }, async ({ page }) => {
  await open(page);
  const frame = page.locator('[data-scroll-frame]');
  await frame.scrollIntoViewIfNeeded();
  await frame.evaluate((el) => el.scrollTo(0, el.scrollHeight));
  await settle(page);
  const b = (await frame.boundingBox())!;
  const m = 8;
  await expect(page).toHaveScreenshot('shop-components-form-layout-long-end.png', {
    clip: { x: Math.max(0, b.x - m), y: Math.max(0, b.y - m), width: b.width + 2 * m, height: b.height + 2 * m },
    animations: 'disabled',
  });
});
