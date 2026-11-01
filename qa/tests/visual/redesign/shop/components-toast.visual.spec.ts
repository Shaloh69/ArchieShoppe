import type { Page } from '@playwright/test';
import { elementStates, expect, shot, test } from '../_redesign';

/**
 * shop/components/toast (Phase 5D): the harness draws every tone, every shape (title only, a detail,
 * an action beside the title or under the detail, a long title), the action running and failed,
 * at every shop viewport with the reduced-motion twin. Then the real region: a stack of three over
 * the page (above the tab bar on a phone, bottom right from 768), and the states of the close and
 * of the action.
 * Reference: design/references/shop/components/toast/
 */

const open = async (page: Page) => {
  await page.goto('/harness/components/toast', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-harness-ready]').waitFor();
  await page.evaluate(() => document.fonts.ready);
};

test('toast harness', { tag: '@shop/components/toast' }, async ({ page }) => {
  await open(page);
  await shot(page, 'shop-components-toast');
});

test('toast stack in the region', { tag: '@shop/components/toast' }, async ({ page }) => {
  await open(page);
  await page.locator('[data-demo-open="stack"]').click();
  await expect(page.locator('[data-toaster] .toast')).toHaveCount(3);
  await shot(page, 'shop-components-toast-stack', { fullPage: false });
});

test('toast close button states', { tag: '@shop/components/toast' }, async ({ page }) => {
  await open(page);
  await elementStates(page, page.locator('[data-frame="success"] [data-toast-close]'), 'shop-components-toast-close', 8);
});

test('toast action button states', { tag: '@shop/components/toast' }, async ({ page }) => {
  await open(page);
  await elementStates(page, page.locator('[data-frame="undo"] [data-toast-action]'), 'shop-components-toast-action', 8);
});
