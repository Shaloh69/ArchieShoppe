import type { Page } from '@playwright/test';
import { elementStates, shot, test } from '../_redesign';

/**
 * shop/components/stepper (Phase 5D): the harness draws the sell flow's four steps at the start, in
 * the middle, with a refused step, on the last step and finished, two steps (the refund flow) and
 * labels too long for the width, at every shop viewport with the reduced-motion twin; then the
 * states of a done step, the one button in a stepper: at rest, hover, focus-visible, active.
 * Reference: design/references/shop/components/stepper/
 */

const open = async (page: Page) => {
  await page.goto('/harness/components/stepper', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-harness-ready]').waitFor();
  await page.evaluate(() => document.fonts.ready);
};

test('stepper harness', { tag: '@shop/components/stepper' }, async ({ page }) => {
  await open(page);
  await shot(page, 'shop-components-stepper');
});

test('stepper done step states', { tag: '@shop/components/stepper' }, async ({ page }) => {
  await open(page);
  const frame = page.locator('[data-frame="middle"]');
  await elementStates(page, frame.locator('[data-step-button="item"]'), 'shop-components-stepper-done', 8, frame.locator('[data-stepper]'));
});
