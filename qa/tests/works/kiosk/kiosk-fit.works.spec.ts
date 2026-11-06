import { test, expect } from '../_works';

/**
 * The kiosk fits the screen it is on (owner 2026-11-07: "the UI is too large in the kiosk, the panel measured 768x1024 portrait").
 * client/kiosk/components/kiosk-fit/: below 1080x1920 the whole page is zoomed to min((w-56)/1080, 1.19 x (h-56)/1920) so a 28 px safe margin fits too, never under 0.4 and never
 * above 1; at 1080x1920 nothing is set (every visual baseline is taken there).
 */
const cases: [number, number, string][] = [
  [1080, 1920, '1'],
  [1920, 1080, '0.635'],
  [768, 1366, '0.659'],
  [1366, 768, '0.441'],
  [1024, 768, '0.441'],
  [768, 1024, '0.600'],
];

for (const [w, h, fit] of cases) {
  test(`${w}x${h} fits at ${fit}`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await page.goto('/welcome', { waitUntil: 'load', timeout: 60_000 });
    await page.locator('html[data-kiosk-fit]').waitFor({ timeout: 30_000 });
    await expect(page.locator('html')).toHaveAttribute('data-kiosk-fit', fit);
    // Never wider than the screen: no sideways scroll at any size.
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    if (fit === '1') expect(await page.evaluate(() => document.documentElement.style.zoom)).toBe('');
  });
}

test('rotating the screen re-fits', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto('/welcome', { waitUntil: 'load', timeout: 60_000 });
  await expect(page.locator('html')).toHaveAttribute('data-kiosk-fit', '0.635');
  await page.setViewportSize({ width: 1080, height: 1920 });
  await expect(page.locator('html')).toHaveAttribute('data-kiosk-fit', '1');
});

test('?scale= fixes the scale, is remembered on the next page, and ?scale=auto goes back to fitting', async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.goto('/welcome?scale=0.62', { waitUntil: 'load', timeout: 60_000 });
  await expect(page.locator('html')).toHaveAttribute('data-kiosk-fit', '0.620');
  await expect(page.locator('html')).toHaveAttribute('data-kiosk-scale', 'fixed');
  await page.goto('/buy', { waitUntil: 'load', timeout: 60_000 });
  await expect(page.locator('html')).toHaveAttribute('data-kiosk-fit', '0.620');
  await page.goto('/welcome?scale=auto', { waitUntil: 'load', timeout: 60_000 });
  await expect(page.locator('html')).toHaveAttribute('data-kiosk-fit', '0.600');
  await expect(page.locator('html')).toHaveAttribute('data-kiosk-scale', 'auto');
});
