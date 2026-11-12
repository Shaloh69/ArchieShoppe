import { db, expect, test } from '../works/_works';

/**
 * Phase 5E E11.7b: GET /api/orders/admin/:id/detail, against the real API and DB: admin only, 404 for an unknown order, and the
 * answer carries both people, the item, the money and clock, the audit events as a timeline, the refund and the problem reports,
 * and NEVER the pickup code or the seller code (not as a field, not anywhere in the body).
 */

test.describe.configure({ mode: 'serial', timeout: 120_000 });

test('auth: 401 anonymous, 403 for a buyer, 404 for an unknown order', async ({ api, buyer, world }) => {
  const admin = await world.asAdmin();
  expect((await api.get('/api/orders/admin/x/detail')).status()).toBe(401);
  expect((await api.get('/api/orders/admin/x/detail', { headers: buyer.headers })).status()).toBe(403);
  expect((await api.get('/api/orders/admin/does-not-exist/detail', { headers: admin })).status()).toBe(404);
});

test('detail: parties, item, money, timeline, refund and reports; never a code', async ({ api, buyer, seller, world }) => {
  const admin = await world.asAdmin();
  const item = await world.listItem(seller, { title: 'Order detail item', price: 110 });
  await world.fund(buyer, 400);
  const order = await world.buy(buyer, item.id);
  const row = await db().order.findUniqueOrThrow({ where: { id: order.id } });
  const refund = await world.requestRefund(buyer, order.id, 'The item is not as described in the listing');
  expect((await api.post('/api/problem-reports', { headers: seller.headers, data: { target: 'ORDER', orderId: order.id, reason: 'OTHER', text: 'Seller side report on this order' } })).status()).toBe(201);

  const res = await api.get(`/api/orders/admin/${order.id}/detail`, { headers: admin });
  expect(res.status()).toBe(200);
  const text = await res.text();
  const body = JSON.parse(text);
  expect(body.order).toMatchObject({ id: order.id, slotId: row.slotId, buyer: { id: buyer.id }, seller: { id: seller.id }, item: { title: 'Order detail item' } });
  expect(body.order.refund).toMatchObject({ id: refund.id });
  expect(body.order.events.map((e: any) => e.event)).toContain('ORDER_CREATED');
  expect(body.problemReports).toHaveLength(1);
  expect(body.problemReports[0]).toMatchObject({ side: 'SELLER', status: 'OPEN' });
  expect(typeof body.openings).toBe('number');
  // The invariant: no code anywhere in the response.
  expect(text).not.toContain(row.personalCode);
  const sellerCode = (await db().item.findUniqueOrThrow({ where: { id: item.id } })).sellerCode;
  if (sellerCode) expect(text).not.toContain(sellerCode);
  expect(text).not.toMatch(/personalCode|sellerCode/);
});
