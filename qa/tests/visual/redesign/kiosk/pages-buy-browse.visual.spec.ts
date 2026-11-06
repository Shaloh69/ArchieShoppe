import { shot, test, withState, type PageState } from '../_redesign';
import { frozenBuyer } from './_kiosk-visual';

/**
 * pages/kiosk-buy-browse (Phase 5D): the real /buy/browse at 1080x1920 in its loading, empty, error and populated states, each
 * with its reduced-motion twin, from frozen responses (qa/fixtures/visual/redesign/kiosk/pages-buy-browse/; populated is
 * hand-written in a real item's shape: the local DB has one listing). The session is served frozen too: a fixed buyer with
 * ₱500.00, so the wallet line and "covers it" never move. Reference: design/references/pages/kiosk-buy-browse/
 */

const REQUESTS = {
  '/api/items?sortBy=newest&limit=50': 'items',
  '/api/items/summary': 'summary',
};

for (const state of ['populated', 'empty', 'error', 'loading'] as PageState[]) {
  test(`buy-browse ${state}`, { tag: '@pages/kiosk-buy-browse' }, async ({ page }) => {
    await frozenBuyer(page);
    await withState(page, 'kiosk/pages/buy-browse', state, REQUESTS);
    await page.goto('/buy/browse', { waitUntil: 'load', timeout: 60_000 });
    await page.locator(`[data-buy-browse="${state === 'error' ? 'failed' : state === 'loading' ? 'loading' : 'ready'}"]`).waitFor({ timeout: 30_000 });
    await shot(page, `kiosk-buy-browse-${state}`);
  });
}
