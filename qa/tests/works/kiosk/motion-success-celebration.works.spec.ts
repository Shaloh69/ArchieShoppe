import { expect, test } from '../_works';
import { animationsOf, motionOn } from './_motion';

/**
 * motion/success-celebration works check (kiosk), on the real SuccessCelebration (?live=1): mounting it plays ref-01's order
 * (ring 320 ms, fill 200 ms from 280, rays 480 ms from 420, check 340 ms from 480, words 400 ms from 600) and ends on the rest
 * frame (ring and check fully drawn, rays gone, words in place); Goodbye swaps the words with their own rise; it is announced
 * (role=status); reduced motion shows the rest frame at once. design/references/motion/success-celebration/NOTES.md
 */

test('plays in order and ends on the rest frame; Goodbye follows', async ({ page }) => {
  await motionOn(page);
  await page.goto('/harness/motion/success-celebration?live=1', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-live-play]').click();
  const sc = page.locator('[data-success]');
  await expect(sc).toHaveAttribute('data-success', 'done');
  await expect(sc).toHaveAttribute('role', 'status');
  expect(await animationsOf(sc.locator('.sc-ring'))).toEqual(['sc-ring:320']);
  expect(await animationsOf(sc.locator('.sc-fill'))).toEqual(['sc-fill:200+280']);
  expect(await animationsOf(sc.locator('.sc-rays'))).toEqual(['sc-rays:480+420']);
  expect(await animationsOf(sc.locator('.sc-check'))).toEqual(['sc-check:340+480']);
  expect(await animationsOf(sc.locator('.sc-words'))).toEqual(['sc-words:400+600']);
  await expect(sc.locator('.sc-title')).toHaveText('Enjoy your item');

  await page.waitForTimeout(1_200);
  const rest = await sc.evaluate((root) => {
    const cs = (sel: string) => getComputedStyle(root.querySelector(sel)!);
    return { ring: cs('.sc-ring').strokeDashoffset, check: cs('.sc-check').strokeDashoffset, rays: cs('.sc-rays').opacity, words: cs('.sc-words').opacity };
  });
  expect(rest).toEqual({ ring: '0px', check: '0px', rays: '0', words: '1' });

  await page.locator('[data-live-play]').click();
  await expect(sc).toHaveAttribute('data-success', 'goodbye');
  await expect(sc.locator('.sc-title')).toHaveText('Goodbye');
  expect(await animationsOf(sc.locator('.sc-words'))).toEqual(['sc-words:400']);
});

test('reduced motion: the rest frame at once', async ({ page }) => {
  await motionOn(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/harness/motion/success-celebration?live=1', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-live-play]').click();
  const sc = page.locator('[data-success]');
  expect(await animationsOf(sc.locator('.sc-ring'))).toEqual([]);
  expect(await animationsOf(sc.locator('.sc-words'))).toEqual([]);
  expect(await sc.locator('.sc-check').evaluate((n) => getComputedStyle(n).strokeDashoffset)).toBe('0px');
});
