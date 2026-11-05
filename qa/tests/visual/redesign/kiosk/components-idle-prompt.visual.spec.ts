import { shot, test } from '../_redesign';

/**
 * components/idle-prompt (kiosk, Phase 5D): the prompt at 15 s and 5 s left and for a signed-in buyer, at 1080x1920 portrait
 * with the reduced-motion twin. Reference: design/references/components/idle-prompt/
 */

for (const view of ['warn-15', 'warn-5', 'signed-in']) {
  test(`idle prompt ${view}`, { tag: '@components/idle-prompt' }, async ({ page }) => {
    await page.goto(`/harness/components/idle-prompt?view=${view}`, { waitUntil: 'load', timeout: 60_000 });
    await page.locator('[data-idle-prompt]').waitFor();
    await page.evaluate(() => document.fonts.ready);
    await shot(page, `kiosk-components-idle-prompt-${view}`, { fullPage: false });
  });
}
