import { expect, shot, test } from '../_redesign';

/**
 * components/locker-unlock (kiosk, Phase 5D): ready, sending, open (5 s left), ended and unreachable at 1080x1920 portrait
 * with the reduced-motion twin. The fake clock holds the countdown still (it runs on setInterval) and is advanced only to end
 * the window. Reference: design/references/components/locker-unlock/
 */

for (const view of ['ready', 'sending', 'open', 'ended', 'unreachable']) {
  test(`locker unlock ${view}`, { tag: '@components/locker-unlock' }, async ({ page }) => {
    await page.clock.install({ time: new Date('2026-11-06T04:00:00.000Z') });
    await page.clock.pauseAt(new Date('2026-11-06T04:00:01.000Z')); // held: no tick until runFor
    await page.goto(`/harness/components/locker-unlock?view=${view}`, { waitUntil: 'load', timeout: 60_000 });
    await page.locator('[data-unlock]').waitFor();
    if (view === 'ended') {
      await expect(page.locator('[data-unlock]')).toHaveAttribute('data-unlock', 'open');
      await page.clock.runFor(6_000);
    }
    await expect(page.locator('[data-unlock]')).toHaveAttribute('data-unlock', view);
    await page.evaluate(() => document.fonts.ready);
    await shot(page, `kiosk-components-locker-unlock-${view}`, { fullPage: false });
  });
}
