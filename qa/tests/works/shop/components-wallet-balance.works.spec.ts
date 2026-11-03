import type { APIRequestContext, Page } from '@playwright/test';
import { API_URL, expect, makeWorld, purgeUsers, register, test, type Account, type World } from '../_works';

/**
 * components/wallet-balance works check (design/references/components/wallet-balance/NOTES.md):
 * the card on the harness's live cell (?live=wallet) against the signed-in account's real wallet.
 * The figure is the API's balance; a top-up waiting for an admin is a row, not balance; money on
 * hold is read from the account's HELD orders; Top up and Cash out are real links (Cash out off at
 * ₱0); a failed balance read is never drawn as ₱0.
 *
 * Throwaway accounts: a seller with one listing, and a buyer who is taken through the real money path.
 */

test.describe.configure({ mode: 'serial', timeout: 90_000 });

const created: string[] = [];
let api: APIRequestContext;
let world: World;
let seller: Account;
let buyer: Account;
let fresh: Account;

test.beforeAll(async ({ playwright }) => {
  test.setTimeout(120_000);
  api = await playwright.request.newContext({ baseURL: API_URL });
  world = makeWorld(api);
  seller = await register(api, 'SELLER', created);
  buyer = await register(api, 'BUYER', created);
  fresh = await register(api, 'BUYER', created);
});

test.afterAll(async () => {
  await purgeUsers(created);
  await api?.dispose();
});

async function signIn(page: Page, who: Account) {
  const login = await page.request.post(`${API_URL}/api/auth/login`, { data: { email: who.email, password: who.password } });
  expect(login.status()).toBe(200);
}

const live = (page: Page) => page.locator('[data-live-wallet="in"]');
const card = (page: Page) => live(page).locator('[data-live-card]');
const figure = (page: Page) => card(page).locator('[data-wallet-figure]');

async function open(page: Page) {
  await page.goto('/harness/components/wallet-balance?live=wallet', { waitUntil: 'load', timeout: 60_000 });
  await expect(live(page)).toBeVisible({ timeout: 20_000 });
  await expect(live(page)).not.toHaveAttribute('data-live-read', 'loading', { timeout: 20_000 });
}

/** The card's figure as pesos, read from the amount the card carries and checked against what it shows. */
async function shownPesos(page: Page): Promise<number> {
  const amount = Number(await figure(page).getAttribute('data-amount'));
  const text = (await figure(page).innerText()).replace(/[₱,\s]/g, '');
  expect(Number(text)).toBeCloseTo(amount, 2);
  return amount;
}

test.describe('wallet balance', () => {
  test('the figure is the API\'s number; a new account is ₱0.00 with Cash out off and its reason', async ({ page }) => {
    await signIn(page, fresh);
    await open(page);
    expect(await world.balance(fresh)).toBe(0);
    await expect(figure(page)).toHaveAttribute('data-amount', '0.00');
    await expect(figure(page)).toContainText('₱0.00');
    const cash = card(page).locator('[data-wallet-action="cash-out"]');
    await expect(cash).toHaveAttribute('aria-disabled', 'true');
    await expect(cash).not.toHaveAttribute('href', /.+/);
    await expect(card(page).locator('[data-wallet-why]')).toHaveText('Nothing to cash out yet');
    await expect(cash).toHaveAttribute('aria-describedby', (await card(page).locator('[data-wallet-why]').getAttribute('id'))!);
    await expect(card(page).locator('[data-wallet-rows]')).toHaveCount(0);

    // After an admin approves a real top-up, the card (on its next read) shows exactly the API's balance.
    await world.fund(fresh, 300);
    const api300 = await world.balance(fresh);
    expect(api300).toBe(300);
    await open(page);
    expect(await shownPesos(page)).toBe(api300);
    await expect(card(page).locator('[data-wallet-action="cash-out"]')).toHaveAttribute('href', '/wallet/cashout');
  });

  test('a waiting top-up is a row, not balance; approving it removes the row and raises the figure', async ({ page }) => {
    await signIn(page, buyer);
    await world.fund(buyer, 400);
    const before = await world.balance(buyer);
    const requested = await (await api.post('/api/wallet/top-up', { headers: buyer.headers, data: { amount: 500 * 100 } })).json();
    expect(requested.id, JSON.stringify(requested)).toBeTruthy();

    await open(page);
    const pending = await (await api.get('/api/wallet/payments', { headers: buyer.headers })).json();
    const waitingRows = pending.payments.filter((p: { status: string }) => p.status === 'pending');
    expect(waitingRows).toHaveLength(1);
    const waitingAmount = Number(waitingRows[0].amount);
    expect(await shownPesos(page)).toBe(before);
    const row = card(page).locator('[data-wallet-row="waiting"]');
    await expect(row).toContainText('Waiting for approval');
    await expect(row).toContainText('(1 top-up)');
    expect(Number((await row.innerText()).match(/₱([\d,]+\.\d\d)/)![1].replace(/,/g, ''))).toBe(waitingAmount);

    await (async () => {
      const approve = await api.post(`/api/wallet/admin/top-ups/${requested.id}/approve`, { headers: await world.asAdmin(), data: { adminNotes: 'works wallet-balance' } });
      expect(approve.status()).toBe(200);
    })();
    const after = await world.balance(buyer);
    expect(after).toBeCloseTo(before + waitingAmount, 2);
    await open(page);
    await expect(card(page).locator('[data-wallet-row="waiting"]')).toHaveCount(0);
    expect(await shownPesos(page)).toBeCloseTo(after, 2);
  });

  test('money on hold is read from orders: the figure drops by the price and a row shows it', async ({ page }) => {
    await signIn(page, buyer);
    const item = await world.listItem(seller, { title: 'Wallet balance works lamp', price: 120 });
    const before = await world.balance(buyer);
    const order = await world.buy(buyer, item.id);
    const after = await world.balance(buyer);
    expect(after).toBeLessThan(before);

    await open(page);
    expect(await shownPesos(page)).toBeCloseTo(after, 2);
    const row = card(page).locator('[data-wallet-row="held"]');
    await expect(row).toContainText('On hold for pickup');
    await expect(row).toContainText('(1 order)');
    expect(Number((await row.innerText()).match(/₱([\d,]+\.\d\d)/)![1].replace(/,/g, ''))).toBe(Number(order.amount));
    await expect(row).toHaveAttribute('href', '/history');
  });

  test('the actions go where they say', async ({ page }) => {
    await signIn(page, buyer);
    await open(page);
    const topUp = card(page).locator('[data-wallet-action="top-up"]');
    const cash = card(page).locator('[data-wallet-action="cash-out"]');
    await expect(topUp).toHaveAttribute('href', '/wallet/top-up');
    await expect(cash).toHaveAttribute('href', '/wallet/cashout');
    await expect(topUp).toContainText('Top up');
    await expect(cash).toContainText('Cash out');
    await topUp.click();
    await page.waitForURL('**/wallet/top-up', { timeout: 30_000 });

    await open(page);
    await card(page).locator('[data-wallet-action="cash-out"]').click();
    await page.waitForURL('**/wallet/cashout', { timeout: 30_000 });
  });

  test('a failed read is never ₱0: the state block with the API\'s reason, and Retry shows the real figure', async ({ page }) => {
    await signIn(page, buyer);
    const real = await world.balance(buyer);
    expect(real).toBeGreaterThan(0);
    const ROUTE = '**/api/wallet/balance*';
    await page.route(ROUTE, (route) =>
      route.fulfill({ status: 500, contentType: 'application/json', body: JSON.stringify({ message: 'The wallet is unavailable right now' }) }),
    );
    await open(page);
    await expect(live(page)).toHaveAttribute('data-live-read', 'fail');
    await expect(card(page)).toHaveAttribute('data-wallet-balance', 'error');
    const block = card(page).locator('[data-state-block="error"]');
    await expect(block).toBeVisible();
    await expect(block.locator('[data-state-reason]')).toHaveText('The wallet is unavailable right now');
    await expect(card(page).locator('[data-wallet-figure]')).toHaveCount(0);
    expect(await live(page).innerText()).not.toContain('₱0.00');

    await page.unroute(ROUTE);
    await block.locator('[data-state-action]').click();
    await expect(live(page)).toHaveAttribute('data-live-read', 'ok', { timeout: 20_000 });
    expect(await shownPesos(page)).toBeCloseTo(real, 2);
  });
});
