import type { Locator, Page } from '@playwright/test';
import { expect, settle, shot, tabTo, test } from '../_redesign';

/**
 * shop/components/tabs-segmented (Phase 5D): the harness draws two tabs filling the width with
 * counts and their panel, three with glyphs and one disabled, a row that overflows, the panel
 * loading, empty and failed, and segmented controls of two and three with one disabled, at every
 * shop viewport with the reduced-motion twin; then the states of a chosen tab, a tab at rest, a
 * chosen segment and a segment at rest.
 * Reference: design/references/shop/components/tabs-segmented/
 */

const open = async (page: Page) => {
  await page.goto('/harness/components/tabs-segmented', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-harness-ready]').waitFor();
  await page.evaluate(() => document.fonts.ready);
};

/**
 * default, hover, focus-visible, active of one visible box. Only the chosen tab and the checked
 * radio are in the Tab order (roving tabindex, a radio group), so `focus` is given for those only;
 * hover and press go to the box's centre, as the segment's input is hidden under its label.
 */
async function states(page: Page, box: Locator, name: string, focus?: Locator) {
  await settle(page);
  await box.scrollIntoViewIfNeeded();
  const b = (await box.boundingBox())!;
  const m = 8;
  const clip = { x: Math.max(0, b.x - m), y: Math.max(0, b.y - m), width: b.width + 2 * m, height: b.height + 2 * m };
  const scroll = await page.evaluate(() => [window.scrollX, window.scrollY]);
  const capture = async (state: string) => {
    await page.evaluate(([x, y]) => window.scrollTo(x, y), scroll);
    await expect(page).toHaveScreenshot(`${name}-${state}.png`, { clip, animations: 'disabled' });
  };
  await capture('default');
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await capture('hover');
  await page.mouse.move(0, 0);
  if (focus) {
    await tabTo(page, focus);
    await capture('focus-visible');
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  }
  await page.evaluate(([x, y]) => window.scrollTo(x, y), scroll);
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.down();
  await capture('active');
  await page.mouse.up();
}

test('tabs and segmented harness', { tag: '@shop/components/tabs-segmented' }, async ({ page }) => {
  await open(page);
  await shot(page, 'shop-components-tabs-segmented');
});

test('tab chosen states', { tag: '@shop/components/tabs-segmented' }, async ({ page }) => {
  await open(page);
  const t = page.locator('[data-frame="three"] [data-tab="top-up"]');
  await states(page, t, 'shop-components-tabs-segmented-tab-chosen', t);
});

test('tab rest states', { tag: '@shop/components/tabs-segmented' }, async ({ page }) => {
  await open(page);
  await states(page, page.locator('[data-frame="three"] [data-tab="cash-out"]'), 'shop-components-tabs-segmented-tab-rest');
});

test('segment chosen states', { tag: '@shop/components/tabs-segmented' }, async ({ page }) => {
  await open(page);
  const s = page.locator('[data-frame="seg-two"] [data-segment="grid"]');
  await states(page, s, 'shop-components-tabs-segmented-segment-chosen', s.locator('input'));
});

test('segment rest states', { tag: '@shop/components/tabs-segmented' }, async ({ page }) => {
  await open(page);
  await states(page, page.locator('[data-frame="seg-two"] [data-segment="list"]'), 'shop-components-tabs-segmented-segment-rest');
});
