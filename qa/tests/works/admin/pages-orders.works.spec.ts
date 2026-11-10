import { db, expect, loginUI, test } from '../_works';

/**
 * pages/admin-orders works check (design/references/pages/admin-orders/NOTES.md), Phase 5E E11.7a, against the real API and DB:
 * two real orders by throwaway accounts are found by the item, the buyer and the order number; the status chips filter and
 * show the API's counts; a completed order moves from Ready for pickup to Completed; the date range and Clear work; a date range
 * the wrong way round is refused before anything is sent; the buyer's pickup code appears NOWHERE on the page (the API row
 * carries it, the page must not render it); non-admins never reach the page.
 */

test.describe.configure({ mode: 'serial', timeout: 180_000 });

const ADMIN = { email: process.env.ADMIN_EMAIL ?? 'admin@unithrift.edu.ph', password: process.env.ADMIN_PASSWORD ?? 'AdminPassword123!' };
const localDay = (offset: number) => {
  const d = new Date(Date.now() + offset * 86_400_000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

test('find, filter and follow real orders; the pickup code is never on the page', async ({ page, api, buyer, seller, world }) => {
  const admin = await world.asAdmin();
  const token = `ordui${Date.now().toString(36)}`;
  const a = await world.listItem(seller, { title: `Desk fan ${token}`, price: 140 });
  const b = await world.listItem(seller, { title: `Kettle ${token}`, price: 95 });
  await world.fund(buyer, 1000);
  const oa = await world.buy(buyer, a.id);
  const ob = await world.buy(buyer, b.id);
  const codes = (await db().order.findMany({ where: { id: { in: [oa.id, ob.id] } }, select: { personalCode: true } })).map((o: any) => o.personalCode);
  expect(codes).toHaveLength(2);

  await loginUI(page, ADMIN);
  await page.goto('/orders', { waitUntil: 'load', timeout: 60_000 });
  await expect(page.locator('[data-orders="ready"]')).toBeVisible({ timeout: 30_000 });

  // Search by the item: exactly these two, newest first, with buyer, seller, locker and amount.
  await page.locator('input[name="q"]').fill(token);
  await page.locator('[data-orders-apply]').click();
  await expect(page).toHaveURL(new RegExp(`q=${token}`));
  await expect(page.locator('[data-orders="ready"] [data-order]')).toHaveCount(2, { timeout: 30_000 });
  await expect(page.locator('[data-order]').first()).toHaveAttribute('data-order', ob.id);
  const rowA = page.locator(`[data-order="${oa.id}"]`);
  await expect(rowA).toContainText(`Desk fan ${token}`);
  await expect(rowA.locator('[data-order-people]')).toContainText('Works Buyer');
  await expect(rowA.locator('[data-order-people]')).toContainText('Works Seller');
  await expect(rowA).toContainText(`order …${oa.id.slice(-6)}`);
  await expect(page.locator('[data-orders-status-chip="HELD"]')).toContainText('2');
  await expect(page.locator('[data-orders-range]')).toHaveText('1–2 of 2');

  // The pickup codes appear nowhere in the rendered page.
  const html = await page.content();
  for (const code of codes) expect(html, 'pickup code rendered on /orders').not.toContain(code);

  // Complete one through the real endpoint: the chips follow the DB.
  expect((await api.post(`/api/orders/${oa.id}/complete`, { headers: admin })).status()).toBe(200);
  expect((await db().order.findUniqueOrThrow({ where: { id: oa.id } })).status).toBe('COMPLETED');
  await page.reload();
  await expect(page.locator('[data-orders="ready"]')).toBeVisible({ timeout: 30_000 });
  await page.locator('[data-orders-status-chip="HELD"]').click();
  await expect(page).toHaveURL(/status=HELD/);
  await expect(page.locator('[data-orders="ready"] [data-order]')).toHaveCount(1, { timeout: 30_000 });
  await expect(page.locator(`[data-order="${ob.id}"]`)).toHaveAttribute('data-status', 'HELD');
  await expect(page.locator('[data-orders-status-chip="COMPLETED"]')).toContainText('1');
  await page.locator('[data-orders-status-chip="COMPLETED"]').click();
  await expect(page.locator('[data-orders="ready"] [data-order]')).toHaveCount(1, { timeout: 30_000 });
  await expect(page.locator(`[data-order="${oa.id}"]`)).toHaveAttribute('data-status', 'COMPLETED');

  // By the buyer's email and by the order number, across statuses.
  await page.locator('[data-orders-status-chip="ALL"]').click();
  await page.locator('input[name="q"]').fill(buyer.email);
  await page.locator('[data-orders-apply]').click();
  await expect(page.locator('[data-orders="ready"] [data-order]')).toHaveCount(2, { timeout: 30_000 });
  await page.locator('input[name="q"]').fill(ob.id.slice(-8));
  await page.locator('[data-orders-apply]').click();
  await expect(page.locator(`[data-orders="ready"] [data-order="${ob.id}"]`)).toBeVisible({ timeout: 30_000 });
  await expect(page.locator(`[data-order="${oa.id}"]`)).toHaveCount(0);

  // Dates: the wrong way round is refused on the page; tomorrow onward finds nothing; today finds them.
  await page.locator('input[name="q"]').fill(token);
  await page.locator('input[name="from"]').fill(localDay(1));
  await page.locator('input[name="to"]').fill(localDay(0));
  const url = page.url();
  await page.locator('[data-orders-apply]').click();
  await expect(page.getByText('The first day comes after the last.')).toBeVisible();
  expect(page.url()).toBe(url);
  await page.locator('input[name="to"]').fill('');
  await page.locator('[data-orders-apply]').click();
  await expect(page.locator('[data-orders="ready"]')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText('No orders match')).toBeVisible();
  await page.locator('input[name="from"]').fill(localDay(0));
  await page.locator('input[name="to"]').fill(localDay(0));
  await page.locator('[data-orders-apply]').click();
  await expect(page.locator('[data-orders="ready"] [data-order]')).toHaveCount(2, { timeout: 30_000 });

  // Clear the search: back to every order.
  await page.locator('[data-orders-clear]').click();
  await expect(page).toHaveURL(/\/orders$/);
  await expect(page.locator('[data-orders="ready"]')).toBeVisible({ timeout: 30_000 });
  await expect(page.locator('[data-orders-scope]')).toHaveCount(0);
});

test('without an admin session the page is not reachable', async ({ page }) => {
  await page.goto('/orders', { waitUntil: 'load', timeout: 60_000 });
  await page.waitForURL((u) => u.pathname.startsWith('/auth/login'), { timeout: 30_000 });
});
