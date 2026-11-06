import { shot, test } from '../_redesign';

/**
 * sprites/attract-art (kiosk, Phase 5D): the welcome scene at 1080x1920 portrait with the reduced-motion twin.
 * Reference: design/references/sprites/attract-art/
 */

test('attract art harness', { tag: '@sprites/attract-art' }, async ({ page }) => {
  await page.goto('/harness/sprites/attract-art', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-harness-ready]').waitFor();
  await page.evaluate(() => document.fonts.ready);
  await shot(page, 'kiosk-sprites-attract-art', { fullPage: false });
});
