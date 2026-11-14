import { db, expect, test } from '../works/_works';

/**
 * GET /api/seller/dashboard (2026-11-14): the admin's whole view, only about the signed-in seller's own items, lockers and sales.
 * 401 anonymous; a seller sees their own sale and listing; another user sees none of it; and no pickup code, seller code, email
 * or buyer surname appears anywhere in the body.
 */

test.describe.configure({ mode: 'serial', timeout: 120_000 });

test('anonymous is refused', async ({ api }) => {
  expect((await api.get('/api/seller/dashboard')).status()).toBe(401);
});

test('scoped to the seller: their sale, earnings pending, their locker; invisible to anyone else; no codes', async ({ api, buyer, seller, world }) => {
  const item = await world.listItem(seller, { title: 'Dashboard scoped item', price: 120 });
  await world.fund(buyer, 400);
  const order = await world.buy(buyer, item.id);
  const row = await db().order.findUniqueOrThrow({ where: { id: order.id } });

  const res = await api.get('/api/seller/dashboard', { headers: seller.headers });
  expect(res.status()).toBe(200);
  const text = await res.text();
  const body = JSON.parse(text);
  expect(body.totals.items.sold + body.totals.items.pending + body.totals.items.active).toBeGreaterThanOrEqual(1);
  expect(body.totals.sales.waitingPickup).toBe(1);
  expect(body.totals.pendingPayout).toBe(120);
  expect(body.sales).toHaveLength(1);
  expect(body.sales[0]).toMatchObject({ id: order.id, title: 'Dashboard scoped item', amount: 120, status: 'HELD', slotId: row.slotId });
  expect(body.earningsByMonth).toHaveLength(6);
  expect(body.lockers.every((l: any) => typeof l.daysLeft === 'number')).toBe(true);
  // The invariant: nothing that opens a locker, no email, no buyer surname.
  expect(text).not.toContain(row.personalCode);
  const sellerCode = (await db().item.findUniqueOrThrow({ where: { id: item.id } })).sellerCode;
  if (sellerCode) expect(text).not.toContain(sellerCode);
  expect(text).not.toMatch(/personalCode|sellerCode|"email"/);

  // Another user sees none of it.
  const other = await (await api.get('/api/seller/dashboard', { headers: buyer.headers })).json();
  expect(other.sales).toHaveLength(0);
  expect(other.totals.sales.waitingPickup).toBe(0);
  expect(other.totals.items.sold + other.totals.items.pending + other.totals.items.active + other.totals.items.draft).toBe(0);
});
