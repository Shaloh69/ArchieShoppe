import { elementStates, shot, test } from '../_redesign';

/**
 * shop/elements/checkbox-radio-switch (Phase 5D): the harness draws checkboxes (empty, checked,
 * mixed, hint, disabled, a group in error), radios as a list and as cards (the five real plans,
 * the two roles in error), switches and each paper; the interaction states (hover, focus-visible,
 * active) are captured on real controls, framed by their row or card (the whole row is the
 * target, and a card carries its own ring), at every shop viewport, with the reduced-motion twin.
 * Keyboard focus enters a radio group on its checked radio, so radios are captured there.
 * Reference: design/references/shop/elements/checkbox-radio-switch/
 */

const CONTROLS: [string, string][] = [
  ['box', '[data-rest="box"]'],
  ['box-error', '[data-rest="box-group-error"] input >> nth=0'],
  ['radio', '[data-rest="radio"] input:checked'],
  ['card', '[data-rest="cards"] input:checked'],
  ['switch', '[data-rest="switch"]'],
];

const open = async (page: import('@playwright/test').Page) => {
  await page.goto('/harness/elements/checkbox-radio-switch', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-harness-ready]').waitFor();
};

test('checkbox-radio-switch harness', { tag: '@shop/elements/checkbox-radio-switch' }, async ({ page }) => {
  await open(page);
  await shot(page, 'shop-elements-checkbox-radio-switch');
});

for (const [name, selector] of CONTROLS) {
  test(`checkbox-radio-switch ${name} states`, { tag: '@shop/elements/checkbox-radio-switch' }, async ({ page }) => {
    await open(page);
    const control = page.locator(selector);
    // The row (or card) is the label around the control: its frame.
    await elementStates(page, control, `shop-elements-checkbox-radio-switch-${name}`, 6, control.locator('xpath=ancestor::label[1]'));
  });
}
