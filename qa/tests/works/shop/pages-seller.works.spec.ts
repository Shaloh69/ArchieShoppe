import { db, expect, loginUI, test } from '../_works';

/**
 * pages/shop-seller works check (design/references/pages/shop-seller/NOTES.md), 2026-11-14, against the real local API and DB:
 * a seller with a sale sees it, the payout waiting (the item price, not the buyer's total) and their locker; another user's
 * dashboard shows none of it; signed out shows the log-in block.
 */

test.describe.configure({ mode: 'serial', timeout: 180_000 });

const SELLER = process.env.SELLER_PATH ?? '/seller';
const ready = (page: import('@playwright/test').Page, state = 'ready') =>
  expect(page.locator('[data-seller-ready]')).toHaveAttribute('data-seller-ready', state, { timeout: 30_000 });

test('signed out shows the log-in block', async ({ page }) => {
  await page.goto(SELLER, { waitUntil: 'load', timeout: 60_000 });
  await ready(page, 'signed-out');
});

test('a seller sees their sale, the payout waiting and their locker; a buyer sees none of it', async ({ page, buyer, seller, world }) => {
  const item = await world.listItem(seller, { title: 'Seller dashboard sale', price: 150 });
  await world.fund(buyer, 400);
  const order = await world.buy(buyer, item.id);
  const row = await db().order.findUniqueOrThrow({ where: { id: order.id }, include: { item: true } });

  await loginUI(page, seller);
  await page.goto(SELLER, { waitUntil: 'load', timeout: 60_000 });
  await ready(page);
  // The payout waiting is the item price from the DB, never the buyer's total (which carries the service fee).
  await expect(page.locator('[data-stat="pending"]')).toContainText(`₱${Number(row.item.price).toFixed(2)}`);
  expect(Number(row.amount)).toBeGreaterThan(Number(row.item.price));
  await expect(page.locator('[data-stat="waiting"]')).toContainText('1');

  await page.getByRole('tab', { name: /Sales/ }).click();
  const sale = page.locator(`[data-seller-sale="${order.id}"]`);
  await expect(sale).toContainText('Seller dashboard sale');
  await expect(sale).toContainText(`locker ${row.slotId}`);
  await expect(sale).toContainText('Awaiting pickup');

  await page.getByRole('tab', { name: /Lockers/ }).click();
  await expect(page.locator(`[data-seller-locker="${row.slotId}"]`)).toBeVisible();

  await page.getByRole('tab', { name: /Returns and issues/ }).click();
  await expect(page.locator('[data-seller-empty]').first()).toBeVisible();

  // Someone who is not that seller: an empty dashboard, never this sale.
  await page.context().clearCookies();
  await loginUI(page, buyer);
  await page.goto(`${SELLER}?tab=sales`, { waitUntil: 'load', timeout: 60_000 });
  await ready(page);
  await expect(page.locator('[data-seller-state="no-sales"]')).toBeVisible();
  await expect(page.locator(`[data-seller-sale="${order.id}"]`)).toHaveCount(0);
});
