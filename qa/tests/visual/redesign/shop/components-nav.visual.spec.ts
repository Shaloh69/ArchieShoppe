import type { Page } from '@playwright/test';
import { elementStates, shot, test } from '../_redesign';

/**
 * shop/components/nav (Phase 5D): the harness draws the top bar and the phone's bottom bar for
 * every session (loading, signed out, buyer, seller, admin), each destination current, balances
 * of ₱0.00 to five digits, saved counts 0, 3, 120 and unreadable, a long name, at every shop
 * viewport with the reduced-motion twin. Then the interaction states (rest, hover, focus-visible,
 * active) of a top-bar link, the balance, the heart and the account from 768, and of a bottom tab
 * below it (each is only on screen at its own widths).
 * Reference: design/references/shop/components/nav/
 */

const open = async (page: Page) => {
  await page.goto('/harness/components/nav', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-harness-ready]').waitFor();
  await page.evaluate(() => document.fonts.ready);
};

const wide = (page: Page) => (page.viewportSize()?.width ?? 0) >= 768;
const frame = (page: Page) => page.locator('[data-frame="seller-listings"]');

test('nav harness', { tag: '@shop/components/nav' }, async ({ page }) => {
  await open(page);
  await shot(page, 'shop-components-nav');
});

test('nav top link states', { tag: '@shop/components/nav' }, async ({ page }) => {
  test.skip(!wide(page), 'the top-bar links show from 768');
  await open(page);
  await elementStates(page, frame(page).locator('header [data-nav="browse"]'), 'shop-components-nav-link', 8);
});

test('nav balance states', { tag: '@shop/components/nav' }, async ({ page }) => {
  await open(page);
  await elementStates(page, frame(page).locator('header [data-nav="wallet"]'), 'shop-components-nav-balance', 8);
});

test('nav saved states', { tag: '@shop/components/nav' }, async ({ page }) => {
  await open(page);
  await elementStates(page, frame(page).locator('header [data-nav="saved"]'), 'shop-components-nav-saved', 10);
});

test('nav account states', { tag: '@shop/components/nav' }, async ({ page }) => {
  test.skip(!wide(page), 'the account link shows from 768');
  await open(page);
  await elementStates(page, frame(page).locator('header [data-nav="profile"]'), 'shop-components-nav-account', 8);
});

test('nav bottom tab states', { tag: '@shop/components/nav' }, async ({ page }) => {
  test.skip(wide(page), 'the bottom bar shows below 768');
  await open(page);
  await elementStates(page, frame(page).locator('[data-nav="orders"].site-tab'), 'shop-components-nav-tab', 6);
});
