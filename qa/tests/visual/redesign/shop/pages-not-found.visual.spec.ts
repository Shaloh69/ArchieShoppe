import { shotTop as shot, test } from '../_redesign';

/**
 * pages/shop-not-found (Phase 5D): the 404 and its search filled in, at every shop viewport with the reduced-motion twin.
 * Reference: design/references/pages/shop-home/
 */

const BASE = process.env.NOTFOUND_PATH ?? '/harness/pages/shop-error?view=not-found';

test('not found', { tag: '@pages/shop-not-found' }, async ({ page }) => {
  await page.goto(BASE, { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-oops="not-found"]').waitFor({ timeout: 30_000 });
  await shot(page, 'shop-not-found');
});

test('not found with a search typed', { tag: '@pages/shop-not-found' }, async ({ page }) => {
  await page.goto(BASE, { waitUntil: 'load', timeout: 60_000 });
  await page.getByLabel('Search the shop').fill('desk lamp');
  await shot(page, 'shop-not-found-search');
});
