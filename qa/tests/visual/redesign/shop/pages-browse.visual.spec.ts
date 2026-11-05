import { shot, test, withState, type PageState } from '../_redesign';

/**
 * pages/shop-browse (Phase 5D): populated / empty / error / loading plus the filtered-empty state at every shop viewport with
 * the reduced-motion twin, from frozen API responses. Reference: design/references/pages/shop-home/
 */

const BROWSE = process.env.BROWSE_PATH ?? '/harness/pages/shop-browse';
const BASE = { '/api/items/summary': 'summary', '/api/lockers': 'lockers' };

for (const state of ['populated', 'empty', 'error', 'loading'] as PageState[]) {
  test(`browse ${state}`, { tag: '@pages/shop-browse' }, async ({ page }) => {
    await withState(page, 'shop/pages/browse', state, { ...BASE, '/api/items?limit=12&page=1': 'browse' });
    await page.goto(BROWSE, { waitUntil: 'load', timeout: 60_000 });
    await page.locator(`[data-browse-ready="${state === 'error' ? 'failed' : state === 'loading' ? 'loading' : 'ready'}"]`).waitFor({ timeout: 30_000 });
    await shot(page, `shop-browse-${state}`);
  });
}

test('browse filtered empty', { tag: '@pages/shop-browse' }, async ({ page }) => {
  await withState(page, 'shop/pages/browse', 'populated', BASE);
  await withState(page, 'shop/pages/browse', 'empty', { '/api/items?limit=12&page=1&search=lamp+sale': 'browse' });
  await page.goto(`${BROWSE}?search=lamp+sale`, { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-browse-empty="filtered"]').waitFor({ timeout: 30_000 });
  await shot(page, 'shop-browse-filtered-empty');
});
