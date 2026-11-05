import type { Page } from '@playwright/test';
import { expect, loginUI, test } from '../_works';

/**
 * pages/shop-history works check, against the real local API and DB (design/references/pages/shop-history/NOTES.md).
 * 1 signed out: the log-in gate; 2 a buyer with no orders sees the empty state; 3 a purchase is listed with its status and its pickup
 * code equal to the API's, and Request a refund goes to the refund form for that order; 4 the seller sees the same order under
 * Sales and the buyer's pickup code is nowhere on the page; 5 the tab is the URL.
 */

test.describe.configure({ mode: 'serial', timeout: 180_000 });

const HISTORY = process.env.HISTORY_PATH ?? '/harness/pages/shop-history';
const ready = (page: Page, state = 'ready') => expect(page.locator('[data-orders-ready]')).toHaveAttribute('data-orders-ready', state, { timeout: 30_000 });

test.describe('orders', () => {
  test('signed out shows the log-in gate', async ({ page }) => {
    await page.goto(HISTORY, { waitUntil: 'load', timeout: 60_000 });
    await ready(page, 'signed-out');
  });

  test('a buyer with no orders sees the empty state', async ({ page, buyer }) => {
    await loginUI(page, buyer);
    await page.goto(HISTORY, { waitUntil: 'load', timeout: 60_000 });
    await ready(page);
    await expect(page.locator('[data-orders-state="empty"]')).toBeVisible();
  });

  test("a purchase shows its status and the API's pickup code; Request a refund goes to the form", async ({ page, api, buyer, seller, world }) => {
    const item = await world.listItem(seller, { title: 'Works history item', price: 140 });
    await world.fund(buyer, 300);
    const order = await world.buy(buyer, item.id);
    const real = (await (await api.get(`/api/orders/${order.id}`, { headers: buyer.headers })).json()).order;
    await loginUI(page, buyer);
    await page.goto(HISTORY, { waitUntil: 'load', timeout: 60_000 });
    await ready(page);
    const card = page.locator(`[data-order="${order.id}"]`);
    await expect(card).toHaveAttribute('data-status', 'HELD');
    await expect(card.locator('[data-code-text]').first()).toHaveText(real.personalCode);
    await card.locator('[data-order-refund]').click();
    await expect(page).toHaveURL(new RegExp(`/refunds/new\\?orderId=${order.id}`));
  });

  test("the seller sees it under Sales and never the buyer's code", async ({ page, api, buyer, seller, world }) => {
    const item = await world.listItem(seller, { title: 'Works history sale', price: 140 });
    await world.fund(buyer, 300);
    const order = await world.buy(buyer, item.id);
    const real = (await (await api.get(`/api/orders/${order.id}`, { headers: buyer.headers })).json()).order;
    await loginUI(page, seller);
    await page.goto(`${HISTORY}?tab=sales`, { waitUntil: 'load', timeout: 60_000 });
    await ready(page);
    await expect(page.locator(`[data-order="${order.id}"]`)).toBeVisible();
    expect(await page.locator('main').innerText()).not.toContain(real.personalCode);
  });

  test('the tab is the URL', async ({ page, buyer }) => {
    await loginUI(page, buyer);
    await page.goto(HISTORY, { waitUntil: 'load', timeout: 60_000 });
    await ready(page);
    await page.getByRole('tab', { name: /Sales/ }).click();
    await expect(page).toHaveURL(/tab=sales/);
    await page.goBack();
    await expect(page.getByRole('tab', { name: /Purchases/ })).toHaveAttribute('aria-selected', 'true');
  });
});
