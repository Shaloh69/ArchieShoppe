import { expect, test } from '../_works';

/**
 * sprites/instruction-art works check (kiosk): every picture is an img with the action as its name (what a screen reader and
 * the overlay's caption say), drawn as vector (an SVG, sharp at any size), and uses the template's spot inks, never the black
 * fallback of an unresolved token (the first capture rendered solid black until the spot scope was applied).
 */

test('four labelled vector pictures in the template inks', async ({ page }) => {
  await page.goto('/harness/sprites/instruction-art', { waitUntil: 'load', timeout: 60_000 });
  for (const [name, label] of [
    ['open', 'Press Open locker: the door unlocks'],
    ['place', 'Put your item in the locker'],
    ['take', 'Take your item out of the locker'],
    ['close', 'Close the door until it clicks'],
  ]) {
    const art = page.locator(`[data-cell="${name}"] svg[data-instruction="${name}"]`);
    await expect(art).toHaveAttribute('role', 'img');
    await expect(art).toHaveAccessibleName(label);
    const ink = await art.evaluate((el) => getComputedStyle(el).getPropertyValue('--spot-line').trim());
    expect(ink, 'spot tokens resolve inside the picture').not.toBe('');
  }
  await expect(page.locator('[data-cell="md"] svg[data-instruction]')).toHaveCount(4);
});
