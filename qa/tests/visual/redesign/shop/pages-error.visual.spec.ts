import { shotTop as shot, test } from '../_redesign';

/**
 * pages/shop-error (Phase 5D): the runtime error, with Details open, and the stale-bundle view, at every shop viewport with the
 * reduced-motion twin. Reference: design/references/pages/shop-home/
 */

const BASE = process.env.ERROR_PATH ?? '/harness/pages/shop-error';

test('error runtime', { tag: '@pages/shop-error' }, async ({ page }) => {
  await page.goto(`${BASE}?view=error`, { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-oops="error"]').waitFor({ timeout: 30_000 });
  await shot(page, 'shop-error-runtime');
});

test('error runtime details open', { tag: '@pages/shop-error' }, async ({ page }) => {
  await page.goto(`${BASE}?view=error`, { waitUntil: 'load', timeout: 60_000 });
  await page.locator('.oops-details summary').click();
  await shot(page, 'shop-error-details');
});

test('error stale bundle', { tag: '@pages/shop-error' }, async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem('chunk_reload', '1'));
  await page.goto(`${BASE}?view=update`, { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-oops="update"]').waitFor({ timeout: 30_000 });
  await shot(page, 'shop-error-update');
});
