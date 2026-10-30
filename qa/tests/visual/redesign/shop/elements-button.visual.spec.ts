import { elementStates, shot, test } from '../_redesign';

/**
 * shop/elements/button (Phase 5D): the harness draws every variant at rest, disabled and loading,
 * the sizes, icons, full width, the link and each paper; the interaction states (hover,
 * focus-visible, active) are captured on the real buttons, one set per variant and one for the
 * link, at every shop viewport, plus the harness's reduced-motion twin (shot()).
 * Reference: design/references/shop/elements/button/
 */

const VARIANTS = ['primary', 'secondary', 'outline', 'ghost', 'danger'];

test('button harness', { tag: '@shop/elements/button' }, async ({ page }) => {
  await page.goto('/harness/elements/button', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-harness-ready]').waitFor();
  await shot(page, 'shop-elements-button');
});

for (const variant of VARIANTS) {
  test(`button ${variant} states`, { tag: '@shop/elements/button' }, async ({ page }) => {
    await page.goto('/harness/elements/button', { waitUntil: 'load', timeout: 60_000 });
    await page.locator('[data-harness-ready]').waitFor();
    await elementStates(page, page.locator(`[data-rest="${variant}"]`), `shop-elements-button-${variant}`);
  });
}

test('button link states', { tag: '@shop/elements/button' }, async ({ page }) => {
  await page.goto('/harness/elements/button', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-harness-ready]').waitFor();
  await elementStates(page, page.locator('[data-link]'), 'shop-elements-button-link');
});
