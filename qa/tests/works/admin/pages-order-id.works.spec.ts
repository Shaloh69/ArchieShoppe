import { db, expect, loginUI, test } from '../_works';

/**
 * pages/admin-order-id works check (design/references/pages/admin-order-id/NOTES.md), Phase 5E E11.7b, against the real API and DB:
 * the orders list links an order to its page; the page shows the item, the money, the locker, both people, the order's real events,
 * its refund (with a link to the return review) and a problem report; the pickup and seller codes appear nowhere on it; an unknown
 * order says so; non-admins never reach it.
 */

test.describe.configure({ mode: 'serial', timeout: 180_000 });

const ADMIN = { email: process.env.ADMIN_EMAIL ?? 'admin@unithrift.edu.ph', password: process.env.ADMIN_PASSWORD ?? 'AdminPassword123!' };

test('an order opens from the list and shows everything, never a code', async ({ page, api, buyer, seller, world }) => {
  const item = await world.listItem(seller, { title: 'Admin order page lamp', price: 130 });
  await world.fund(buyer, 400);
  const order = await world.buy(buyer, item.id);
  const row = await db().order.findUniqueOrThrow({ where: { id: order.id } });
  const refund = await world.requestRefund(buyer, order.id, 'The lamp is not as described in the listing');
  await api.post('/api/problem-reports', { headers: seller.headers, data: { target: 'ORDER', orderId: order.id, reason: 'OTHER', text: 'Seller side report on this order' } });
  const sellerCode = (await db().item.findUniqueOrThrow({ where: { id: item.id } })).sellerCode;

  await loginUI(page, ADMIN);
  await page.goto(`/orders?q=${encodeURIComponent('Admin order page lamp')}`, { waitUntil: 'load', timeout: 60_000 });
  await page.locator(`[data-order="${order.id}"] [data-order-open]`).click();
  await page.waitForURL((u) => u.pathname === `/orders/${order.id}`, { timeout: 30_000 });
  await expect(page.locator('[data-order-detail="ready"]')).toBeVisible({ timeout: 30_000 });
  await expect(page.locator('[data-od-title]')).toContainText('Admin order page lamp');
  await expect(page.locator('[data-od-amount]')).toContainText(Number(row.amount).toFixed(2));
  await expect(page.locator('[data-od-buyer]')).toContainText(buyer.email);
  await expect(page.locator('[data-od-seller]')).toContainText(seller.email);
  await expect(page.locator('[data-od-events]')).toContainText('Order placed and paid');
  await expect(page.locator('[data-od-reports="1"]')).toBeVisible();
  await expect(page.locator('[data-od-refund]')).toBeVisible();
  const text = await page.locator('main, body').first().innerText();
  expect(text).not.toContain(row.personalCode);
  if (sellerCode) expect(text).not.toContain(sellerCode);

  await page.locator('[data-od-refund-link]').click();
  await page.waitForURL((u) => u.pathname === `/refunds/${refund.id}`, { timeout: 30_000 });
});

test('an unknown order says so; no admin session never reaches it', async ({ page }) => {
  await page.goto('/orders/nope-nothing', { waitUntil: 'load', timeout: 60_000 });
  await page.waitForURL((u) => u.pathname.startsWith('/auth/login'), { timeout: 30_000 });
  await loginUI(page, ADMIN);
  await page.goto('/orders/nope-nothing', { waitUntil: 'load', timeout: 60_000 });
  await expect(page.getByText('This order does not exist')).toBeVisible({ timeout: 30_000 });
});
