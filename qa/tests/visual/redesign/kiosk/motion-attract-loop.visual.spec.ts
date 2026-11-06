import { shot, test } from '../_redesign';

/**
 * motion/attract-loop (kiosk, Phase 5D): its harness frames at 1080x1920 portrait with the reduced-motion twin; the motion itself
 * is proven by qa/tests/works/kiosk/motion-attract-loop.works.spec.ts. Reference: design/references/motion/attract-loop/
 */

test('attract-loop slide-0', { tag: '@motion/attract-loop' }, async ({ page }) => {
  await page.goto('/harness/motion/attract-loop?view=slide-0', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-attract]').first().waitFor();
  await page.evaluate(() => document.fonts.ready);
  await shot(page, 'kiosk-motion-attract-loop-slide-0', { fullPage: false });
});

test('attract-loop slide-1', { tag: '@motion/attract-loop' }, async ({ page }) => {
  await page.goto('/harness/motion/attract-loop?view=slide-1', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-attract]').first().waitFor();
  await page.evaluate(() => document.fonts.ready);
  await shot(page, 'kiosk-motion-attract-loop-slide-1', { fullPage: false });
});

test('attract-loop slide-2', { tag: '@motion/attract-loop' }, async ({ page }) => {
  await page.goto('/harness/motion/attract-loop?view=slide-2', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-attract]').first().waitFor();
  await page.evaluate(() => document.fonts.ready);
  await shot(page, 'kiosk-motion-attract-loop-slide-2', { fullPage: false });
});
