import { expect, test } from '../_works';
import { animationsOf, motionOn } from './_motion';

/**
 * motion/idle-warning works check (kiosk), on the real timing hook with Playwright's fake clock (?view=live), and on the real
 * kiosk layout's KioskIdleGuard: the prompt dims the screen in (idle-dim, 400 ms) and rises (idle-rise, 320 ms after 80); each
 * second ticks in (idle-tick, 200 ms) and the last five pulse red then settle amber (idle-urgent, 700 ms); reduced motion: no
 * animation. On a real kiosk route the guard shows the prompt after 30 s, and at 45 s logs out and goes to /welcome (the
 * 45 s total kept; the real 45 s wait is qa/tests/kiosk-idle-timeout.spec.ts). design/references/motion/idle-warning/NOTES.md
 */

test('the prompt dims in, rises, ticks, and the last five pulse red', async ({ page }) => {
  await motionOn(page);
  await page.clock.install({ time: new Date('2026-11-06T04:00:00.000Z') });
  await page.goto('/harness/motion/idle-warning?view=live', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-live-mounted]').waitFor({ state: 'attached' });
  // The live cell is in the server HTML before hydration starts the idle count: step the clock until the prompt shows
  // (it must not show before 30 s of fake time), instead of one jump that can start before the count does.
  const prompt = page.locator('[data-idle-prompt]');
  await page.clock.runFor(29_000);
  await expect(prompt).toHaveCount(0);
  for (let i = 0; i < 20 && !(await prompt.count()); i++) await page.clock.runFor(500);
  await expect(prompt).toHaveAttribute('data-idle-prompt', /^1[45]$/);
  expect(await animationsOf(prompt)).toEqual(['idle-dim:400']);
  expect(await animationsOf(page.locator('.idle-card'))).toEqual(['idle-rise:320+80']);
  expect(await animationsOf(page.locator('.idle-count'))).toEqual(['idle-tick:200']);
  expect(await page.locator('.idle-count').getAttribute('data-urgent')).toBeNull();

  await page.clock.runFor(10_000);
  await expect(prompt).toHaveAttribute('data-idle-prompt', /^[2-5]$/);
  expect(await page.locator('.idle-count').getAttribute('data-urgent')).toBe('');
  expect(await animationsOf(page.locator('.idle-count'))).toEqual(['idle-urgent:700']);
  // Settles back to the amber ring between ticks: hold the fake clock (it otherwise keeps flowing, and a new second would
  // restart the pulse mid-measurement), then let the 700 ms animation finish in real time.
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 50));
  await page.waitForTimeout(900);
  const rest = await page.locator('.idle-count').evaluate((n) => [getComputedStyle(n).transform.replace('matrix(1, 0, 0, 1, 0, 0)', 'none'), getComputedStyle(n).borderTopColor]);
  const amber = await page.evaluate(() => {
    const probe = document.createElement('span');
    probe.style.color = 'var(--color-caution-9)';
    document.body.append(probe);
    const c = getComputedStyle(probe).color;
    probe.remove();
    return c;
  });
  expect(rest).toEqual(['none', amber]);
});

test('reduced motion: the prompt and its count, nothing moves', async ({ page }) => {
  await motionOn(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.clock.install({ time: new Date('2026-11-06T04:00:00.000Z') });
  await page.goto('/harness/motion/idle-warning?view=live', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-live-mounted]').waitFor({ state: 'attached' });
  const shown = page.locator('[data-idle-prompt]');
  await page.clock.runFor(29_000);
  for (let i = 0; i < 20 && !(await shown.count()); i++) await page.clock.runFor(500);
  await page.clock.runFor(11_000);
  await expect(page.locator('[data-idle-prompt]')).toHaveAttribute('data-idle-prompt', /^[2-4]$/);
  expect(await animationsOf(page.locator('[data-idle-prompt]'))).toEqual([]);
  expect(await animationsOf(page.locator('.idle-count'))).toEqual([]);
});

test('wired into the kiosk: a real route warns at 30 s and returns to /welcome at 45 s', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-11-06T04:00:00.000Z') });
  await page.goto('/buy', { waitUntil: 'load', timeout: 60_000 });
  await page.clock.runFor(28_000);
  await expect(page.locator('[data-idle-prompt]')).toHaveCount(0);
  await page.clock.runFor(4_000);
  await expect(page.locator('[data-idle-prompt]')).toHaveAttribute('data-idle-prompt', /^1[345]$/);
  await page.locator('[data-idle-stay]').click();
  await expect(page.locator('[data-idle-prompt]')).toHaveCount(0);
  await expect(page).toHaveURL(/\/buy$/);
  await page.clock.runFor(46_000);
  await expect(page).toHaveURL(/\/welcome$/, { timeout: 15_000 });
  await expect(page.locator('[data-idle-prompt]'), 'never on /welcome').toHaveCount(0);
});
