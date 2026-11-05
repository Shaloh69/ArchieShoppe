import { elementStates, shot, test } from '../_redesign';

/**
 * motion/press-feedback (Phase 5D): the board of gated controls at rest at every shop viewport with the reduced-motion
 * twin, and default / hover / focus-visible / active of the chip, the icon button and the switch as one system.
 * Reference: design/references/motion/press-feedback/ (built from the gated items it reuses)
 */

const open = async (page: import('@playwright/test').Page) => {
  await page.goto('/harness/motion/press-feedback', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-press="segmented"] label.segment').first().waitFor();
};

test('press feedback board', { tag: '@motion/press-feedback' }, async ({ page }) => {
  await open(page);
  await shot(page, 'shop-motion-press-feedback');
});

for (const [id, sel] of [['chip', 'button'], ['icon-button', 'button'], ['switch', 'label']] as const) {
  test(`press feedback ${id} states`, { tag: '@motion/press-feedback' }, async ({ page }) => {
    await open(page);
    const cell = page.locator(`[data-press="${id}"]`);
    const el = id === 'switch' ? cell.locator('input') : cell.locator(sel).first();
    await elementStates(page, el, `shop-motion-press-feedback-${id}`, 6, id === 'switch' ? cell.locator('label').first() : el);
  });
}