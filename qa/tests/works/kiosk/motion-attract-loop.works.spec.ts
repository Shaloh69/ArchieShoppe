import { expect, test } from '../_works';
import { animationsOf, motionOn } from './_motion';

/**
 * motion/attract-loop works check (kiosk), on the real AttractLoop with its three real slides (?view=live): each new slide
 * draws its picture in (attract-art-in, 520 ms) then its words (attract-words-in, 420 ms after 160 ms); the start pill
 * breathes; the next slide comes on its interval and the loop wraps; a touch lifts the slide away (attract-wake, 300 ms) and
 * wakes exactly once, even on a double tap; the loop stops cycling once woken; reduced motion still changes the slides without
 * moving; QA mode holds slide 0. design/references/motion/attract-loop/NOTES.md
 */

test('slides cycle with their entrance, and a touch wakes once', async ({ page }) => {
  await motionOn(page);
  await page.goto('/harness/motion/attract-loop?view=live&ms=1500', { waitUntil: 'load', timeout: 60_000 });
  const loop = page.locator('[data-attract]');
  await expect(loop).toHaveAttribute('data-attract-slide', 'pickup');
  await expect(loop).toHaveAttribute('data-attract', 'idle');
  expect(await animationsOf(page.locator('[data-attract-start]'))).toEqual(['attract-breathe:2400']);

  await expect(loop).toHaveAttribute('data-attract-slide', 'sell', { timeout: 3_000 });
  expect(await animationsOf(page.locator('.attract-art'))).toEqual(['attract-art-in:520']);
  expect(await animationsOf(page.locator('.attract-words'))).toEqual(['attract-words-in:420+160']);
  await expect(page.locator('.attract-title')).toHaveText('Sell what you no longer use');
  await expect(loop).toHaveAttribute('data-attract-slide', 'return', { timeout: 3_000 });
  await expect(loop).toHaveAttribute('data-attract-slide', 'pickup', { timeout: 3_000 });

  await page.locator('.attract-title').dblclick();
  await expect(loop).toHaveAttribute('data-attract', 'waking');
  expect(await animationsOf(page.locator('.attract-slide'))).toEqual(['attract-wake:300']);
  await expect(page.locator('[data-live-wakes]')).toHaveAttribute('data-live-wakes', '1');
  const slide = await loop.getAttribute('data-attract-slide');
  await page.waitForTimeout(2_000);
  await expect(page.locator('[data-live-wakes]'), 'one wake, not two').toHaveAttribute('data-live-wakes', '1');
  await expect(loop, 'no cycling once woken').toHaveAttribute('data-attract-slide', slide!);
});

test('the start button wakes it by keyboard too', async ({ page }) => {
  await motionOn(page);
  await page.goto('/harness/motion/attract-loop?view=live&ms=60000', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-attract-start]').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('[data-live-wakes]')).toHaveAttribute('data-live-wakes', '1');
});

test('reduced motion: slides still change, nothing moves', async ({ page }) => {
  await motionOn(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/harness/motion/attract-loop?view=live&ms=1200', { waitUntil: 'load', timeout: 60_000 });
  const loop = page.locator('[data-attract]');
  await expect(loop).toHaveAttribute('data-attract-slide', 'sell', { timeout: 3_000 });
  expect(await animationsOf(page.locator('.attract-art'))).toEqual([]);
  expect(await animationsOf(page.locator('[data-attract-start]'))).toEqual([]);
});

test('QA mode holds the first slide', async ({ page }) => {
  await page.goto('/harness/motion/attract-loop?view=live&ms=800', { waitUntil: 'load', timeout: 60_000 });
  await page.waitForTimeout(2_500);
  await expect(page.locator('[data-attract]')).toHaveAttribute('data-attract-slide', 'pickup');
});
