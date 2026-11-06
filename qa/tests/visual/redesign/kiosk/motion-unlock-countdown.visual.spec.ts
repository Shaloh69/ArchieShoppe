import { shot, test } from '../_redesign';

/**
 * motion/unlock-countdown (kiosk, Phase 5D): its harness frames at 1080x1920 portrait with the reduced-motion twin; the motion itself
 * is proven by qa/tests/works/kiosk/motion-unlock-countdown.works.spec.ts. Reference: design/references/motion/unlock-countdown/
 */

test('unlock-countdown frames', { tag: '@motion/unlock-countdown' }, async ({ page }) => {
  await page.goto('/harness/motion/unlock-countdown', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-unlock="ended"]').first().waitFor();
  await page.evaluate(() => document.fonts.ready);
  await shot(page, 'kiosk-motion-unlock-countdown-frames', { fullPage: true });
});
