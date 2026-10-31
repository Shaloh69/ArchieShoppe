import { elementStates, shot, test } from '../_redesign';

/**
 * shop/elements/avatar (Phase 5D): the harness draws every size with a photo, two initials, one
 * initial, the figure and yourself; each state (none, loading, loaded, loaded on white, broken,
 * nameless, busy, labelled); groups of 2, 3, 5 and a paged 12 on each paper; person lines with a
 * long name; and the avatar inside a control (the account button, "Change photo", and "Change
 * photo" disabled while an upload runs), at every shop viewport, with the reduced-motion twin. An
 * avatar is never a control, so hover, focus-visible and active are the carrying button's.
 * Reference: design/references/shop/elements/avatar/
 */

const CONTROLS: [string, string][] = [
  ['account', '[data-rest="account"]'],
  ['change', '[data-rest="change"]'],
];

const open = async (page: import('@playwright/test').Page) => {
  await page.goto('/harness/elements/avatar', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-harness-ready]').waitFor();
  // Every fixture photo has arrived (and the broken one has failed) before anything is captured.
  await page.waitForFunction(() => !document.querySelector('.avatar[data-state="loading"]:not([data-state-of="loading"])'));
};

test('avatar harness', { tag: '@shop/elements/avatar' }, async ({ page }) => {
  await open(page);
  await shot(page, 'shop-elements-avatar');
});

for (const [name, selector] of CONTROLS) {
  test(`avatar ${name} states`, { tag: '@shop/elements/avatar' }, async ({ page }) => {
    await open(page);
    // The change control's pressed state is a real click: it opens the file chooser, ignored here.
    page.on('filechooser', () => {});
    await elementStates(page, page.locator(selector), `shop-elements-avatar-${name}`, 8);
  });
}
