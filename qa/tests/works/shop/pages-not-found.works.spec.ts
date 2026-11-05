import { expect, test } from '../_works';

/**
 * pages/shop-not-found works check, against the real app and API (design/references/pages/shop-not-found/NOTES.md).
 * 1 an unknown URL renders this page with the address that failed; 2 the search goes to /browse?search= and the list is the API's;
 * 3 Browse listings and Go home navigate.
 */

const BAD = process.env.NOTFOUND_PATH ?? '/no-such-page/at-all';

test.describe('not found', () => {
  test('an unknown URL renders the page with its address', async ({ page }) => {
    const res = await page.goto(BAD, { waitUntil: 'load', timeout: 60_000 });
    expect(res?.status()).toBe(404);
    await expect(page.locator('[data-oops="not-found"]')).toBeVisible();
    await expect(page.locator('[data-oops-path]')).toHaveText(BAD);
  });

  test("the search lands in Browse and the list is the API's", async ({ page, api }) => {
    const list = await (await api.get('/api/items?limit=12&page=1&search=lamp')).json();
    await page.goto(BAD, { waitUntil: 'load', timeout: 60_000 });
    await page.getByLabel('Search the shop').fill('lamp');
    await page.locator('[data-oops-search]').click();
    await expect(page).toHaveURL(/\/browse\?search=lamp/);
    await expect(page.locator('[data-browse-ready]')).toHaveAttribute('data-browse-ready', /ready/, { timeout: 30_000 });
    if (list.items.length) await expect(page.locator('[data-browse-showing]')).toHaveAttribute('data-browse-showing', `${list.items.length}/${list.total}`);
  });

  test('Browse listings and Go home navigate', async ({ page }) => {
    await page.goto(BAD, { waitUntil: 'load', timeout: 60_000 });
    await page.locator('[data-oops-browse]').click();
    await expect(page).toHaveURL(/\/browse/);
    await page.goto(BAD, { waitUntil: 'load', timeout: 60_000 });
    await page.locator('[data-oops-home]').click();
    await expect(page).toHaveURL(/\/$/);
  });
});
