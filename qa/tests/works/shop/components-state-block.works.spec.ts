import type { APIRequestContext, Page } from '@playwright/test';
import { API_URL, expect, makeWorld, purgeUsers, register, test, type Account } from '../_works';

/**
 * shop/components/state-block works check (design/references/shop/components/state-block/NOTES.md):
 * the signed-in account's purchases (GET /api/orders/my/purchases) drawn with the block. An empty
 * list is the API's real answer and its action is a real link; a failed request is an error with
 * the API's reason, never an empty list; a lost connection is "offline", told apart from an error;
 * Retry is busy while it works and reads the real list; the states are announced and reachable by
 * keyboard; a runtime message never shows outside the closed Details.
 *
 * Three throwaway accounts: a seller, a buyer with one real order, and a buyer with none.
 */

test.describe.configure({ mode: 'serial', timeout: 90_000 });

const created: string[] = [];
let api: APIRequestContext;
let seller: Account;
let withOrder: Account;
let empty: Account;
let orderId = '';

test.beforeAll(async ({ playwright }) => {
  test.setTimeout(120_000);
  api = await playwright.request.newContext({ baseURL: API_URL });
  const world = makeWorld(api);
  seller = await register(api, 'SELLER', created);
  withOrder = await register(api, 'BUYER', created);
  empty = await register(api, 'BUYER', created);
  const item = await world.listItem(seller, { title: 'State block works lamp', price: 120 });
  await world.fund(withOrder, 500);
  orderId = (await world.buy(withOrder, item.id)).id;
});

test.afterAll(async () => {
  await purgeUsers(created);
  await api?.dispose();
});

async function signIn(page: Page, who: Account) {
  const login = await page.request.post(`${API_URL}/api/auth/login`, { data: { email: who.email, password: who.password } });
  expect(login.status()).toBe(200);
}

const live = (page: Page) => page.locator('[data-live-orders="in"]');
const block = (page: Page, variant?: string) => live(page).locator(variant ? `[data-state-block="${variant}"]` : '[data-state-block]');
const ROUTE = '**/api/orders/my/purchases*';

async function openOrders(page: Page, settled: 'ok' | 'fail') {
  await page.goto('/harness/components/state-block?live=orders', { waitUntil: 'load', timeout: 60_000 });
  await expect(live(page)).toBeVisible({ timeout: 20_000 });
  await expect(live(page)).toHaveAttribute('data-live-read', settled, { timeout: 20_000 });
}

test.describe('state block', () => {
  test('empty is the API\'s answer and its action is a real link', async ({ page }) => {
    await signIn(page, empty);
    const answer = await (await api.get('/api/orders/my/purchases', { headers: empty.headers })).json();
    expect(answer.orders).toHaveLength(0);
    await openOrders(page, 'ok');
    await expect(block(page)).toHaveAttribute('data-state-block', 'empty');
    await expect(block(page)).toHaveAttribute('role', 'status');
    await expect(block(page).getByRole('heading', { name: 'No orders yet' })).toBeVisible();
    await expect(block(page).locator('[data-state-action]')).toHaveAttribute('href', '/browse');
    await block(page).locator('[data-state-action]').click();
    await page.waitForURL('**/browse', { timeout: 30_000 });
  });

  test('an account with an order sees it and no block', async ({ page }) => {
    await signIn(page, withOrder);
    const answer = await (await api.get('/api/orders/my/purchases', { headers: withOrder.headers })).json();
    expect(answer.orders.map((o: { id: string }) => o.id)).toEqual([orderId]);
    await openOrders(page, 'ok');
    await expect(live(page).locator('[data-order-list]')).toHaveAttribute('data-order-list', '1');
    await expect(live(page).locator(`[data-order="${orderId}"]`)).toBeVisible();
    await expect(block(page)).toHaveCount(0);
  });

  test('a failure is an error with the API\'s reason, never an empty list; Retry is busy, then reads the real answer', async ({ page }) => {
    await signIn(page, empty);
    let release!: () => void;
    const held = new Promise<void>((r) => (release = r));
    let hold = false;
    await page.route(ROUTE, async (route) => {
      if (hold) await held;
      return route.fulfill({ status: 500, contentType: 'application/json', body: JSON.stringify({ message: 'Orders are unavailable right now' }) });
    });
    await openOrders(page, 'fail');
    await expect(block(page)).toHaveAttribute('data-state-block', 'error');
    await expect(block(page)).toHaveAttribute('role', 'alert');
    await expect(block(page).locator('[data-state-reason]')).toHaveText('Orders are unavailable right now');
    await expect(block(page)).toContainText('Your wallet and your listings are unchanged.');
    await expect(block(page, 'empty')).toHaveCount(0);
    await expect(live(page).locator('[data-order-list]')).toHaveCount(0);

    // Retry is busy while the request is held, and a second press does nothing.
    hold = true;
    const retry = block(page).locator('[data-state-action]');
    await retry.click();
    await expect(retry).toHaveAttribute('aria-busy', 'true');
    release();
    await expect(live(page)).toHaveAttribute('data-live-read', 'fail');
    await expect(block(page)).toHaveAttribute('data-state-block', 'error');

    // The route is gone: Retry reads what the API really says, which for this account is empty.
    await page.unroute(ROUTE);
    await block(page).locator('[data-state-action]').click();
    await expect(live(page)).toHaveAttribute('data-live-read', 'ok', { timeout: 20_000 });
    await expect(block(page)).toHaveAttribute('data-state-block', 'empty');
  });

  test('offline is told apart from an error; Retry and the browser coming back recover', async ({ page }) => {
    await signIn(page, empty);
    await page.route(ROUTE, (route) => route.abort('internetdisconnected'));
    await openOrders(page, 'fail');
    await expect(block(page)).toHaveAttribute('data-state-block', 'offline');
    await expect(block(page)).toHaveAttribute('role', 'alert');
    await expect(block(page).getByRole('heading', { name: 'You are offline' })).toBeVisible();
    await expect(block(page).locator('[data-state-reason]')).toHaveCount(0);
    await expect(block(page)).toContainText('Your wallet and your listings are unchanged.');

    // Still offline: Retry stays offline.
    await block(page).locator('[data-state-action]').click();
    await expect(block(page)).toHaveAttribute('data-state-block', 'offline');

    // The connection returns: the browser's `online` event retries by itself.
    await page.unroute(ROUTE);
    await page.evaluate(() => window.dispatchEvent(new Event('online')));
    await expect(live(page)).toHaveAttribute('data-live-read', 'ok', { timeout: 20_000 });
    await expect(block(page)).toHaveAttribute('data-state-block', 'empty');
  });

  test('keyboard: Tab reaches Retry, Enter retries, and a successful retry moves focus to the list heading', async ({ page }) => {
    await signIn(page, withOrder);
    await page.route(ROUTE, (route) => route.fulfill({ status: 500, contentType: 'application/json', body: JSON.stringify({ message: 'Orders are unavailable right now' }) }));
    await openOrders(page, 'fail');
    const retry = block(page).locator('[data-state-action]');
    for (let i = 0; i < 12 && !(await retry.evaluate((n) => n === document.activeElement)); i++) await page.keyboard.press('Tab');
    await expect(retry).toBeFocused();

    await page.unroute(ROUTE);
    await page.keyboard.press('Enter');
    await expect(live(page).locator('[data-order-list]')).toHaveAttribute('data-order-list', '1', { timeout: 20_000 });
    await expect(live(page).locator('[data-live-heading]')).toBeFocused();
    await expect(block(page)).toHaveCount(0);
  });

  test('a runtime message never shows outside the closed Details', async ({ page }) => {
    await page.goto('/harness/components/state-block', { waitUntil: 'load', timeout: 60_000 });
    const runtime = page.locator('[data-frame="runtime"] [data-state-block="runtime"]');
    await expect(runtime).toBeVisible();
    await expect(runtime.locator('details')).not.toHaveAttribute('open', '');
    expect(await runtime.innerText()).not.toContain('TypeError');
    await runtime.locator('summary').click();
    await expect(runtime.locator('[data-state-details]')).toContainText('TypeError: Cannot read properties of undefined');
  });
});
