import { test, expect } from '../_works';
import type { APIRequestContext, Page } from '@playwright/test';

import { kioskSignIn } from './_kiosk';

/**
 * pages/kiosk-buy-browse (Phase 5D): what is in the lockers, on the real /buy/browse against the local API and DB.
 * Reference: design/references/pages/kiosk-buy-browse/
 *
 *   1  signed out, it sends you to /buy/login
 *   2  signed in: the rows are the API's newest listings in order, each with its DB locker and price, and "covers it" follows
 *      the buyer's real balance; the wallet line is the buyer's
 *   3  the category chips' counts are /api/items/summary; a category and Cheapest send those filters and show the API's rows
 *   4  a row opens /buy/item/:id; Sign out goes to /welcome and ends the session
 *   5  the listings failing: the error says so and Try again recovers
 *
 * Creates listings: serial, and never beside another listing-creating spec (only S-01..S-03 are free locally).
 */
test.describe.configure({ mode: 'serial' });

const rowIds = (page: Page) => page.locator('[data-item]').evaluateAll((els) => els.map((e) => e.getAttribute('data-item')));

async function apiIds(api: APIRequestContext, query: string) {
  const body = await (await api.get(`/api/items?${query}`)).json();
  return { ids: body.items.map((i: { id: string }) => i.id) as string[], items: body.items as { id: string; slotId: string; displayPrice: number }[] };
}

test('signed out: sign in first', async ({ page }) => {
  await page.goto('/buy/browse', { waitUntil: 'load' });
  await page.waitForURL('**/buy/login', { timeout: 20_000 });
});

test('signed in: the API rows in order, their lockers and prices, and what the wallet covers', async ({ page, api, buyer, seller, world }) => {
  const cheap = await world.listItem(seller, { title: `Works browse cheap ${Date.now()}`, price: 100, category: 'Tech' });
  const dear = await world.listItem(seller, { title: `Works browse dear ${Date.now()}`, price: 900, category: 'Tech' });
  await world.fund(buyer, 300);
  const balance = await world.balance(buyer);

  await kioskSignIn(page, buyer);
  await page.locator('[data-buy-browse="ready"]').waitFor({ timeout: 20_000 });
  await expect(page.locator('[data-balance]')).toHaveAttribute('data-balance', balance.toFixed(2));

  const { ids, items } = await apiIds(api, 'sortBy=newest&limit=50');
  expect(await rowIds(page)).toEqual(ids);
  for (const it of items.filter((i) => [cheap.id, dear.id].includes(i.id))) {
    const row = page.locator(`[data-item="${it.id}"]`);
    await expect(row).toContainText(`In locker ${it.slotId}`);
    const price = `₱${Number(it.displayPrice).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    await expect(row.locator('.bb-row-price')).toHaveText(price);
    await expect(row.locator('.bb-row-fit')).toHaveAttribute('data-fit', Number(it.displayPrice) <= balance ? 'yes' : 'no');
  }
  await expect(page.locator(`[data-item="${cheap.id}"] .bb-row-fit`)).toHaveText('Your wallet covers it');
  await expect(page.locator(`[data-item="${dear.id}"] .bb-row-fit`)).toContainText('more than your wallet');
});

test('category counts are the summary; a category and Cheapest are the API rows', async ({ page, api, buyer, seller, world }) => {
  await world.listItem(seller, { title: `Works browse shoes ${Date.now()}`, price: 150, category: 'Shoes' });
  await kioskSignIn(page, buyer);
  await page.locator('[data-buy-browse="ready"]').waitFor({ timeout: 20_000 });

  const summary = await (await api.get('/api/items/summary')).json();
  const counts: Record<string, number> = Object.fromEntries(summary.categories.map((c: { name: string; count: number }) => [c.name, c.count]));
  await expect(page.locator('[data-category="all"] .bb-chip-count')).toHaveText(String(summary.total));
  for (const c of ['Clothing', 'Accessories', 'Shoes', 'Tech', 'Others']) {
    await expect(page.locator(`[data-category="${c}"] .bb-chip-count`)).toHaveText(String(counts[c] ?? 0));
  }

  const shoes = page.waitForRequest((r) => r.url().includes('/api/items?') && r.url().includes('category=Shoes'));
  await page.locator('[data-category="Shoes"]').click();
  await shoes;
  await page.locator('[data-buy-browse="ready"]').waitFor();
  expect(await rowIds(page)).toEqual((await apiIds(api, 'category=Shoes&sortBy=newest&limit=50')).ids);

  const cheapest = page.waitForRequest((r) => r.url().includes('sortBy=price_asc'));
  await page.locator('[data-sort="price_asc"]').click();
  await cheapest;
  await page.locator('[data-buy-browse="ready"]').waitFor();
  expect(await rowIds(page)).toEqual((await apiIds(api, 'category=Shoes&sortBy=price_asc&limit=50')).ids);
});

test('a row opens its item; Sign out ends the session', async ({ page, buyer, seller, world }) => {
  const item = await world.listItem(seller, { title: `Works browse open ${Date.now()}`, price: 120 });
  await kioskSignIn(page, buyer);
  await page.locator(`[data-item="${item.id}"]`).click();
  await page.waitForURL(`**/buy/item/${item.id}`, { timeout: 15_000 });

  await kioskSignIn(page, buyer);
  await page.getByRole('button', { name: 'Sign out' }).click();
  await page.waitForURL('**/welcome', { timeout: 15_000 });
  await page.locator('[data-welcome-ready]').waitFor({ timeout: 20_000 });
  await expect.poll(async () => (await page.request.post('/api/auth/refresh')).status(), { timeout: 10_000 }).not.toBe(200);
});

test('the listings failing: said so, and Try again recovers', async ({ page, buyer }) => {
  let fail = true;
  await page.route((u) => u.pathname === '/api/items', (r) => (fail ? r.fulfill({ status: 500, json: { message: 'Internal server error' } }) : r.continue()));
  await kioskSignIn(page, buyer);
  await expect(page.locator('[data-bb-state="error"]')).toBeVisible({ timeout: 20_000 });
  fail = false;
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.locator('[data-buy-browse="ready"]')).toBeVisible({ timeout: 20_000 });
});
