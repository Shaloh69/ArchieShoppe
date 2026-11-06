import { shot, test } from '../_redesign';

/**
 * motion/success-celebration (kiosk, Phase 5D): its harness frames at 1080x1920 portrait with the reduced-motion twin; the motion itself
 * is proven by qa/tests/works/kiosk/motion-success-celebration.works.spec.ts. Reference: design/references/motion/success-celebration/
 */

test('success-celebration frames', { tag: '@motion/success-celebration' }, async ({ page }) => {
  await page.goto('/harness/motion/success-celebration', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-frame="dropoff"]').first().waitFor();
  await page.evaluate(() => document.fonts.ready);
  await shot(page, 'kiosk-motion-success-celebration-frames', { fullPage: true });
});
