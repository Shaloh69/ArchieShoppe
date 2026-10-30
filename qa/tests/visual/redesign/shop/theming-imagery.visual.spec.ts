import { expect, shot, test } from '../_redesign';

/**
 * shop/theming/imagery (Phase 5D): the token layer and its three pieces have no data of their own;
 * their states (loading, loaded, no photo, broken; cover and contain; the registers) are drawn side
 * by side in the harness over our own fixture photos, so the visual set is the harness at every shop
 * viewport, plus its reduced-motion twin (shot()).
 * Reference: design/references/shop/theming/imagery/
 */

test('imagery harness', { tag: '@shop/theming/imagery' }, async ({ page }) => {
  await page.goto('/harness/theming/imagery', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-harness-ready]').waitFor();
  // Every photo settled: only the deliberate loading specimen is still loading, the broken cell has failed.
  await expect(page.locator('[data-photo-state="loading"]')).toHaveCount(1);
  await expect(page.locator('[data-cell="broken"] [data-photo-state]')).toHaveAttribute('data-photo-state', 'broken');
  // Decoded, not only loaded: a full-page capture can otherwise paint a large photo blank (measured at 390).
  await page.evaluate(() => Promise.all(Array.from(document.images).filter((i) => i.complete && i.naturalWidth).map((i) => i.decode().catch(() => {}))));
  await shot(page, 'shop-theming-imagery');
});
