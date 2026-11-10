import type { Page } from '@playwright/test';
import { db, expect, loginUI, purgeUsers, register, test } from '../_works';
import { withPhotos } from '../../_listing-media';

/**
 * pages/shop-item-id works check, against the real local API and DB (design/references/pages/shop-item-id/NOTES.md).
 * 1 the page shows the API's item (title, total, locker, seller) and a signed-out visitor is sent to log in with ?next=;
 * 2 an unknown id is the not-found state; 3 a buyer without enough balance gets "Top up" and the plan says how much is missing;
 * 4 the seller sees "This is your listing"; 5 buying pays from the wallet, creates the order row with a 6-character code and
 * lands on /history; 6 a purchase refused by the API (the item was bought meanwhile) is said inside the dialog and nothing is
 * charged; 7 saving writes the wishlist row.
 */

test.describe.configure({ mode: 'serial', timeout: 180_000 });

const ITEM = (id: string) => (process.env.ITEM_BASE ?? '/harness/pages/shop-item-id?id=') + id;
const ready = (page: Page, state = 'ready') => expect(page.locator('[data-item-ready]')).toHaveAttribute('data-item-ready', state, { timeout: 30_000 });
const total = (i: any) => Number(i.displayPrice ?? i.price);

test.describe('item detail', () => {
  test("shows the API's item; signed out the buy button goes to log in", async ({ page, api }) => {
    const { items } = await (await api.get('/api/items?limit=1')).json();
    const real = (await (await api.get(`/api/items/${items[0].id}`)).json()).item;
    await page.goto(ITEM(real.id), { waitUntil: 'load', timeout: 60_000 });
    await ready(page);
    await expect(page.locator('[data-item-title]')).toHaveText(real.title);
    await expect(page.locator('[data-price-total]').first()).toHaveAttribute('data-amount', total(real).toFixed(2));
    await expect(page.locator('[data-fact-locker]')).toHaveText(real.slotId ?? 'Not assigned');
    await expect(page.locator('[data-item-seller]')).toContainText(real.seller.fullName);
    const buy = page.locator('[data-item-buy="login"]');
    await expect(buy).toBeVisible();
    expect(await buy.getAttribute('href')).toContain('/auth/login?next=');
    expect(await page.locator('main').innerText()).not.toMatch(/verified/i);
  });

  test('E11.3: the gallery shows the listing photos in their order, and the buyer moves through them', async ({ page, seller, world }) => {
    const item = (await world.listItem(seller, { title: 'Works gallery item', price: 120 })) as any;
    expect(item.imageUrls).toHaveLength(3);
    await page.goto(ITEM(item.id), { waitUntil: 'load', timeout: 60_000 });
    await ready(page);
    const g = page.locator('[data-item-gallery] .media-gallery');
    await expect(g).toHaveAttribute('data-gallery-slides', '3');
    for (const [i, url] of (item.imageUrls as string[]).entries()) {
      await expect(g.locator(`[data-gallery-slide="${i}"] img`)).toHaveAttribute('src', url);
    }
    await g.locator('[data-gallery-next]').click();
    await expect(g).toHaveAttribute('data-gallery-current', '1');
    await expect(g.locator('[data-gallery-slide="1"] [data-photo-state="loaded"]')).toBeVisible();
    await g.locator('[data-gallery-thumb="2"]').click();
    await expect(g.locator('[data-gallery-count]')).toHaveText('3 / 3');
  });

  test('an unknown id is the not-found state', async ({ page }) => {
    await page.goto(ITEM('no-such-item-id'), { waitUntil: 'load', timeout: 60_000 });
    await ready(page, 'notfound');
    await expect(page.locator('[data-item-state="notfound"]')).toBeVisible();
  });

  test('a buyer without enough balance is sent to top up, and the plan says how much is missing', async ({ page, buyer, seller, world }) => {
    const item = await world.listItem(seller, { title: 'Works item poor', price: 140 });
    await loginUI(page, buyer);
    await page.goto(ITEM(item.id), { waitUntil: 'load', timeout: 60_000 });
    await ready(page);
    await expect(page.locator('[data-item-buy="topup"]')).toBeVisible({ timeout: 15_000 });
    await expect(page.locator('[data-item-buy="buy"]')).toHaveCount(0);
    expect(await page.locator('[data-item-plan]').innerText()).toMatch(/you need/i);
  });

  test("the seller sees 'This is your listing'", async ({ page, seller, world }) => {
    const item = await world.listItem(seller, { title: 'Works item own', price: 140 });
    await loginUI(page, seller);
    await page.goto(ITEM(item.id), { waitUntil: 'load', timeout: 60_000 });
    await ready(page);
    await expect(page.locator('[data-item-buy="own"]')).toBeDisabled({ timeout: 15_000 });
  });

  test('buying pays from the wallet, creates the order and lands on history', async ({ page, api, buyer, seller, world }) => {
    const item = await world.listItem(seller, { title: 'Works item buy', price: 140 });
    await world.fund(buyer, 300);
    const before = await world.balance(buyer);
    const real = (await (await api.get(`/api/items/${item.id}`, { headers: buyer.headers })).json()).item;
    await loginUI(page, buyer);
    await page.goto(ITEM(item.id), { waitUntil: 'load', timeout: 60_000 });
    await ready(page);
    await page.locator('[data-item-buy="buy"]').click();
    const dialog = page.locator('[data-item-confirm]');
    await expect(dialog).toBeVisible();
    await expect(dialog.locator('[data-row="total"]')).toContainText(total(real).toLocaleString('en-PH', { minimumFractionDigits: 2 }));
    await dialog.locator('[data-modal-confirm]').click();
    await page.waitForURL(/\/history/, { timeout: 30_000 });
    const order = await db().order.findFirst({ where: { itemId: item.id, buyerId: buyer.id } });
    expect(order, 'an order row exists').toBeTruthy();
    expect(order.personalCode).toMatch(/^[A-Z0-9]{6}$/);
    expect(Number(order.amount)).toBeCloseTo(total(real), 2);
    expect(await world.balance(buyer)).toBeCloseTo(before - total(real), 2);
  });

  test('a purchase the API refuses is said inside the dialog and nothing is charged', async ({ page, api, buyer, seller, world }) => {
    const created: string[] = [];
    const item = await world.listItem(seller, { title: 'Works item race', price: 140 });
    await world.fund(buyer, 300);
    const before = await world.balance(buyer);
    await loginUI(page, buyer);
    await page.goto(ITEM(item.id), { waitUntil: 'load', timeout: 60_000 });
    await ready(page);
    await page.locator('[data-item-buy="buy"]').click();
    // someone else buys it while the dialog is open
    const rival = await register(api, 'BUYER', created);
    try {
      await world.fund(rival, 300);
      await world.buy(rival, item.id);
      await page.locator('[data-item-confirm] [data-modal-confirm]').click();
      await expect(page.locator('[data-item-confirm] .modal-notice')).toBeVisible({ timeout: 15_000 });
      await expect(page.locator('[data-item-confirm]')).toBeVisible();
      expect(await world.balance(buyer)).toBeCloseTo(before, 2);
      expect(await db().order.count({ where: { itemId: item.id, buyerId: buyer.id } })).toBe(0);
    } finally {
      await purgeUsers(created);
    }
  });

  test('saving writes the wishlist row', async ({ page, api, buyer, seller, world }) => {
    const item = await world.listItem(seller, { title: 'Works item save', price: 140 });
    await loginUI(page, buyer);
    await page.goto(ITEM(item.id), { waitUntil: 'load', timeout: 60_000 });
    await ready(page);
    const heart = page.locator('[data-item-id] [data-card-save]');
    await expect(heart).toHaveAttribute('data-card-save', 'not-saved', { timeout: 15_000 });
    await heart.click();
    await expect(heart).toHaveAttribute('data-card-save', 'saved', { timeout: 15_000 });
    const now = (await (await api.get(`/api/items/${item.id}`, { headers: buyer.headers })).json()).item;
    expect(now.isSaved).toBe(true);
    expect(await db().wishlist.count({ where: { itemId: item.id, userId: buyer.id } })).toBe(1);
  });

  test('E5.3: a stocked listing says how many are left and buys a quantity', async ({ page, api, buyer, seller, world }) => {
    const item = await stockedListing(api, world, seller, 5, 'Works stocked packs');
    await world.fund(buyer, 1000);
    await loginUI(page, buyer);
    await page.goto(ITEM(item.id), { waitUntil: 'load', timeout: 60_000 });
    await ready(page);
    await expect(page.locator('[data-item-stock]')).toHaveText('5 in stock');
    await page.locator('[data-item-buy="buy"]').click();
    await page.locator('[data-item-qty-more]').click();
    await expect(page.locator('[data-item-qty]')).toHaveAttribute('data-item-qty', '2');
    await expect(page.locator('[data-item-qty-total]')).toBeVisible();
    await page.locator('[data-item-confirm]').getByRole('button', { name: /^Pay/ }).click();
    await page.waitForURL(/\/history/, { timeout: 30_000 });
    const order = await db().order.findFirstOrThrow({ where: { itemId: item.id, buyerId: buyer.id } });
    expect(order.quantity).toBe(2);
    expect((await db().item.findUniqueOrThrow({ where: { id: item.id } })).stock).toBe(3);
  });
});

/** Phase 5E E5: a stocked listing (N identical units in one locker), live. */
async function stockedListing(api: any, world: any, seller: any, stock: number, title: string, price = 100) {
  const plans = (await (await api.get('/api/lockers/plans')).json()).plans as { id: string; price: string }[];
  const plan = plans.sort((a, b) => Number(a.price) - Number(b.price))[0];
  await world.fund(seller, Number(plan.price));
  const res = await api.post('/api/items', {
    headers: seller.headers,
    multipart: withPhotos({ data: JSON.stringify({ title, category: 'Tech', condition: 'NEW', price, description: 'Identical units in one locker (works spec).', subscriptionPlanId: plan.id, stock }) }),
  });
  expect(res.status(), await res.text()).toBe(201);
  const item = (await res.json()).item;
  await api.patch(`/api/items/${item.id}/activate`, { headers: await world.asAdmin() });
  return item as { id: string };
}
