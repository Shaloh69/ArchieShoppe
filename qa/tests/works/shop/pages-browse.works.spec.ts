import type { Page } from '@playwright/test';
import { expect, test } from '../_works';

/**
 * pages/shop-browse works check, against the real local API and DB (design/references/pages/shop-browse/NOTES.md).
 * 1 the list is the API's first page, in order, with the API's total and the category tiles' counts; 2 a category tile sets the URL
 * and the list equals the API's filtered list; 3 a search with no match shows the filtered empty state and Clear filters restores
 * everything; 4 Load more appends the next page (pagination answered by a stub of the API's shape) and ends at the total;
 * 5 the API failing shows the error state and Try again recovers; 6 a new listing appears first.
 */

test.describe.configure({ mode: 'serial', timeout: 180_000 });

const BROWSE = process.env.BROWSE_PATH ?? '/harness/pages/shop-browse';

async function open(page: Page, query = '') {
  await page.goto(`${BROWSE}${query}`, { waitUntil: 'load', timeout: 60_000 });
  await expect(page.locator('[data-browse-ready]')).toHaveAttribute('data-browse-ready', /ready|failed/, { timeout: 30_000 });
}
const ids = (page: Page) => page.locator('[data-browse-grid] [data-stagger-item]').evaluateAll((els) => els.map((e) => e.getAttribute('data-stagger-item')));

test.describe('browse', () => {
  test('the list, total and category counts are the API\'s', async ({ page, api }) => {
    const list = await (await api.get('/api/items?limit=12&page=1')).json();
    const summary = await (await api.get('/api/items/summary')).json();
    await open(page);
    expect(await ids(page)).toEqual(list.items.map((i: any) => i.id));
    await expect(page.locator('[data-browse-showing]')).toHaveAttribute('data-browse-showing', `${list.items.length}/${list.total}`);
    for (const c of summary.categories) await expect(page.locator(`[data-browse-cat="${c.name}"]`)).toHaveAttribute('data-count', String(c.count));
    expect(await page.locator('main').innerText()).not.toMatch(/verified/i);
  });

  test('a category tile filters through the URL and equals the API', async ({ page, api }) => {
    const summary = await (await api.get('/api/items/summary')).json();
    const cat = summary.categories[0].name as string;
    const list = await (await api.get(`/api/items?limit=12&page=1&category=${encodeURIComponent(cat)}`)).json();
    await open(page);
    await page.locator(`[data-browse-cat="${cat}"]`).click();
    await expect(page).toHaveURL(new RegExp(`category=${encodeURIComponent(cat)}`));
    await expect(page.locator(`[data-browse-cat="${cat}"]`)).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('[data-browse-showing]')).toHaveAttribute('data-browse-showing', `${list.items.length}/${list.total}`, { timeout: 15_000 });
    expect(await ids(page)).toEqual(list.items.map((i: any) => i.id));
  });

  test('a search with no match shows the filtered empty state; Clear filters restores the list', async ({ page, api }) => {
    const list = await (await api.get('/api/items?limit=12&page=1')).json();
    await open(page, '?search=zzzz-no-such-item');
    await expect(page.locator('[data-browse-empty="filtered"]')).toBeVisible({ timeout: 15_000 });
    await page.locator('[data-browse-empty="filtered"]').getByRole('button', { name: 'Clear filters' }).click();
    await expect(page.locator('[data-browse-grid]')).toBeVisible({ timeout: 15_000 });
    expect(await ids(page)).toEqual(list.items.map((i: any) => i.id));
  });

  test('Load more appends the next page and stops at the total', async ({ page, api }) => {
    const real = (await (await api.get('/api/items?limit=1&page=1')).json()).items[0];
    const make = (n: number) => ({ ...real, id: `stub-${n}`, title: `Stub item ${n}` });
    await page.route(/\/api\/items\?[^/]*page=\d+/, async (route) => {
      const p = Number(new URL(route.request().url()).searchParams.get('page'));
      await route.fulfill({ json: { total: 15, items: Array.from({ length: p === 1 ? 12 : 3 }, (_, i) => make(p === 1 ? i : 12 + i)) } });
    });
    await open(page);
    await expect(page.locator('[data-browse-showing]')).toHaveAttribute('data-browse-showing', '12/15');
    await page.locator('[data-browse-more]').click();
    await expect(page.locator('[data-browse-showing]')).toHaveAttribute('data-browse-showing', '15/15', { timeout: 15_000 });
    await expect(page.locator('[data-browse-more]')).toHaveCount(0);
    expect((await ids(page)).length).toBe(15);
  });

  test('the API failing shows the error state; Try again recovers', async ({ page }) => {
    let fail = true;
    await page.route(/\/api\/items\?[^/]*page=1/, (r) => (fail ? r.fulfill({ status: 500, json: { message: 'Internal server error' } }) : r.continue()));
    await open(page);
    await expect(page.locator('[data-browse-error]')).toBeVisible();
    fail = false;
    await page.locator('[data-browse-error]').getByRole('button', { name: 'Try again' }).click();
    await expect(page.locator('[data-browse-ready]')).toHaveAttribute('data-browse-ready', 'ready', { timeout: 15_000 });
    await expect(page.locator('[data-browse-grid]')).toBeVisible();
  });

  test('a new activated listing comes first', async ({ page, buyer, seller, world }) => {
    const item = await world.listItem(seller, { title: 'Browse spec item', price: 140, category: 'Accessories' });
    await open(page);
    expect((await ids(page))[0]).toBe(item.id);
  });
});
