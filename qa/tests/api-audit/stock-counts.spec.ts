import { db, expect, test } from '../works/_works';
import { withPhotos } from '../_listing-media';

/**
 * Phase 5E E5.2 stock counts, restock and shortfall reports (docs/decisions/locker-stock.md), against the real API and DB.
 *
 *   POST /api/items/:id/restock {add}          seller of a stocked listing: stock + add (a sold-out listing goes back on sale)
 *   POST /api/items/:id/stock/count {counted}  seller counts what is really in the locker: a shortfall opens a report with the
 *                                              locker's openings since the last count, and the stock becomes what was counted
 *   GET  /api/items/:id/stock                  seller: the stock, the counts, the open report, the openings since the last count
 *   GET  /api/stock/reports?status             admin: shortfall reports
 *   POST /api/stock/reports/:id/resolve        admin: resolve with a note; optionally a STOCK_SHORTFALL penalty to whoever opened
 */

test.describe.configure({ mode: 'serial' });

async function stocked(api: any, world: any, seller: any, stock: number, price = 100) {
  const plans = (await (await api.get('/api/lockers/plans')).json()).plans as { id: string; price: string }[];
  const plan = plans.sort((a, b) => Number(a.price) - Number(b.price))[0];
  await world.fund(seller, Number(plan.price));
  const res = await api.post('/api/items', {
    headers: seller.headers,
    multipart: withPhotos({ data: JSON.stringify({ title: `Counted packs x${stock}`, category: 'Tech', condition: 'NEW', price, description: 'Identical packs counted at the locker.', subscriptionPlanId: plan.id, stock }) }),
  });
  const item = (await res.json()).item;
  await api.patch(`/api/items/${item.id}/activate`, { headers: await world.asAdmin() });
  return item as { id: string; slotId: string; sellerCode: string };
}

test('auth and validation: only the seller, only a stocked listing, positive whole numbers', async ({ api, buyer, seller, world }) => {
  const item = await stocked(api, world, seller, 3);
  const single = await world.listItem(seller, { title: 'Single for counts', price: 40 });
  expect((await api.post(`/api/items/${item.id}/restock`, { data: { add: 1 } })).status()).toBe(401);
  expect((await api.post(`/api/items/${item.id}/restock`, { headers: buyer.headers, data: { add: 1 } })).status()).toBe(403);
  expect((await api.post(`/api/items/${item.id}/restock`, { headers: seller.headers, data: { add: 0 } })).status()).toBe(400);
  expect((await api.post(`/api/items/${item.id}/stock/count`, { headers: seller.headers, data: { counted: -1 } })).status()).toBe(400);
  // A single-unit listing can be counted only once it is stocked; restocking it (owner 2026-11-10, E8.4: "add more stock")
  // makes it stocked with 1 + the units added (item-edit.spec.ts covers it), so the count refusal is checked before that.
  expect((await api.post(`/api/items/${single.id}/stock/count`, { headers: seller.headers, data: { counted: 1 } })).status()).toBe(409);
  expect((await api.get(`/api/items/${item.id}/stock`, { headers: buyer.headers })).status()).toBe(403);
  expect((await api.get('/api/stock/reports', { headers: seller.headers })).status()).toBe(403);
});

test('restock adds units; a sold-out listing is back on sale', async ({ api, buyer, seller, world }) => {
  const item = await stocked(api, world, seller, 1);
  await world.fund(buyer, 300);
  expect((await api.post('/api/orders', { headers: buyer.headers, data: { itemId: item.id } })).status()).toBe(201);
  expect(await db().item.findUniqueOrThrow({ where: { id: item.id } })).toMatchObject({ stock: 0, status: 'PENDING' });
  const res = await api.post(`/api/items/${item.id}/restock`, { headers: seller.headers, data: { add: 4 } });
  expect(res.status(), await res.text()).toBe(200);
  expect(await db().item.findUniqueOrThrow({ where: { id: item.id } })).toMatchObject({ stock: 4, status: 'ACTIVE' });
});

test('a correct count records it; a short count opens a report with the openings since the last count; admin resolves with a penalty', async ({ api, buyer, seller, world }) => {
  const admin = await world.asAdmin();
  const item = await stocked(api, world, seller, 5, 100);

  const ok = await api.post(`/api/items/${item.id}/stock/count`, { headers: seller.headers, data: { counted: 5 } });
  expect(ok.status(), await ok.text()).toBe(200);
  expect((await ok.json()).count).toMatchObject({ expected: 5, counted: 5, shortfall: 0, status: 'NONE' });

  // The buyer opens the locker for a 1-unit pickup; then the seller counts 3 (one more is missing than was paid for).
  await world.fund(buyer, 500);
  const order = (await (await api.post('/api/orders', { headers: buyer.headers, data: { itemId: item.id, quantity: 1 } })).json()).order;
  const code = (await db().order.findUniqueOrThrow({ where: { id: order.id } })).personalCode;
  expect((await api.post('/api/orders/verify-personal-code', { data: { code, open: true } })).status()).toBe(200);

  const short = await api.post(`/api/items/${item.id}/stock/count`, { headers: seller.headers, data: { counted: 3, note: 'One pack missing after the last pickup' } });
  expect(short.status(), await short.text()).toBe(200);
  const report = (await short.json()).count;
  expect(report).toMatchObject({ expected: 4, counted: 3, shortfall: 1, status: 'OPEN' });
  expect((await db().item.findUniqueOrThrow({ where: { id: item.id } })).stock).toBe(3);

  const view = await (await api.get(`/api/items/${item.id}/stock`, { headers: seller.headers })).json();
  expect(view.stock).toBe(3);
  expect(view.counts.map((c: any) => c.id)).toContain(report.id);
  const since = view.openingsSinceLastCount ?? view.openings;
  expect(Array.isArray(since)).toBe(true);
  const reportView = await (await api.get(`/api/stock/reports?status=OPEN`, { headers: admin })).json();
  const listed = reportView.reports.find((r: any) => r.id === report.id);
  expect(listed.item.id).toBe(item.id);
  const buyerOpening = listed.openings.find((o: any) => o.role === 'BUYER');
  expect(buyerOpening.userId).toBe(buyer.id);

  // Admin resolves it and charges the buyer who took the extra unit: (price + fee) for the missing unit + the shortfall fee.
  const resolve = await api.post(`/api/stock/reports/${report.id}/resolve`, { headers: admin, data: { note: 'The pickup took two', penaliseOpeningId: buyerOpening.id } });
  expect(resolve.status(), await resolve.text()).toBe(200);
  const done = await db().stockCount.findUniqueOrThrow({ where: { id: report.id } });
  expect(done.status).toBe('RESOLVED');
  const penalty = await db().penalty.findUniqueOrThrow({ where: { id: done.penaltyId } });
  expect(penalty).toMatchObject({ userId: buyer.id, kind: 'STOCK_SHORTFALL', status: 'OPEN', itemId: item.id });
  expect(Number(penalty.amount)).toBeGreaterThan(150); // 100 + fee + 50
  expect((await api.post(`/api/stock/reports/${report.id}/resolve`, { headers: admin, data: { note: 'again' } })).status()).toBe(409);
});
