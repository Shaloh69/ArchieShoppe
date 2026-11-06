import { shot, test } from '../_redesign';

/**
 * motion/code-entry-feedback (kiosk, Phase 5D): its harness frames at 1080x1920 portrait with the reduced-motion twin; the motion itself
 * is proven by qa/tests/works/kiosk/motion-code-entry-feedback.works.spec.ts. Reference: design/references/motion/code-entry-feedback/
 */

test('code-entry-feedback frames', { tag: '@motion/code-entry-feedback' }, async ({ page }) => {
  await page.goto('/harness/motion/code-entry-feedback', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-frame="accepted"]').first().waitFor();
  await page.evaluate(() => document.fonts.ready);
  await shot(page, 'kiosk-motion-code-entry-feedback-frames', { fullPage: false });
});
