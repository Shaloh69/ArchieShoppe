import type { Page } from '@playwright/test';
import { API_URL, db, expect, expectFocusOrder, test, type Account } from '../_works';

/**
 * shop/components/nav works check (design/references/shop/components/nav/NOTES.md): the live
 * SiteNav draws what the signed-in account really is. Signed out: Log in and Sign up only. A
 * buyer: Browse and Orders, the balance equal to GET /api/wallet/balance and the DB, the saved
 * count equal to GET /api/wishlist as it changes. A seller: Sell and Listings too, the role the
 * DB's. Its links go where they say, on the top bar and on the phone's bottom bar, and the
 * keyboard visits them in order.
 *
 * Serial: the saved test lists an item (a locker slot).
 */

test.describe.configure({ mode: 'serial' });

async function signIn(page: Page, who: Account) {
  const login = await page.request.post(`${API_URL}/api/auth/login`, { data: { email: who.email, password: who.password } });
  expect(login.status()).toBe(200);
}

async function openLive(page: Page, want: 'in' | 'out') {
  await page.goto('/harness/components/nav?live=1', { waitUntil: 'load', timeout: 60_000 });
  await expect(page.locator('[data-live-nav]')).toHaveAttribute('data-live-nav', want, { timeout: 20_000 });
  return page.locator('[data-live-nav]');
}

const keys = (live: import('@playwright/test').Locator, where: 'top' | 'tabs') =>
  live.locator(`[data-site-nav="${where}"] ${where === 'top' ? '.site-link' : '.site-tab'}`).evaluateAll((els) => els.map((e) => e.getAttribute('data-nav')));

/** The live heart's count once it equals what GET /api/wishlist serves this account now. */
async function expectSaved(page: Page, api: import('@playwright/test').APIRequestContext, who: Account) {
  const { items } = await (await api.get('/api/wishlist', { headers: who.headers })).json();
  const heart = page.locator('[data-live-nav] [data-nav="saved"]');
  await expect(heart).toHaveAttribute('data-saved-count', String(items.length));
  if (items.length === 0) {
    await expect(heart.locator('[data-saved-badge]')).toHaveCount(0);
    await expect(heart).toHaveAttribute('aria-label', 'Saved items');
  } else {
    await expect(heart.locator('[data-saved-badge]')).toHaveText(String(items.length));
    await expect(heart).toHaveAttribute('aria-label', `Saved items, ${items.length}`);
  }
  return items.length;
}

test.describe('nav', () => {
  test('signed out: Log in and Sign up, nothing of an account, no bottom bar', async ({ page }) => {
    const live = await openLive(page, 'out');
    const top = live.locator('[data-site-nav="top"]');
    await expect(top.getByRole('link', { name: 'Log in' })).toBeVisible();
    await expect(top.getByRole('link', { name: 'Sign up' })).toHaveAttribute('href', '/auth/register');
    await expect(top.locator('[data-nav="wallet"], [data-nav="saved"], [data-nav="profile"]')).toHaveCount(0);
    expect(await keys(live, 'top')).toEqual(['browse']);
    await expect(live.locator('[data-site-nav="tabs"]')).toHaveCount(0);

    await top.getByRole('link', { name: 'Log in' }).click();
    await page.waitForURL('**/auth/login', { timeout: 30_000 });
  });

  test("a buyer: the API's balance, the API's saved count as it changes, no Sell or Listings", async ({ page, api, buyer, seller, world }) => {
    await world.fund(buyer, 250);
    await signIn(page, buyer);
    const live = await openLive(page, 'in');
    await expect(live).toHaveAttribute('data-live-role', 'BUYER');

    // The balance: the API's and the DB's, written as pesos and centavos.
    const balance = await world.balance(buyer);
    const row = await db().user.findUnique({ where: { id: buyer.id }, select: { walletBalance: true, role: true } });
    expect(Number(row.walletBalance)).toBe(balance);
    const wallet = live.locator('[data-nav="wallet"]');
    await expect(wallet).toHaveAttribute('data-balance', balance.toFixed(2));
    await expect(wallet).toHaveText('₱250.00');
    await expect(wallet).toHaveAttribute('aria-label', 'Wallet, ₱250.00');

    // What a buyer may do.
    expect(await keys(live, 'top')).toEqual(['browse', 'orders']);
    expect(await keys(live, 'tabs')).toEqual(['browse', 'orders', 'profile']);
    await expect(live.locator('[data-nav="profile"]').first()).toHaveAttribute('aria-label', 'Profile, Works Buyer, Buyer');

    // Saved: none, then one saved through the API (what the save button does), then none again.
    expect(await expectSaved(page, api, buyer)).toBe(0);
    const item = await world.listItem(seller, { title: 'Works nav saved item' });
    expect((await api.post(`/api/wishlist/${item.id}`, { headers: buyer.headers })).status()).toBeLessThan(300);
    await page.locator('[data-live-saved-changed]').click();
    expect(await expectSaved(page, api, buyer)).toBe(1);
    expect(await db().wishlist.count({ where: { userId: buyer.id } })).toBe(1);

    // A fresh load reads it too (not only the event).
    await openLive(page, 'in');
    expect(await expectSaved(page, api, buyer)).toBe(1);

    expect((await api.delete(`/api/wishlist/${item.id}`, { headers: buyer.headers })).status()).toBe(200);
    await page.locator('[data-live-saved-changed]').click();
    expect(await expectSaved(page, api, buyer)).toBe(0);

    // The balance and the heart lead where they say.
    await expect(live.locator('[data-nav="saved"]')).toHaveAttribute('href', '/saved');
    await wallet.click();
    await page.waitForURL('**/wallet', { timeout: 30_000 });
  });

  test("a seller: Sell and Listings too, the DB's role, and the links go there", async ({ page, seller }) => {
    await signIn(page, seller);
    const live = await openLive(page, 'in');
    const row = await db().user.findUnique({ where: { id: seller.id }, select: { role: true, walletBalance: true } });
    expect(row.role).toBe('SELLER');
    await expect(live).toHaveAttribute('data-live-role', row.role);
    await expect(live.locator('.site-account-role')).toHaveText('Seller');
    await expect(live.locator('[data-nav="wallet"]')).toHaveAttribute('data-balance', Number(row.walletBalance).toFixed(2));

    expect(await keys(live, 'top')).toEqual(['browse', 'sell', 'listings', 'orders']);
    expect(await keys(live, 'tabs')).toEqual(['browse', 'sell', 'listings', 'orders', 'profile']);
    // Nothing is current on the harness's own route.
    await expect(live.locator('[aria-current="page"]')).toHaveCount(0);

    // Keyboard: the wordmark, the links, the balance, the heart, the account.
    await expectFocusOrder(page, ['UniThrift, browse the shop', 'Browse', 'Sell', 'Listings', 'Orders', /^Wallet, ₱/, /^Saved items/, /^Profile, Works Seller, Seller$/]);

    await live.locator('[data-site-nav="top"] [data-nav="listings"]').click();
    await page.waitForURL('**/listings', { timeout: 30_000 });
  });

  test("on a phone the bottom bar carries the seller's five and goes where it says", async ({ page, seller }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await signIn(page, seller);
    const live = await openLive(page, 'in');
    // From 768 down the links leave the top bar for the bottom one; the account goes with them.
    await expect(live.locator('[data-site-nav="top"] .site-links')).toBeHidden();
    await expect(live.locator('[data-site-nav="top"] [data-nav="profile"]')).toBeHidden();
    const tabs = live.locator('[data-site-nav="tabs"]');
    await expect(tabs).toBeVisible();
    for (const tab of await tabs.locator('.site-tab').all()) {
      const box = (await tab.boundingBox())!;
      expect(box.width).toBeGreaterThanOrEqual(44);
      expect(box.height).toBeGreaterThanOrEqual(44);
    }
    await tabs.getByRole('link', { name: 'Orders' }).click();
    await page.waitForURL('**/history', { timeout: 30_000 });
  });

  test('the current destination follows the route: an item is Browse, a refund Orders, the wallet the balance', async ({ page }) => {
    await page.goto('/harness/components/nav', { waitUntil: 'load', timeout: 60_000 });
    const expectCurrent = async (frame: string, nav: string) => {
      const marked = page.locator(`[data-frame="${frame}"] [aria-current="page"]`);
      // The top bar's link and the bottom bar's tab (both in the DOM): every mark is the same place.
      const navs = await marked.evaluateAll((els) => [...new Set(els.map((e) => e.getAttribute('data-nav')))]);
      expect(navs, frame).toEqual([nav]);
    };
    await expectCurrent('seller-item', 'browse');
    await expectCurrent('buyer-orders', 'orders');
    await expectCurrent('admin-orders', 'orders');
    await expectCurrent('seller-sell', 'sell');
    await expectCurrent('seller-listings', 'listings');
    await expectCurrent('seller-wallet', 'wallet');
    await expectCurrent('seller-profile', 'profile');
    await expect(page.locator('[data-frame="buyer-unknown"] [aria-current="page"]')).toHaveCount(0);
  });
});
