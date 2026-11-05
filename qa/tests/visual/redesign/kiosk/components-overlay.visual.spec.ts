import { expect, shot, test } from '../_redesign';

/**
 * components/overlay (kiosk, Phase 5D): the "How it works" overlay on buy steps 1, 3, 4 and sell step 2 at 1080x1920 portrait
 * with the reduced-motion twin, and the screen it opens from, closed. Reference: design/references/components/overlay/
 */

for (const view of ['buy-1', 'buy-3', 'buy-4', 'sell-2']) {
  test(`overlay ${view}`, { tag: '@components/overlay' }, async ({ page }) => {
    await page.goto(`/harness/components/overlay?view=${view}`, { waitUntil: 'load', timeout: 60_000 });
    await page.locator('[data-overlay-ready]').waitFor({ state: 'attached' });
    const [track, n] = view.split('-');
    await expect(page.locator('[data-overlay]')).toHaveAttribute('data-step', n);
    await expect(page.locator('[data-overlay]')).toHaveAttribute('data-track', track);
    await page.evaluate(() => document.fonts.ready);
    await shot(page, `kiosk-components-overlay-${view}`, { fullPage: false });
  });
}

test('overlay closed until asked', { tag: '@components/overlay' }, async ({ page }) => {
  await page.goto('/harness/components/overlay?view=live', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-live-open]').waitFor();
  await expect(page.locator('[data-overlay]')).toHaveCount(0);
  await shot(page, 'kiosk-components-overlay-closed', { fullPage: false });
});
