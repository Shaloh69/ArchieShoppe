import { shot, test } from '../_redesign';

/**
 * components/camera-capture (kiosk, Phase 5D): live, locker (the locker camera takes the photo, 2026-11-08), countdown, uploading, failed and unavailable held without a camera (the
 * feed is black, so the captures are deterministic), at 1080x1920 portrait with the reduced-motion twin.
 * Reference: design/references/components/camera-capture/
 */

for (const view of ['live', 'locker', 'countdown', 'uploading', 'failed', 'unavailable']) {
  test(`camera capture ${view}`, { tag: '@components/camera-capture' }, async ({ page }) => {
    await page.goto(`/harness/components/camera-capture?view=${view}`, { waitUntil: 'load', timeout: 60_000 });
    await page.locator(`[data-capture="${view}"]`).waitFor();
    await page.evaluate(() => document.fonts.ready);
    await shot(page, `kiosk-components-camera-capture-${view}`, { fullPage: false });
  });
}
