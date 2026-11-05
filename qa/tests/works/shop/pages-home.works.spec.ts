import type { Page } from '@playwright/test';
import { expect, loginUI, test } from '../_works';

/**
 * pages/shop-home works check (design/references/pages/shop-home/NOTES.md), against the real local API and DB.
 * 1 the hero search goes to /browse?search=; 2 the category chips, price bands, items listed equal GET /api/items/summary
 * (itself equal to the browse totals, api-audit), the lockers tile equals the EMPTY slots of /api/lockers, the fee tile
 * equals /api/config/platform-fee; 3 the fresh grid is the API's newest 8 in order and a new activated listing comes first;
 * 4 a signed-in buyer is not redirected and sees a real HELD order with its slot and pickup code, linking to /history/<id>;
 * 5 chip / band / See all links carry their filter; 6 with the API failing the error state shows and Try again recovers.
 */

test.describe.configure({ mode: 'serial', timeout: 180_000 });

const HOME = process.env.HOME_PATH ?? '/harness/pages/shop-home';

async function open(page: Page) {
  await page.goto(HOME, { waitUntil: 'load', timeout: 60_000 });
  await expect(page.locator('[data-home-ready]')).toHaveAttribute('data-home-ready', /ready|failed/, { timeout: 30_000 });
}

test.describe('home', () => {
  test('real numbers: summary, lockers, fee; the fresh grid is the API newest', async ({ page, api }) => {
    const summary = await (await api.get('/api/items/summary')).json();
    const { slots } = await (await api.get('/api/lockers')).json();
    const { feePct } = await (await api.get('/api/config/platform-fee')).json();
    const fresh = (await (await api.get('/api/items?sortBy=newest&limit=8')).json()).items.map((i: any) => i.id);
    await open(page);

    for (const c of summary.categories) await expect(page.locator(`[data-home-cat="${c.name}"]`)).toHaveAttribute('data-count', String(c.count));
    await expect(page.locator('[data-home-cat]')).toHaveCount(summary.categories.length);
    for (const b of summary.priceBuckets) await expect(page.locator(`[data-home-band="${b.max}"]`)).toHaveAttribute('data-count', String(b.count));
    await expect(page.locator('[data-home-stat="items"]')).toContainText(String(summary.total));
    const free = slots.filter((s: any) => s.status === 'EMPTY').length;
    await expect(page.locator('[data-home-lockers]')).toHaveAttribute('data-home-lockers', String(free));
    await expect(page.locator('[data-home-stat="lockers"]')).toContainText(`${free}/${slots.length}`);
    await expect(page.locator('[data-home-stat="fee"]')).toContainText(`${feePct}%`);
    await expect(page.locator('[data-home-fresh] [data-stagger-item]')).toHaveCount(fresh.length);
    expect(await page.locator('[data-home-fresh] [data-stagger-item]').evaluateAll((els) => els.map((e) => e.getAttribute('data-stagger-item')))).toEqual(fresh);
    expect(await page.locator('main').innerText()).not.toMatch(/verified/i);
  });

  test('search, chips, bands and See all go to browse with their filter', async ({ page }) => {
    await open(page);
    const cat = page.locator('[data-home-cat]').first();
    const name = await cat.getAttribute('data-home-cat');
    await expect(cat).toHaveAttribute('href', `/browse?category=${encodeURIComponent(name!)}`);
    await expect(page.locator('[data-home-band="300"]')).toHaveAttribute('href', '/browse?maxPrice=300');
    await expect(page.locator('[data-home-see-all]')).toHaveAttribute('href', '/browse?sort=newest');
    await page.locator('[data-home-search] input').fill('desk lamp');
    await page.locator('[data-home-search-submit]').click();
    await expect(page).toHaveURL(/\/browse\?search=desk%20lamp$/, { timeout: 30_000 });
  });

  test('a new activated listing comes first; a signed-in buyer stays and sees the order on hold', async ({ page, api, buyer, seller, world }) => {
    await world.fund(buyer, 1000);
    const item = await world.listItem(seller, { title: 'Home spec item', price: 180, category: 'Accessories' });
    await open(page);
    await expect(page.locator('[data-home-fresh] [data-stagger-item]').first()).toHaveAttribute('data-stagger-item', item.id);

    const order: any = await world.buy(buyer, item.id);
    const mine = (await (await api.get('/api/orders/my/purchases', { headers: buyer.headers })).json()).orders.find((o: any) => o.id === order.id);
    expect(mine.status).toBe('HELD');
    await loginUI(page, buyer);
    await open(page);
    await expect(page).toHaveURL(new RegExp(`${HOME.replace(/[/]/g, '\\/')}$`)); // no redirect to /browse
    const row = page.locator(`[data-home-held-order="${order.id}"]`);
    await expect(row).toBeVisible({ timeout: 15_000 });
    await expect(row).toHaveAttribute('href', `/history/${order.id}`);
    await expect(row).toContainText(`Locker ${mine.slotId}`);
    expect((await row.locator('[data-code-text]').innerText()).replace(/\s/g, '')).toBe(mine.personalCode);
  });

  test('the API failing shows the error state; Try again recovers', async ({ page }) => {
    let fail = true;
    await page.route(/\/api\/items\/summary/, (r) => (fail ? r.fulfill({ status: 500, json: { message: 'Internal server error' } }) : r.continue()));
    await open(page);
    await expect(page.locator('[data-home-error]')).toBeVisible();
    await expect(page.locator('[data-home-search] input')).toBeEnabled(); // the hero still works
    fail = false;
    await page.locator('[data-home-error]').getByRole('button', { name: 'Try again' }).click();
    await expect(page.locator('[data-home-ready]')).toHaveAttribute('data-home-ready', 'ready', { timeout: 15_000 });
    await expect(page.locator('[data-home-fresh]')).toBeVisible();
  });
});
