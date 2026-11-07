import { expect, test } from '../_works';
import { animationsOf, motionOn } from './_motion';

/**
 * motion/screen-transitions works check (kiosk), on the real ScreenTransition with real app-router links (?live=routes):
 * a step forward arrives from the right (st-forward, 400 ms), Back to the step's parent and the browser's own back arrive from
 * the left (st-back), a return to /welcome is a reset (st-reset, 420 ms); every move focuses the new screen's heading; under
 * reduced motion nothing animates and the screen still changes. design/references/motion/screen-transitions/NOTES.md
 */

const live = (path: string) => `/harness/motion/screen-transitions?live=routes&path=${encodeURIComponent(path)}`;

test('forward, back, browser back and reset each get their own motion, and focus lands on the heading', async ({ page }) => {
  await motionOn(page);
  await page.goto(live('/welcome'), { waitUntil: 'load', timeout: 60_000 });
  const screen = page.locator('[data-screen-path] [data-screen-path]') // the harness's own ScreenTransition, nested inside the app-wide one (04ab3b0);
  await expect(screen).toHaveAttribute('data-screen-motion', 'none');

  await page.locator('[data-route-link="/buy"]').click();
  await expect(screen).toHaveAttribute('data-screen-path', '/buy');
  await expect(screen).toHaveAttribute('data-screen-motion', 'forward');
  expect(await animationsOf(screen)).toEqual(['st-forward:400']);
  expect(await page.evaluate(() => document.activeElement?.textContent)).toBe('/buy');

  await page.locator('[data-route-link="/buy/login"]').click();
  await expect(screen).toHaveAttribute('data-screen-path', '/buy/login');
  await expect(screen).toHaveAttribute('data-screen-motion', 'forward');

  // /buy is /buy/login's parent: Back.
  await page.locator('[data-route-link="/buy"]').click();
  await expect(screen).toHaveAttribute('data-screen-path', '/buy');
  await expect(screen).toHaveAttribute('data-screen-motion', 'back');
  expect(await animationsOf(screen)).toEqual(['st-back:400']);

  // The browser's own back (a popstate) is Back too, whatever the levels say.
  await page.locator('[data-route-link="/buy/browse"]').click();
  await expect(screen).toHaveAttribute('data-screen-path', '/buy/browse');
  await page.locator('[data-route-link="/buy/item/abc"]').click();
  await expect(screen).toHaveAttribute('data-screen-path', '/buy/item/abc');
  await expect(screen).toHaveAttribute('data-screen-motion', 'forward');
  await page.goBack();
  await expect(screen).toHaveAttribute('data-screen-path', '/buy/browse');
  await expect(screen).toHaveAttribute('data-screen-motion', 'back');

  await page.locator('[data-route-link="/welcome"]').click();
  await expect(screen).toHaveAttribute('data-screen-path', '/welcome');
  await expect(screen).toHaveAttribute('data-screen-motion', 'reset');
  expect(await animationsOf(screen)).toEqual(['st-reset:420']);
  // The animation ends on the rest frame: full opacity, no offset.
  await page.waitForTimeout(600);
  expect(await screen.evaluate((n) => [getComputedStyle(n).opacity, getComputedStyle(n).transform.replace('matrix(1, 0, 0, 1, 0, 0)', 'none')])).toEqual(['1', 'none']);
});

test('reduced motion: the screen changes without moving', async ({ page }) => {
  await motionOn(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(live('/welcome'), { waitUntil: 'load', timeout: 60_000 });
  const screen = page.locator('[data-screen-path] [data-screen-path]') // the harness's own ScreenTransition, nested inside the app-wide one (04ab3b0);
  await page.locator('[data-route-link="/buy"]').click();
  await expect(screen).toHaveAttribute('data-screen-path', '/buy');
  await expect(screen).toHaveAttribute('data-screen-motion', 'none');
  expect(await animationsOf(screen)).toEqual([]);
});
