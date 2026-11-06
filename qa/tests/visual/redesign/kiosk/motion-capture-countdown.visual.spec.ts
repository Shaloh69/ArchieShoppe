import { shot, test } from '../_redesign';

/**
 * motion/capture-countdown (kiosk, Phase 5D): its harness frames at 1080x1920 portrait with the reduced-motion twin; the motion itself
 * is proven by qa/tests/works/kiosk/motion-capture-countdown.works.spec.ts. Reference: design/references/motion/capture-countdown/
 */

test('capture-countdown frames', { tag: '@motion/capture-countdown' }, async ({ page }) => {
  await page.goto('/harness/motion/capture-countdown', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-frame="flash"]').first().waitFor();
  await page.evaluate(() => document.fonts.ready);
  await shot(page, 'kiosk-motion-capture-countdown-frames', { fullPage: true });
});
