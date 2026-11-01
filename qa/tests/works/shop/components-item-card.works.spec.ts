import type { Page } from '@playwright/test';
import { API_URL, db, expect, test, type Account } from '../_works';

/**
 * shop/components/item-card works check (design/references/shop/components/item-card/NOTES.md):
 * the cards are the API's items with the API's price; the heart saves and unsaves the real row and
 * follows the API's answer (also after a reload); a failed save changes nothing and Retry works;
 * signed out the heart signs in and comes back; the tile opens the item.
 *
 * Serial: each test lists an item (a locker slot).
 */

test.describe.configure({ mode: 'serial', timeout: 90_000 });

const PESO = new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP', minimumFractionDigits: 2, maximumFractionDigits: 2 });

async function signIn(page: Page, who: Account) {
  const login = await page.request.post(`${API_URL}/api/auth/login`, { data: { email: who.email, password: who.password } });
  expect(login.status()).toBe(200);
}

const uniq = (what: string) => `Works card ${what} ${Date.now().toString(36)}`;

async function openBrowse(page: Page, search: string) {
  await page.goto(`/harness/components/item-card?live=browse&search=${encodeURIComponent(search)}`, { waitUntil: 'load', timeout: 60_000 });
  const live = page.locator('[data-live-browse]');
  await expect(live).not.toHaveAttribute('data-live-browse', 'loading', { timeout: 20_000 });
  return live;
}

const heartOf = (page: Page, id: string) => page.locator(`[data-card="${id}"] [data-card-save]`);
const rows = (who: Account, itemId: string) => db().wishlist.count({ where: { userId: who.id, itemId } });

test.describe('item card', () => {
  test('the cards are the API items, at the API price', async ({ page, api, seller, world }) => {
    const title = uniq('price');
    const item = await world.listItem(seller, { title, price: 99 });
    const listed = await (await api.get(`/api/items?search=${encodeURIComponent(title)}`)).json();
    expect(listed.total).toBe(1);
    const fromApi = listed.items[0];

    const live = await openBrowse(page, title);
    await expect(live).toHaveAttribute('data-live-browse', '1');
    const card = live.locator(`[data-card="${item.id}"]`);
    await expect(live.locator('[data-card]')).toHaveCount(1);
    await expect(card.locator('[data-card-link]')).toHaveText(title);
    await expect(card.locator('.item-card-meta')).toHaveText(`Good · ${fromApi.category}`);
    await expect(card.locator('[data-price-total]')).toHaveText(PESO.format(fromApi.displayPrice));
    // No photo was uploaded: the category glyph and its words, never a broken image.
    await expect(card.locator('[data-photo-state="none"]')).toBeVisible();
    await expect(card.locator('[data-card-saved]')).toHaveCount(0);
  });

  test('the heart saves and unsaves the real row, and a reload agrees', async ({ page, buyer, seller, world }) => {
    const title = uniq('save');
    const item = await world.listItem(seller, { title });
    await signIn(page, buyer);
    await openBrowse(page, title);
    const heart = heartOf(page, item.id);
    await expect(heart).toHaveAttribute('aria-pressed', 'false');

    await heart.click();
    await expect(heart).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator(`[data-card="${item.id}"] [data-card-saved]`)).toHaveText(' · 1 saved');
    await expect(page.locator('[data-toaster] .toast-title', { hasText: /^Saved$/ })).toBeVisible();
    expect(await rows(buyer, item.id)).toBe(1);

    await page.reload({ waitUntil: 'load' });
    await expect(heartOf(page, item.id)).toHaveAttribute('aria-pressed', 'true', { timeout: 20_000 });

    await heartOf(page, item.id).click();
    await expect(heartOf(page, item.id)).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator(`[data-card="${item.id}"] [data-card-saved]`)).toHaveCount(0);
    expect(await rows(buyer, item.id)).toBe(0);
  });

  test("a failed save changes nothing, and Retry saves", async ({ page, buyer, seller, world }) => {
    const title = uniq('retry');
    const item = await world.listItem(seller, { title });
    await signIn(page, buyer);
    await openBrowse(page, title);
    const heart = heartOf(page, item.id);

    await page.route('**/api/wishlist/**', (route) => (route.request().method() === 'POST' ? route.abort('internetdisconnected') : route.continue()));
    await heart.click();
    const failed = page.locator('[data-toaster] .toast[data-tone="error"]');
    await expect(failed.locator('.toast-title')).toHaveText("Couldn't save");
    await expect(heart).toHaveAttribute('aria-pressed', 'false');
    await expect(heart).toBeEnabled();
    expect(await rows(buyer, item.id)).toBe(0);

    await page.unroute('**/api/wishlist/**');
    await failed.locator('[data-toast-action]').click();
    await expect(heart).toHaveAttribute('aria-pressed', 'true');
    expect(await rows(buyer, item.id)).toBe(1);
  });

  test('signed out, the heart signs in and comes back; nothing is saved', async ({ page, buyer, seller, world }) => {
    const title = uniq('signed-out');
    const item = await world.listItem(seller, { title });
    const posts: string[] = [];
    page.on('request', (r) => {
      if (r.method() === 'POST' && r.url().includes('/api/wishlist/')) posts.push(r.url());
    });
    await openBrowse(page, title);
    const heart = heartOf(page, item.id);
    await expect(heart).toHaveAttribute('data-card-save', 'signed-out');
    await expect(heart).toHaveAttribute('href', /^\/auth\/login\?next=%2Fharness%2Fcomponents%2Fitem-card/);

    await heart.click();
    await page.waitForURL(/\/auth\/login\?next=/);
    await page.locator('input[type="email"], input[name="email"]').first().fill(buyer.email);
    await page.locator('input[type="password"]').first().fill(buyer.password);
    await page.locator('button[type="submit"]').first().click();
    await page.waitForURL(/\/harness\/components\/item-card\?live=browse/, { timeout: 30_000 });
    await expect(heartOf(page, item.id)).toHaveAttribute('aria-pressed', 'false', { timeout: 20_000 });
    expect(posts).toHaveLength(0);
    expect(await rows(buyer, item.id)).toBe(0);

    // An outside next is never followed.
    await page.context().clearCookies();
    await page.goto('/auth/login?next=%2F%2Fevil.example', { waitUntil: 'load' });
    await page.locator('input[type="email"], input[name="email"]').first().fill(buyer.email);
    await page.locator('input[type="password"]').first().fill(buyer.password);
    await page.locator('button[type="submit"]').first().click();
    await page.waitForURL(/\/browse/, { timeout: 30_000 });
    expect(new URL(page.url()).host).toBe('localhost:3000');
  });

  test('the tile opens the item; the link comes before its heart', async ({ page, seller, world }) => {
    const title = uniq('open');
    const item = await world.listItem(seller, { title });
    await openBrowse(page, title);
    const card = page.locator(`[data-card="${item.id}"]`);

    // A click on the photo, away from the heart, opens the item.
    const box = (await card.locator('.item-card-photo').boundingBox())!;
    await page.mouse.click(box.x + box.width / 2, box.y + box.height * 0.7);
    await page.waitForURL(new RegExp(`/item/${item.id}$`));

    await openBrowse(page, title);
    const link = page.locator(`[data-card="${item.id}"] [data-card-link]`);
    await link.focus();
    await page.keyboard.press('Tab');
    await expect(heartOf(page, item.id)).toBeFocused();
    await link.focus();
    await page.keyboard.press('Enter');
    await page.waitForURL(new RegExp(`/item/${item.id}$`));
  });
});
