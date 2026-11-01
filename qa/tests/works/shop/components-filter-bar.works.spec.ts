import type { APIRequestContext, Page } from '@playwright/test';
import { API_URL, db, expect, makeWorld, purgeUsers, register, test } from '../_works';

/**
 * shop/components/filter-bar works check (design/references/shop/components/filter-bar/NOTES.md):
 * search and each filter send exactly their parameter and the cards and count are the API's answer;
 * the URL holds the filters (reload, back/forward, a fresh open); a bad price is refused before any
 * request; Escape and an outside click change nothing; Clear all; the keyboard path.
 *
 * Three throwaway items, listed once for the file and titled with one run id so search scopes them:
 * Tech ₱99 Like new, Tech ₱450 Good, Clothing ₱200 Good. Serial: they hold locker slots.
 *
 * The local DB has two free slots (S-01 and S-05 are held by other suites' leftovers, not ours to
 * delete), and every API listing takes one: the first two are listed through the real path, the
 * third is an ACTIVE row with no slot written to the local DB for the same throwaway seller. Browse
 * reads only status, so it is the same item to this check; purgeUsers removes all three.
 */

test.describe.configure({ mode: 'serial', timeout: 90_000 });

const RUN = `fbrun${Date.now().toString(36)}`;
const created: string[] = [];
let api: APIRequestContext;
const ids: Record<'cheap' | 'dear' | 'shirt', string> = { cheap: '', dear: '', shirt: '' };

test.beforeAll(async ({ playwright }) => {
  test.setTimeout(120_000);
  api = await playwright.request.newContext({ baseURL: API_URL });
  const seller = await register(api, 'SELLER', created);
  const world = makeWorld(api);
  ids.cheap = (await world.listItem(seller, { title: `Filter ${RUN} calculator`, price: 99, category: 'Tech', condition: 'LIKE_NEW' })).id;
  ids.dear = (await world.listItem(seller, { title: `Filter ${RUN} headphones`, price: 450, category: 'Tech' })).id;
  const shirt = await db().item.create({
    data: {
      title: `Filter ${RUN} shirt`,
      description: 'Created by a Phase 5D works spec; deleted at teardown.',
      price: 200,
      category: 'Clothing',
      condition: 'GOOD',
      status: 'ACTIVE',
      sellerId: seller.id,
    },
  });
  ids.shirt = shirt.id;
});

test.afterAll(async () => {
  await purgeUsers(created);
  await api?.dispose();
});

/** Every GET /api/items the page makes, as its query. */
function watchBrowse(page: Page) {
  const seen: URLSearchParams[] = [];
  page.on('request', (r) => {
    const u = new URL(r.url());
    if (r.method() === 'GET' && u.port === new URL(API_URL).port && u.pathname === '/api/items') seen.push(u.searchParams);
  });
  return seen;
}

const live = (page: Page) => page.locator('[data-live-browse]');

async function open(page: Page, query = `search=${RUN}`) {
  await page.goto(`/harness/components/filter-bar?live=browse${query ? `&${query}` : ''}`, { waitUntil: 'load', timeout: 60_000 });
  await expect(live(page)).not.toHaveAttribute('data-live-browse', /loading/, { timeout: 20_000 });
}

/** The page's cards and count equal GET /api/items with this query (limit as the page asks). */
async function expectApi(page: Page, query: Record<string, string>) {
  const answer = await (await api.get(`/api/items?${new URLSearchParams({ limit: '24', ...query })}`)).json();
  await expect(live(page)).toHaveAttribute('data-live-browse', String(answer.total), { timeout: 20_000 });
  const shown = await page.locator('[data-live-cards] [data-card]').evaluateAll((els) => els.map((e) => e.getAttribute('data-card')));
  expect(shown).toEqual(answer.items.map((i: { id: string }) => i.id));
  return answer;
}

const pill = (page: Page, kind: string) => page.locator(`[data-filter-pill="${kind}"]`);
const panel = (page: Page) => page.locator('[data-filter-panel]');

async function choose(page: Page, kind: string, option: string) {
  await pill(page, kind).click();
  await panel(page).getByRole('radio', { name: option, exact: true }).check();
  await panel(page).getByRole('button', { name: 'Apply' }).click();
  await expect(panel(page)).toHaveCount(0);
}

const lastQuery = (seen: URLSearchParams[]) => Object.fromEntries([...seen[seen.length - 1].entries()]);

test.describe('filter bar', () => {
  test('search narrows to the API answer; clearing restores the whole list', async ({ page }) => {
    const all = (await (await api.get('/api/items')).json()).total;
    const seen = watchBrowse(page);
    await open(page, '');
    await expectApi(page, {});
    const search = page.locator('input[data-filter-search]');
    await search.fill(RUN);
    await expectApi(page, { search: RUN });
    await expect(live(page)).toHaveAttribute('data-live-browse', '3');
    expect(lastQuery(seen)).toEqual({ limit: '24', search: RUN });
    await expect(page.locator('[data-filter-count]')).toHaveText('3 items');
    expect(new URL(page.url()).searchParams.get('search')).toBe(RUN);

    await page.getByRole('button', { name: 'Clear search' }).click();
    await expect(live(page)).toHaveAttribute('data-live-browse', String(all), { timeout: 20_000 });
    expect(lastQuery(seen)).toEqual({ limit: '24' });
    expect(new URL(page.url()).searchParams.has('search')).toBe(false);
  });

  test('category, condition, price and sort each send their parameter and show the API answer', async ({ page }) => {
    const seen = watchBrowse(page);
    await open(page);

    await choose(page, 'category', 'Tech');
    expect(lastQuery(seen)).toEqual({ limit: '24', search: RUN, category: 'Tech' });
    await expectApi(page, { search: RUN, category: 'Tech' });
    await expect(live(page)).toHaveAttribute('data-live-browse', '2');
    await expect(pill(page, 'category')).toHaveAttribute('data-applied', '');
    await expect(pill(page, 'category')).toContainText('Tech');

    await choose(page, 'condition', 'Like new');
    expect(lastQuery(seen)).toEqual({ limit: '24', search: RUN, category: 'Tech', condition: 'LIKE_NEW' });
    await expectApi(page, { search: RUN, category: 'Tech', condition: 'LIKE_NEW' });
    await expect(page.locator('[data-filter-count]')).toHaveText('1 item');
    await expect(page.locator(`[data-card="${ids.cheap}"]`)).toBeVisible();

    await page.locator('[data-filter-clear-all]').click();
    await pill(page, 'price').click();
    await panel(page).getByLabel('Lowest').fill('100');
    await panel(page).getByLabel('Highest').fill('300');
    await panel(page).getByRole('button', { name: 'Apply' }).click();
    expect(lastQuery(seen)).toEqual({ limit: '24', search: RUN, minPrice: '100', maxPrice: '300' });
    await expectApi(page, { search: RUN, minPrice: '100', maxPrice: '300' });
    await expect(page.locator(`[data-card="${ids.shirt}"]`)).toBeVisible();
    await expect(pill(page, 'price')).toContainText('₱100 – ₱300');

    await page.locator('[data-filter-clear-all]').click();
    await choose(page, 'sort', 'Price: low to high');
    expect(lastQuery(seen)).toEqual({ limit: '24', search: RUN, sortBy: 'price_asc' });
    const sorted = await expectApi(page, { search: RUN, sortBy: 'price_asc' });
    expect(sorted.items.map((i: { id: string }) => i.id)).toEqual([ids.cheap, ids.shirt, ids.dear]);
    const prices = sorted.items.map((i: { displayPrice: number }) => i.displayPrice);
    expect([...prices].sort((a, b) => a - b)).toEqual(prices);
    await expect(pill(page, 'sort')).toHaveText(/Sort: Price: low to high/);
  });

  test('the URL holds the filters: reload, back and forward, a fresh open', async ({ page, context }) => {
    await open(page);
    await choose(page, 'category', 'Tech');
    await expect(live(page)).toHaveAttribute('data-live-browse', '2', { timeout: 20_000 });
    expect(new URL(page.url()).searchParams.get('category')).toBe('Tech');

    await page.reload({ waitUntil: 'load' });
    await expect(live(page)).toHaveAttribute('data-live-browse', '2', { timeout: 20_000 });
    await expect(pill(page, 'category')).toHaveAttribute('data-applied', '');

    await page.goBack();
    await expect(live(page)).toHaveAttribute('data-live-browse', '3', { timeout: 20_000 });
    await expect(pill(page, 'category')).not.toHaveAttribute('data-applied', '');
    await page.goForward();
    await expect(live(page)).toHaveAttribute('data-live-browse', '2', { timeout: 20_000 });
    await expect(pill(page, 'category')).toContainText('Tech');

    const fresh = await context.newPage();
    await fresh.goto(page.url(), { waitUntil: 'load', timeout: 60_000 });
    await expectApi(fresh, { search: RUN, category: 'Tech' });
    await expect(pill(fresh, 'category')).toHaveAttribute('data-applied', '');
    await fresh.close();
  });

  test('a bad price is refused before any request; Escape and a click outside change nothing', async ({ page }) => {
    await open(page);
    const seen = watchBrowse(page);
    const before = page.url();

    await pill(page, 'price').click();
    await panel(page).getByLabel('Lowest').fill('500');
    await panel(page).getByLabel('Highest').fill('100');
    await panel(page).getByRole('button', { name: 'Apply' }).click();
    await expect(panel(page).locator('[data-field-error]')).toHaveText(/The lowest price is above the highest/);
    await expect(panel(page).getByLabel('Highest')).toBeFocused();

    await panel(page).getByLabel('Lowest').fill('abc');
    await panel(page).getByRole('button', { name: 'Apply' }).click();
    await expect(panel(page).locator('[data-field-error]').first()).toHaveText(/Enter a price in pesos/);
    expect(seen).toHaveLength(0);

    await page.keyboard.press('Escape');
    await expect(panel(page)).toHaveCount(0);
    await expect(pill(page, 'price')).toBeFocused();
    expect(page.url()).toBe(before);

    await pill(page, 'category').click();
    await panel(page).getByRole('radio', { name: 'Clothing' }).check();
    await page.locator('h1').click();
    await expect(panel(page)).toHaveCount(0);
    expect(page.url()).toBe(before);
    expect(seen).toHaveLength(0);
    await expect(live(page)).toHaveAttribute('data-live-browse', '3');
  });

  test('Clear all empties the filters and keeps the search', async ({ page }) => {
    await open(page, `search=${RUN}&category=Tech&condition=LIKE_NEW&sortBy=price_desc`);
    await expect(live(page)).toHaveAttribute('data-live-browse', '1');
    await page.locator('[data-filter-clear-all]').click();
    await expect(live(page)).toHaveAttribute('data-live-browse', '3', { timeout: 20_000 });
    const q = new URL(page.url()).searchParams;
    expect([...q.keys()].sort()).toEqual(['live', 'search']);
    await expect(page.locator('[data-filter-row] [data-applied]')).toHaveCount(0);
    await expect(page.locator('[data-filter-clear-all]')).toHaveCount(0);
  });

  test('keyboard: search, then the pills; Enter opens, arrows choose, Enter applies, focus returns', async ({ page }) => {
    await open(page);
    await page.locator('input[data-filter-search]').focus();
    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: 'Clear search' })).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(pill(page, 'category')).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(panel(page).getByRole('radio', { name: 'Any category' })).toBeFocused();
    for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowDown');
    await expect(panel(page).getByRole('radio', { name: 'Tech' })).toBeChecked();
    await page.keyboard.press('Enter');
    await expect(panel(page)).toHaveCount(0);
    await expect(live(page)).toHaveAttribute('data-live-browse', '2', { timeout: 20_000 });
    await expect(pill(page, 'category')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(pill(page, 'condition')).toBeFocused();
  });
});
