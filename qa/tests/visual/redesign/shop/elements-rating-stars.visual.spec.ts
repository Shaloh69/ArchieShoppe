import type { Page } from '@playwright/test';
import { elementStates, shot, test } from '../_redesign';

/**
 * shop/elements/rating-stars (Phase 5D): the harness draws a seller's rating at the local DB's real
 * averages and at none, compact, every size and half step, one review's value 1 to 5, the input
 * empty, chosen, pointed at, refused and disabled, and loading, at every shop viewport with the
 * reduced-motion twin. Then one star of the empty input: rest, hover, (Tab reaches the first star of an empty group)
 * focus-visible (its own ring) and active (pressed), and the same on a chosen input.
 * Reference: design/references/shop/elements/rating-stars/
 */

const open = async (page: Page) => {
  await page.goto('/harness/elements/rating-stars', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-harness-ready]').waitFor();
  await page.evaluate(() => document.fonts.ready);
};

test('rating stars harness', { tag: '@shop/elements/rating-stars' }, async ({ page }) => {
  await open(page);
  await shot(page, 'shop-elements-rating-stars');
});

test('rating input star states, empty', { tag: '@shop/elements/rating-stars' }, async ({ page }) => {
  await open(page);
  const cell = page.locator('[data-cell="input-empty"]');
  await elementStates(page, cell.locator('[data-star="1"] input'), 'shop-elements-rating-stars-empty-star', 8, cell.locator('.rating-options'));
});

test('rating input star states, chosen', { tag: '@shop/elements/rating-stars' }, async ({ page }) => {
  await open(page);
  const cell = page.locator('[data-cell="input-chosen"]');
  await elementStates(page, cell.locator('[data-star="4"] input'), 'shop-elements-rating-stars-chosen-star', 8, cell.locator('.rating-options'));
});
