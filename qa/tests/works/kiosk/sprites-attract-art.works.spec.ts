import { expect, test } from '../_works';

/**
 * sprites/attract-art works check (kiosk): the welcome scene is an img named for what it shows, a vector SVG, in the spot inks
 * (tokens resolve inside it), with six doors named S-01 to S-06 like the real locker bank.
 */

test('a labelled vector scene of the real locker bank', async ({ page }) => {
  await page.goto('/harness/sprites/attract-art', { waitUntil: 'load', timeout: 60_000 });
  const art = page.locator('svg[data-attract-art]');
  await expect(art).toHaveAttribute('role', 'img');
  await expect(art).toHaveAccessibleName(/UniThrift locker/);
  expect((await art.evaluate((el) => getComputedStyle(el).getPropertyValue('--spot-line'))).trim()).not.toBe('');
  await expect(art.locator('[data-door]')).toHaveText(['S-01', 'S-02', 'S-03', 'S-04', 'S-05', 'S-06']);
});
