import { db, expect, test } from '../works/_works';

/**
 * Phase 5E E11.7a (admin /orders): GET /api/orders/admin/all gains q (buyer / seller name or email, item title, order id),
 * from / to (created between), `counts` per status under the same search and dates, a checked status (an unknown one used to
 * reach Prisma and fail with a 500) and clamped page / limit. Every field the response had, it still has (CLAUDE.md §2).
 * Against the real API and DB, with throwaway accounts purged at teardown.
 */

test.describe.configure({ mode: 'serial' });

const day = (offset: number) => new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);

test('auth and validation: 401 / 403 for non-admins, 400 for a bad status, date or search', async ({ api, buyer, world }) => {
  const admin = await world.asAdmin();
  expect((await api.get('/api/orders/admin/all')).status()).toBe(401);
  expect((await api.get('/api/orders/admin/all', { headers: buyer.headers })).status()).toBe(403);
  for (const query of ['status=BOGUS', 'status=held', 'from=not-a-date', 'to=2026-13-45', `from=${day(1)}&to=${day(0)}`, `q=${'x'.repeat(101)}`]) {
    const res = await api.get(`/api/orders/admin/all?${query}`, { headers: admin });
    expect(res.status(), query).toBe(400);
    expect((await res.json()).message).toBeTruthy();
  }
  const clamped = await (await api.get('/api/orders/admin/all?limit=100000&page=-3', { headers: admin })).json();
  expect(clamped).toMatchObject({ page: 1, limit: 100 });
  expect(clamped.orders.length).toBeLessThanOrEqual(100);
});

test('search, status, dates and counts find exactly the right orders; the response keeps every field it had', async ({ api, buyer, seller, world }) => {
  const admin = await world.asAdmin();
  const token = `ord${Date.now().toString(36)}`;
  const a = await world.listItem(seller, { title: `Lamp ${token}`, price: 120 });
  const b = await world.listItem(seller, { title: `Mug ${token}`, price: 80 });
  await world.fund(buyer, 1000);
  const oa = await world.buy(buyer, a.id);
  const ob = await world.buy(buyer, b.id);

  const get = async (query: string) => {
    const res = await api.get(`/api/orders/admin/all?${query}`, { headers: admin });
    expect(res.status(), query).toBe(200);
    return res.json();
  };

  // By item title (part of it), both; the newest first.
  const byTitle = await get(`q=${token}`);
  expect(byTitle.total).toBe(2);
  expect(byTitle.orders.map((o: any) => o.id)).toEqual([ob.id, oa.id]);
  expect(byTitle.counts).toMatchObject({ HELD: 2, COMPLETED: 0, REFUND_REQUESTED: 0, REFUNDED: 0, PARTIAL_REFUND: 0, CANCELLED: 0 });

  // Existing fields, unchanged in shape (personalCode included: an existing contract the new page must never show).
  const row = byTitle.orders.find((o: any) => o.id === oa.id);
  for (const key of ['id', 'itemId', 'buyerId', 'sellerId', 'amount', 'status', 'slotId', 'personalCode', 'holdEndsAt', 'createdAt', 'item', 'buyer', 'seller'])
    expect(row, key).toHaveProperty(key);
  expect(row.item).toMatchObject({ id: a.id, title: `Lamp ${token}` });
  expect(row.buyer).toMatchObject({ id: buyer.id, email: buyer.email });
  expect(row.seller).toMatchObject({ id: seller.id, email: seller.email });

  // By the buyer's email, by the seller's email, and by the end of an order id.
  expect((await get(`q=${encodeURIComponent(buyer.email)}`)).orders.map((o: any) => o.id).sort()).toEqual([oa.id, ob.id].sort());
  expect((await get(`q=${encodeURIComponent(seller.email)}`)).total).toBe(2);
  const byId = await get(`q=${oa.id.slice(-8)}`);
  expect(byId.orders.map((o: any) => o.id)).toContain(oa.id);
  expect(byId.orders.map((o: any) => o.id)).not.toContain(ob.id);

  // Complete one: the status filter and the counts follow the DB.
  const done = await api.post(`/api/orders/${oa.id}/complete`, { headers: admin });
  expect(done.status(), await done.text()).toBe(200);
  expect((await db().order.findUniqueOrThrow({ where: { id: oa.id } })).status).toBe('COMPLETED');
  const held = await get(`q=${token}&status=HELD`);
  expect(held.orders.map((o: any) => o.id)).toEqual([ob.id]);
  expect(held.total).toBe(1);
  expect(held.counts).toMatchObject({ HELD: 1, COMPLETED: 1 }); // counts ignore the status filter, keep the search
  expect((await get(`q=${token}&status=COMPLETED`)).orders.map((o: any) => o.id)).toEqual([oa.id]);

  // Dates: today's window has both, tomorrow onward and before yesterday have none.
  expect((await get(`q=${token}&from=${day(-1)}&to=${day(1)}`)).total).toBe(2);
  const later = await get(`q=${token}&from=${day(1)}`);
  expect(later.total).toBe(0);
  expect(later.counts.HELD + later.counts.COMPLETED).toBe(0);
  expect((await get(`q=${token}&to=${day(-1)}`)).total).toBe(0);

  // Paging under a search.
  const p1 = await get(`q=${token}&limit=1&page=1`);
  const p2 = await get(`q=${token}&limit=1&page=2`);
  expect([p1.orders[0].id, p2.orders[0].id]).toEqual([ob.id, oa.id]);
  expect(p1.total).toBe(2);

  // A search nothing matches.
  const none = await get(`q=nothing-${token}-matches`);
  expect(none).toMatchObject({ total: 0, orders: [] });
});
