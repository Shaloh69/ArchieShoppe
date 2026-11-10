import { db, expect, loginUI, test } from '../_works';
import { withPhotos } from '../../_listing-media';

/**
 * pages/admin-stock works check (design/references/pages/admin-stock/NOTES.md), Phase 5E E5.4, against the real local API and
 * DB: a real shortfall (a stocked listing, a buyer's pickup opening, a short count) is listed with that opening; resolving needs a
 * note, then charging the buyer issues the STOCK_SHORTFALL penalty in the DB and the report moves to Resolved.
 */

test.describe.configure({ mode: 'serial', timeout: 180_000 });

const ADMIN = { email: process.env.ADMIN_EMAIL ?? 'admin@unithrift.edu.ph', password: process.env.ADMIN_PASSWORD ?? 'AdminPassword123!' };

test('a real shortfall: listed with its openings, resolved with a penalty to the buyer', async ({ page, api, buyer, seller, world }) => {
  const plans = (await (await api.get('/api/lockers/plans')).json()).plans as { id: string; price: string }[];
  const plan = plans.sort((a, b) => Number(a.price) - Number(b.price))[0];
  await world.fund(seller, Number(plan.price));
  const item = (await (await api.post('/api/items', {
    headers: seller.headers,
    multipart: withPhotos({ data: JSON.stringify({ title: 'Admin stock works packs', category: 'Tech', condition: 'NEW', price: 60, description: 'Packs counted short for the admin stock spec.', subscriptionPlanId: plan.id, stock: 4 }) }),
  })).json()).item;
  await api.patch(`/api/items/${item.id}/activate`, { headers: await world.asAdmin() });
  await world.fund(buyer, 500);
  const order = (await (await api.post('/api/orders', { headers: buyer.headers, data: { itemId: item.id } })).json()).order;
  const code = (await db().order.findUniqueOrThrow({ where: { id: order.id } })).personalCode;
  await api.post('/api/orders/verify-personal-code', { data: { code, open: true } });
  const report = (await (await api.post(`/api/items/${item.id}/stock/count`, { headers: seller.headers, data: { counted: 1, note: 'Two missing' } })).json()).count;
  expect(report.shortfall).toBe(2);

  await loginUI(page, ADMIN);
  await page.goto('/stock', { waitUntil: 'load', timeout: 60_000 });
  await expect(page.locator('[data-stock="ready"]')).toBeVisible({ timeout: 30_000 });
  const row = page.locator(`[data-report="${report.id}"]`);
  await expect(row).toContainText('Admin stock works packs');
  await expect(row.locator('[data-report-count]')).toContainText('counted 1 where 3 were expected');
  await expect(row.locator('[data-report-opening="BUYER"]')).toBeVisible();

  await row.locator('[data-report-resolve]').click();
  const dialog = page.locator('[data-report-resolve-dialog]');
  await dialog.getByRole('button', { name: 'Resolve' }).click();
  await expect(dialog.getByText('Say what the recordings showed.')).toBeVisible();
  await dialog.locator('textarea[name="note"]').fill('The pickup clip shows three packs taken');
  await dialog.locator('[data-report-charge]').getByText(/Works Buyer|Buyer/).first().click();
  await dialog.getByRole('button', { name: 'Resolve' }).click();
  await expect(row).toBeHidden();

  const done = await db().stockCount.findUniqueOrThrow({ where: { id: report.id } });
  expect(done.status).toBe('RESOLVED');
  const penalty = await db().penalty.findUniqueOrThrow({ where: { id: done.penaltyId } });
  expect(penalty).toMatchObject({ userId: buyer.id, kind: 'STOCK_SHORTFALL', status: 'OPEN' });
  await page.locator('[data-stock-filter] [data-segment="RESOLVED"]').click();
  await expect(page.locator(`[data-report="${report.id}"] [data-report-resolved]`)).toContainText('a shortfall penalty was issued');
});

test('without an admin session the page is not reachable', async ({ page }) => {
  await page.goto('/stock', { waitUntil: 'load', timeout: 60_000 });
  await page.waitForURL((u) => u.pathname.startsWith('/auth/login'), { timeout: 30_000 });
});
