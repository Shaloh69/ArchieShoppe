import type { Page } from '@playwright/test';
import { elementStates, expect, shot, test } from '../_redesign';

/**
 * shop/components/modal (Phase 5D): the harness draws every state of a confirm (a purchase, paying,
 * refused, a danger action) and of a form (filled, fields refused, no connection, saving, long
 * enough to scroll) in place, at every shop viewport with the reduced-motion twin. Then the real
 * thing in the top layer: the confirm and the form opened over the page (a centred card; the form
 * a bottom sheet on a phone, a dialog from 768), and the form's close button's states.
 * Reference: design/references/shop/components/modal/
 */

const open = async (page: Page) => {
  await page.goto('/harness/components/modal', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-harness-ready]').waitFor();
  await page.evaluate(() => document.fonts.ready);
};

test('modal harness', { tag: '@shop/components/modal' }, async ({ page }) => {
  await open(page);
  await shot(page, 'shop-components-modal');
});

for (const kind of ['confirm', 'form'] as const) {
  test(`modal ${kind} in the top layer`, { tag: '@shop/components/modal' }, async ({ page }) => {
    await open(page);
    await page.locator(`[data-demo-open="${kind}"]`).click();
    await expect(page.locator(`dialog[data-demo="${kind}"] [data-modal-panel]`)).toBeVisible();
    await shot(page, `shop-components-modal-open-${kind}`, { fullPage: false });
  });
}

test('modal close button states', { tag: '@shop/components/modal' }, async ({ page }) => {
  await open(page);
  await elementStates(page, page.locator('[data-frame="profile"] [data-modal-close]'), 'shop-components-modal-close', 8);
});
