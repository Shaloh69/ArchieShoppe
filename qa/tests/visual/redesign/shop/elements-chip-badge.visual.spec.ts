import { elementStates, shot, test } from '../_redesign';

/**
 * shop/elements/chip-badge (Phase 5D): the harness draws chips (rest, pressed, with a count, with
 * an icon, disabled at 0), a wrapping category row, a multi-select row, a sideways row cut by its
 * edge, applied filters with a ×, count badges in each tone up to 99+, a count after a label and
 * on an icon's corner, and each paper; the interaction states (hover, focus-visible, active) are
 * captured on a chip at rest, a pressed chip with a count and an applied filter, at every shop
 * viewport, with the reduced-motion twin.
 * Reference: design/references/shop/elements/chip-badge/
 */

const CONTROLS: [string, string][] = [
  ['chip', '[data-rest="chip"]'],
  ['chip-pressed', '[data-rest="chip-pressed"]'],
  ['remove', '[data-rest="remove"]'],
];

const open = async (page: import('@playwright/test').Page) => {
  await page.goto('/harness/elements/chip-badge', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-harness-ready]').waitFor();
};

test('chip-badge harness', { tag: '@shop/elements/chip-badge' }, async ({ page }) => {
  await open(page);
  await shot(page, 'shop-elements-chip-badge');
});

for (const [name, selector] of CONTROLS) {
  test(`chip-badge ${name} states`, { tag: '@shop/elements/chip-badge' }, async ({ page }) => {
    await open(page);
    await elementStates(page, page.locator(selector), `shop-elements-chip-badge-${name}`);
  });
}
