import type { APIRequestContext, Page } from '@playwright/test';
import { API_URL, expect, makeWorld, purgeUsers, register, test, type Account } from '../_works';

/**
 * shop/components/tabs-segmented works check (design/references/shop/components/tabs-segmented/NOTES.md):
 * the tabs list exactly the account's real purchases and sales, each fetched when its tab opens; the
 * URL keeps the tab (reload, back/forward, a fresh open); the keyboard path; a buyer-only account has
 * no Sales tab; a failed panel retries; the segmented view switches the real cards and keeps ?view=.
 *
 * Two throwaway sellers, A and B, each list one item and buy the other's: B has one purchase and one
 * sale. Serial: the listings hold locker slots.
 */

test.describe.configure({ mode: 'serial', timeout: 90_000 });

const RUN = `tsrun${Date.now().toString(36)}`;
const created: string[] = [];
let api: APIRequestContext;
let b: Account;
const orders = { purchase: '', sale: '' };

test.beforeAll(async ({ playwright }) => {
  test.setTimeout(120_000);
  api = await playwright.request.newContext({ baseURL: API_URL });
  const world = makeWorld(api);
  const a = await register(api, 'SELLER', created);
  b = await register(api, 'SELLER', created);
  const fromA = await world.listItem(a, { title: `Tabs ${RUN} lamp`, price: 120 });
  const fromB = await world.listItem(b, { title: `Tabs ${RUN} jacket`, price: 300, category: 'Clothing' });
  await world.fund(b, 500);
  await world.fund(a, 500);
  orders.purchase = (await world.buy(b, fromA.id)).id;
  orders.sale = (await world.buy(a, fromB.id)).id;
});

test.afterAll(async () => {
  await purgeUsers(created);
  await api?.dispose();
});

async function signIn(page: Page, who: { email: string; password: string }) {
  expect((await page.request.post(`${API_URL}/api/auth/login`, { data: { email: who.email, password: who.password } })).status()).toBe(200);
}

/** Every GET of the two order lists the page makes. */
function watchOrders(page: Page) {
  const seen: string[] = [];
  page.on('request', (r) => {
    const p = new URL(r.url()).pathname;
    if (r.method() === 'GET' && /^\/api\/orders\/my\/(purchases|sales)$/.test(p)) seen.push(p.split('/').pop()!);
  });
  return seen;
}

const live = (page: Page) => page.locator('[data-live-orders]');
const tab = (page: Page, key: string) => page.locator(`[data-tabs="live-orders"] [data-tab="${key}"]`);

async function openOrders(page: Page, query = '') {
  await page.goto(`/harness/components/tabs-segmented?live=orders${query}`, { waitUntil: 'load', timeout: 60_000 });
  await expect(live(page).locator('[data-order-list]')).not.toHaveAttribute('data-order-list', 'loading', { timeout: 20_000 });
}

/** The panel lists exactly what the API answers for this account. */
async function expectList(page: Page, which: 'purchases' | 'sales', who: Account) {
  const answer = await (await api.get(`/api/orders/my/${which}`, { headers: who.headers })).json();
  await expect(live(page).locator('[data-order-list]')).toHaveAttribute('data-order-list', String(answer.orders.length), { timeout: 20_000 });
  const shown = await live(page).locator('[data-order]').evaluateAll((els) => els.map((e) => e.getAttribute('data-order')));
  expect(shown).toEqual(answer.orders.map((o: { id: string }) => o.id));
  for (const o of answer.orders) {
    await expect(live(page).locator(`[data-order="${o.id}"] [data-order-amount]`)).toHaveText(`₱${Number(o.amount).toLocaleString('en-PH', { minimumFractionDigits: 2 })}`);
  }
  return answer.orders;
}

test.describe('tabs', () => {
  test('each tab lists the real purchases or sales, fetched when it opens', async ({ page }) => {
    await signIn(page, b);
    const seen = watchOrders(page);
    await openOrders(page);
    await expect(tab(page, 'purchases')).toHaveAttribute('aria-selected', 'true');
    const bought = await expectList(page, 'purchases', b);
    expect(bought.map((o: { id: string }) => o.id)).toEqual([orders.purchase]);
    // Dev runs React in Strict Mode (effects mount twice), so counts are not asserted: what holds
    // is that Sales is never fetched before its tab opens, and opening it fetches it.
    expect(new Set(seen)).toEqual(new Set(['purchases']));

    await tab(page, 'sales').click();
    await expect(tab(page, 'sales')).toHaveAttribute('aria-selected', 'true');
    const sold = await expectList(page, 'sales', b);
    expect(sold.map((o: { id: string }) => o.id)).toEqual([orders.sale]);
    expect(seen[seen.length - 1]).toBe('sales');
    await expect(page.getByRole('tabpanel')).toHaveAttribute('aria-labelledby', 'live-orders-tab-sales');
  });

  test('the URL keeps the tab: reload, back and forward, a fresh open', async ({ page, context }) => {
    await signIn(page, b);
    await openOrders(page);
    await tab(page, 'sales').click();
    expect(new URL(page.url()).searchParams.get('tab')).toBe('sales');
    await expect(tab(page, 'sales')).toHaveAttribute('href', /[?&]tab=sales/);

    await page.reload({ waitUntil: 'load' });
    await expect(tab(page, 'sales')).toHaveAttribute('aria-selected', 'true', { timeout: 20_000 });
    await expectList(page, 'sales', b);

    await page.goBack();
    await expect(tab(page, 'purchases')).toHaveAttribute('aria-selected', 'true');
    await expectList(page, 'purchases', b);
    await page.goForward();
    await expect(tab(page, 'sales')).toHaveAttribute('aria-selected', 'true');

    const fresh = await context.newPage();
    await fresh.goto(page.url(), { waitUntil: 'load', timeout: 60_000 });
    await expect(tab(fresh, 'sales')).toHaveAttribute('aria-selected', 'true', { timeout: 20_000 });
    await expectList(fresh, 'sales', b);
    await fresh.close();
  });

  test('keyboard: one tab stop, arrows and Home/End select, Tab goes into the panel', async ({ page }) => {
    await signIn(page, b);
    await openOrders(page);
    await expect(tab(page, 'purchases')).toHaveAttribute('tabindex', '0');
    await expect(tab(page, 'sales')).toHaveAttribute('tabindex', '-1');
    await tab(page, 'purchases').focus();
    await page.keyboard.press('ArrowRight');
    await expect(tab(page, 'sales')).toBeFocused();
    await expect(tab(page, 'sales')).toHaveAttribute('aria-selected', 'true');
    await expectList(page, 'sales', b);
    await page.keyboard.press('Home');
    await expect(tab(page, 'purchases')).toBeFocused();
    await page.keyboard.press('End');
    await expect(tab(page, 'sales')).toBeFocused();
    await page.keyboard.press('ArrowRight'); // wraps
    await expect(tab(page, 'purchases')).toHaveAttribute('aria-selected', 'true');
    await page.keyboard.press('Tab');
    await expect(page.getByRole('tabpanel')).toBeFocused();
  });

  test('a buyer-only account has no Sales tab, and ?tab=sales falls back to Purchases', async ({ page, buyer }) => {
    const seen = watchOrders(page);
    await signIn(page, buyer);
    await openOrders(page, '&tab=sales');
    await expect(page.getByRole('tab')).toHaveCount(1);
    await expect(tab(page, 'purchases')).toHaveAttribute('aria-selected', 'true');
    await expect(live(page).locator('[data-order-list]')).toHaveAttribute('data-order-list', 'empty');
    expect(seen).not.toContain('sales');
  });

  test('a failed panel says so, and Try again loads it', async ({ page }) => {
    await signIn(page, b);
    await page.route('**/api/orders/my/sales', (route) => route.abort('internetdisconnected'));
    await openOrders(page, '&tab=sales');
    await expect(live(page).locator('[data-order-list="error"]')).toContainText("Couldn't load these orders");
    await page.unroute('**/api/orders/my/sales');
    await live(page).locator('[data-order-retry]').click();
    await expectList(page, 'sales', b);
  });
});

test.describe('segmented', () => {
  test('Grid / List switches the real cards, keeps ?view=, and arrows move the choice', async ({ page }) => {
    const cards = page.locator('[data-live-view] [data-card]');
    await page.goto(`/harness/components/tabs-segmented?live=browse`, { waitUntil: 'load', timeout: 60_000 });
    await expect(cards.first()).toBeVisible({ timeout: 20_000 });
    await expect(cards.first()).toHaveAttribute('data-layout', 'tile');

    // A person presses the visible segment: the radio is hidden under its label.
    await page.locator('[data-live-segmented] [data-segment="list"]').click();
    await expect(page.locator('[data-live-view]')).toHaveAttribute('data-live-view', 'list');
    await expect(cards.first()).toHaveAttribute('data-layout', 'row');
    expect(new URL(page.url()).searchParams.get('view')).toBe('list');

    await page.reload({ waitUntil: 'load' });
    await expect(cards.first()).toHaveAttribute('data-layout', 'row', { timeout: 20_000 });
    await expect(page.getByRole('radio', { name: 'List' })).toBeChecked();

    await page.getByRole('radio', { name: 'List' }).focus();
    await page.keyboard.press('ArrowLeft');
    await expect(page.getByRole('radio', { name: 'Grid' })).toBeChecked();
    await expect(cards.first()).toHaveAttribute('data-layout', 'tile');
    expect(new URL(page.url()).searchParams.has('view')).toBe(false);
  });
});
