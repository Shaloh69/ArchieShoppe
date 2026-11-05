import { loginAs } from '../../_visual-helpers';
import { shotTop as shot, test, withState, type PageState } from '../_redesign';

/**
 * pages/shop-history (Phase 5D): signed out, purchases (populated / empty / error / loading) and sales, at every shop viewport with
 * the reduced-motion twin, from frozen API responses. Reference: design/references/pages/shop-home/
 */

const HISTORY = process.env.HISTORY_PATH ?? '/harness/pages/shop-history';

async function frozenMe(page: any) {
  await page.route((u: URL) => u.pathname === '/api/auth/me', async (route: any) => {
    const res = await route.fetch();
    const body = await res.json();
    body.user.walletBalance = '1000.00';
    await route.fulfill({ response: res, json: body });
  });
}

test('orders signed out', { tag: '@pages/shop-history' }, async ({ page }) => {
  await page.goto(HISTORY, { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-orders-ready="signed-out"]').waitFor({ timeout: 30_000 });
  await shot(page, 'shop-history-signed-out');
});

for (const state of ['populated', 'empty', 'error', 'loading'] as PageState[]) {
  test(`orders purchases ${state}`, { tag: '@pages/shop-history' }, async ({ page }) => {
    await loginAs(page, 'history');
    await frozenMe(page);
    await withState(page, 'shop/pages/history', state, { '/api/orders/my/purchases?limit=50': 'purchases' });
    await page.goto(HISTORY, { waitUntil: 'load', timeout: 60_000 });
    await page.locator(`[data-orders-ready="${state === 'error' ? 'failed' : state === 'loading' ? 'loading' : 'ready'}"]`).waitFor({ timeout: 30_000 });
    await shot(page, `shop-history-purchases-${state}`);
  });
}

test('orders sales', { tag: '@pages/shop-history' }, async ({ page }) => {
  await loginAs(page, 'sales');
  await frozenMe(page);
  await withState(page, 'shop/pages/history', 'populated', { '/api/orders/my/sales?limit=50': 'sales' });
  await page.goto(`${HISTORY}?tab=sales`, { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-orders-ready="ready"]').waitFor({ timeout: 30_000 });
  await shot(page, 'shop-history-sales');
});
