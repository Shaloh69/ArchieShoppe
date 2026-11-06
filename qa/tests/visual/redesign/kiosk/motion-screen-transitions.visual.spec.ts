import { shot, test } from '../_redesign';

/**
 * motion/screen-transitions (kiosk, Phase 5D): its harness frames at 1080x1920 portrait with the reduced-motion twin; the motion itself
 * is proven by qa/tests/works/kiosk/motion-screen-transitions.works.spec.ts. Reference: design/references/motion/screen-transitions/
 */

test('screen-transitions frames', { tag: '@motion/screen-transitions' }, async ({ page }) => {
  await page.goto('/harness/motion/screen-transitions', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-held="reset"]').first().waitFor();
  await page.evaluate(() => document.fonts.ready);
  await shot(page, 'kiosk-motion-screen-transitions-frames', { fullPage: true });
});
