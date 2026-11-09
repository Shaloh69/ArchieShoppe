import { loginAs } from '../../_visual-helpers';
import { shotTop as shot, test, withState, type PageState, accountLoaded } from '../_redesign';

/**
 * pages/shop-wallet (Phase 5D): signed out, activity (populated / empty / error / loading), Top up tab, Cash out tab, at every shop
 * viewport with the reduced-motion twin, from frozen API responses. Reference: design/references/pages/shop-home/
 */

const WALLET = process.env.WALLET_PATH ?? '/harness/pages/shop-wallet';
const REQ = {
  '/api/wallet/balance': 'balance',
  '/api/wallet/transactions?limit=30': 'transactions',
  '/api/wallet/payments?limit=100': 'payments',
  '/api/wallet/payments?limit=10': 'payments10',
  '/api/orders/my/purchases?limit=100': 'purchases',
  '/api/wallet/cashouts?limit=10': 'cashouts',
  '/api/wallet/payment-options': 'options',
};

async function frozenMe(page: any) {
  await page.route((u: URL) => u.pathname === '/api/auth/me', async (route: any) => {
    const res = await route.fetch();
    const body = await res.json();
    body.user.walletBalance = '1566.00';
    await route.fulfill({ response: res, json: body });
  });
}

async function open(page: any, state: PageState, query = '') {
  await loginAs(page, 'history');
  await frozenMe(page);
  await withState(page, 'shop/pages/wallet', state, REQ);
  await page.goto(`${WALLET}${query}`, { waitUntil: 'load', timeout: 60_000 });
}

test('wallet signed out', { tag: '@pages/shop-wallet' }, async ({ page }) => {
  await page.goto(WALLET, { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-wallet-ready="signed-out"]').waitFor({ timeout: 30_000 });
  await shot(page, 'shop-wallet-signed-out');
});

for (const state of ['populated', 'empty', 'error', 'loading'] as PageState[]) {
  test(`wallet activity ${state}`, { tag: '@pages/shop-wallet' }, async ({ page }) => {
    await open(page, state);
    await accountLoaded(page); // the marker reads "loading" before sign-in too (_redesign.ts)
    await page.locator(`[data-wallet-ready="${state === 'error' ? 'error' : state === 'loading' ? 'loading' : 'ready'}"]`).waitFor({ timeout: 30_000 });
    if (state === 'populated' || state === 'empty') await page.locator('[data-ledger-count], [data-wallet-state="empty"]').first().waitFor({ timeout: 15_000 });
    await shot(page, `shop-wallet-activity-${state}`);
  });
}

for (const tab of ['topup', 'cashout']) {
  test(`wallet ${tab} tab`, { tag: '@pages/shop-wallet' }, async ({ page }) => {
    await open(page, 'populated', `?tab=${tab}`);
    await page.locator('[data-wallet-ready="ready"]').waitFor({ timeout: 30_000 });
    await page.locator(tab === 'topup' ? 'input[name="amount"]' : '[data-cashout="form"]').first().waitFor({ timeout: 20_000 });
    await shot(page, `shop-wallet-${tab}`);
  });
}
