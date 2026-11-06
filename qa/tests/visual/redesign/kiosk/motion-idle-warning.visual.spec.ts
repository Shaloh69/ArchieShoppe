import { shot, test } from '../_redesign';

/**
 * motion/idle-warning (kiosk, Phase 5D): its harness frames at 1080x1920 portrait with the reduced-motion twin; the motion itself
 * is proven by qa/tests/works/kiosk/motion-idle-warning.works.spec.ts. Reference: design/references/motion/idle-warning/
 */

test('idle-warning arrive', { tag: '@motion/idle-warning' }, async ({ page }) => {
  await page.goto('/harness/motion/idle-warning?view=arrive', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-idle-prompt]').first().waitFor();
  await page.evaluate(() => document.fonts.ready);
  await shot(page, 'kiosk-motion-idle-warning-arrive', { fullPage: false });
});

test('idle-warning urgent', { tag: '@motion/idle-warning' }, async ({ page }) => {
  await page.goto('/harness/motion/idle-warning?view=urgent', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-idle-prompt]').first().waitFor();
  await page.evaluate(() => document.fonts.ready);
  await shot(page, 'kiosk-motion-idle-warning-urgent', { fullPage: false });
});

test('idle-warning held-urgent', { tag: '@motion/idle-warning' }, async ({ page }) => {
  await page.goto('/harness/motion/idle-warning?view=held-urgent', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-held="urgent"]').first().waitFor();
  await page.evaluate(() => document.fonts.ready);
  await shot(page, 'kiosk-motion-idle-warning-held-urgent', { fullPage: false });
});
