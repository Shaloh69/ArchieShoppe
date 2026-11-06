import { expect, test } from '../_works';
import { animationsOf, motionOn } from './_motion';

/**
 * motion/unlock-countdown works check (kiosk), on the real useOpenLocker hook and LockerUnlock (?live=stub: a send that
 * answers "unlocked"; the real API path is the gated components/locker-unlock works spec) with Playwright's fake clock: the
 * door unlocking swells the ring (lu-open, 360 ms); every second the number is a new element that drops in (lu-tick,
 * 240 ms) while the arc drains one fifth on a 1 s linear transition; the window ends empty; reduced motion: no animation, no
 * transition, the same numbers. design/references/motion/unlock-countdown/NOTES.md
 */

const offsetOf = (page: import('@playwright/test').Page) => page.locator('.lu-arc').evaluate((n) => Number(n.getAttribute('stroke-dashoffset')));

test('open swells, each second ticks in, the arc drains', async ({ page }) => {
  await motionOn(page);
  await page.clock.install({ time: new Date('2026-11-06T04:00:00.000Z') });
  await page.clock.pauseAt(new Date('2026-11-06T04:00:01.000Z'));
  await page.goto('/harness/motion/unlock-countdown?live=stub', { waitUntil: 'load', timeout: 60_000 });
  const unlock = page.locator('[data-unlock]');
  await page.locator('[data-unlock-press]').click();
  await expect(unlock).toHaveAttribute('data-unlock', 'open');
  await expect(unlock).toHaveAttribute('data-seconds', '5');
  expect(await animationsOf(page.locator('.lu-ring'))).toEqual(['lu-open:360']);
  expect(await animationsOf(page.locator('.lu-seconds'))).toEqual(['lu-tick:240']);
  expect(await page.locator('.lu-arc').evaluate((n) => getComputedStyle(n).transition)).toContain('stroke-dashoffset 1s linear');

  await page.locator('.lu-seconds').evaluate((n) => ((n as HTMLElement).dataset.old = '1'));
  const drained: number[] = [await offsetOf(page)];
  for (const s of ['4', '3', '2', '1']) {
    await page.clock.runFor(1_000);
    await expect(unlock).toHaveAttribute('data-seconds', s);
    await expect(page.locator('.lu-seconds')).toHaveText(s);
    expect(await page.locator('.lu-seconds').getAttribute('data-old'), 'a new element per second').toBeNull();
    expect(await animationsOf(page.locator('.lu-seconds'))).toEqual(['lu-tick:240']);
    drained.push(await offsetOf(page));
  }
  // Offsets grow by one fifth of the circumference each second (C = 2π·120 ≈ 754).
  const steps = drained.slice(1).map((v, i) => Math.round(v - drained[i]));
  expect(steps).toEqual([151, 151, 151, 151]);
  await page.clock.runFor(1_500);
  await expect(unlock).toHaveAttribute('data-unlock', 'ended');
});

test('reduced motion: the numbers count, nothing moves', async ({ page }) => {
  await motionOn(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.clock.install({ time: new Date('2026-11-06T04:00:00.000Z') });
  await page.clock.pauseAt(new Date('2026-11-06T04:00:01.000Z'));
  await page.goto('/harness/motion/unlock-countdown?live=stub', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-unlock-press]').click();
  await expect(page.locator('[data-unlock]')).toHaveAttribute('data-seconds', '5');
  expect(await animationsOf(page.locator('.lu-ring'))).toEqual([]);
  expect(await animationsOf(page.locator('.lu-seconds'))).toEqual([]);
  await page.clock.runFor(1_000);
  await expect(page.locator('.lu-seconds')).toHaveText('4');
});
