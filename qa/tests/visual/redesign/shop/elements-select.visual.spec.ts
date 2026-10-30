import { elementStates, expect, settle, shot, test } from '../_redesign';

/**
 * shop/elements/select (Phase 5D): the harness draws the sizes beside a text field and a button,
 * every state (placeholder, chosen, hint, optional, error, disabled, leading icon), the shop's real
 * lists and each paper; the interaction states (hover, focus-visible, active: a press opens the
 * list) are captured on the real selects, framed by the field's box, and the open list twice, by
 * keyboard (the chosen row checked, the keyboard's row tinted and ringed) and by mouse (a hovered
 * row), at every shop viewport, with the harness's reduced-motion twin (shot()).
 * Reference: design/references/shop/elements/select/
 */

const SELECTS = ['placeholder', 'chosen', 'error', 'icon'];

const open = async (page: import('@playwright/test').Page) => {
  await page.goto('/harness/elements/select', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-harness-ready]').waitFor();
};

test('select harness', { tag: '@shop/elements/select' }, async ({ page }) => {
  await open(page);
  await shot(page, 'shop-elements-select');
});

for (const name of SELECTS) {
  test(`select ${name} states`, { tag: '@shop/elements/select' }, async ({ page }) => {
    await open(page);
    const control = page.locator(`[data-rest="${name}"]`);
    await elementStates(page, control, `shop-elements-select-${name}`, 6, control.locator('xpath=..'));
  });
}

/** The field and the list under it: the list is in the top layer, outside the field's box. */
async function openClip(page: import('@playwright/test').Page) {
  const box = (await page.locator('[data-rest="open"]').locator('xpath=..').boundingBox())!;
  return { x: Math.max(0, box.x - 12), y: box.y - 12, width: box.width + 24, height: box.height + 12 + 240 };
}

test('select open by keyboard', { tag: '@shop/elements/select' }, async ({ page }) => {
  await open(page);
  await settle(page);
  const select = page.locator('[data-rest="open"]');
  await select.scrollIntoViewIfNeeded();
  const clip = await openClip(page);
  await select.focus();
  await page.keyboard.press('Enter');
  await expect(select).toHaveJSProperty('value', 'ACTIVE');
  await expect.poll(() => select.evaluate((n) => n.matches(':open'))).toBe(true);
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('option', { name: 'Waiting for drop-off' })).toBeFocused();
  await expect(page).toHaveScreenshot('shop-elements-select-open-keyboard.png', { clip, animations: 'disabled' });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page).toHaveScreenshot('shop-elements-select-open-keyboard-reduced-motion.png', { clip, animations: 'disabled' });
});

test('select open by mouse, a row hovered', { tag: '@shop/elements/select' }, async ({ page }) => {
  await open(page);
  await settle(page);
  const select = page.locator('[data-rest="open"]');
  await select.scrollIntoViewIfNeeded();
  const clip = await openClip(page);
  await select.click();
  await expect.poll(() => select.evaluate((n) => n.matches(':open'))).toBe(true);
  await page.getByRole('option', { name: 'Sold' }).hover();
  await expect(page).toHaveScreenshot('shop-elements-select-open-hover.png', { clip, animations: 'disabled' });
});
