import { shot, test } from '../_redesign';

/**
 * sprites/instruction-art (kiosk, Phase 5D): the four pictures at lg on labelled tiles and at md, at 1080x1920 portrait with
 * the reduced-motion twin. Reference: design/references/sprites/instruction-art/
 */

test('instruction art harness', { tag: '@sprites/instruction-art' }, async ({ page }) => {
  await page.goto('/harness/sprites/instruction-art', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-harness-ready]').waitFor();
  await page.evaluate(() => document.fonts.ready);
  await shot(page, 'kiosk-sprites-instruction-art');
});
