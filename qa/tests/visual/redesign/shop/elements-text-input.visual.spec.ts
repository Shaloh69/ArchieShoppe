import { elementStates, expect, settle, shot, test } from '../_redesign';

/**
 * shop/elements/text-input (Phase 5D): the harness draws the sizes beside a button, every state
 * (placeholder, filled, hint, optional, error, disabled, leading icon), the ₱ amount, password,
 * search and the counting text area, and each paper; the interaction states (hover,
 * focus-visible, active) are captured on the real fields, framed by the field's box (the edge and
 * ring are drawn there, not on the input), plus the Show and clear buttons and the password shown,
 * at every shop viewport, with the harness's reduced-motion twin (shot()).
 * Reference: design/references/shop/elements/text-input/
 */

const FIELDS = ['text', 'error', 'amount', 'password', 'search', 'area'];

const open = async (page: import('@playwright/test').Page) => {
  await page.goto('/harness/elements/text-input', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-harness-ready]').waitFor();
};

test('text-input harness', { tag: '@shop/elements/text-input' }, async ({ page }) => {
  await open(page);
  await shot(page, 'shop-elements-text-input');
});

for (const field of FIELDS) {
  test(`text-input ${field} states`, { tag: '@shop/elements/text-input' }, async ({ page }) => {
    await open(page);
    const control = page.locator(`[data-rest="${field}"]`);
    await elementStates(page, control, `shop-elements-text-input-${field}`, 6, control.locator('xpath=..'));
  });
}

test('text-input password toggle states and shown', { tag: '@shop/elements/text-input' }, async ({ page }) => {
  await open(page);
  const box = page.locator('[data-rest="password"]').locator('xpath=..');
  const toggle = box.locator('[data-toggle]');
  await elementStates(page, toggle, 'shop-elements-text-input-show', 6, box);
  // The active capture's press and release is a real click: the password is shown now.
  await expect(toggle).toHaveText('Hide');
  await page.mouse.move(0, 0);
  await toggle.blur();
  await settle(page);
  await expect(box).toHaveScreenshot('shop-elements-text-input-password-shown.png', { animations: 'disabled' });
});

test('text-input search clear states', { tag: '@shop/elements/text-input' }, async ({ page }) => {
  await open(page);
  const box = page.locator('[data-cell="search-filled"]').locator('xpath=..');
  await elementStates(page, box.locator('[data-clear]'), 'shop-elements-text-input-clear', 6, box);
});
