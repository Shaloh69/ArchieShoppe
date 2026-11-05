import { shot, test, withState, type PageState } from '../_redesign';

/**
 * pages/shop-home (Phase 5D): the home page's loading, empty, error and populated states at every shop viewport, each with
 * its reduced-motion twin, from frozen API responses (qa/fixtures/visual/redesign/shop/pages-home/).
 * Reference: design/references/pages/shop-home/
 */

const HOME = process.env.HOME_PATH ?? '/harness/pages/shop-home';
const REQUESTS = {
  '/api/items/summary': 'summary',
  '/api/lockers': 'lockers',
  '/api/config/platform-fee': 'fee',
  '/api/items?sortBy=newest&limit=8': 'fresh',
};

for (const state of ['populated', 'empty', 'error', 'loading'] as PageState[]) {
  test(`home ${state}`, { tag: '@pages/shop-home' }, async ({ page }) => {
    await withState(page, 'shop/pages/home', state, REQUESTS);
    await page.goto(HOME, { waitUntil: 'load', timeout: 60_000 });
    if (state === 'loading') await page.locator('.home-main').waitFor();
    else await page.locator(`[data-home-ready="${state === 'error' ? 'failed' : 'ready'}"]`).waitFor({ timeout: 30_000 });
    await shot(page, `shop-home-${state}`);
  });
}
