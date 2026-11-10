import { db, expect, test } from '../works/_works';
import { withPhotos } from '../_listing-media';

/**
 * Phase 5E E5.1 stock (docs/decisions/locker-stock.md), against the real API and DB.
 *
 *   POST /api/items {.., stock}           a listing with N units of one item in one locker (null = 1, today's listings)
 *   POST /api/orders {itemId, quantity}   buy N: charged (price + fee) x N; the stock goes down conditionally (stock >= N);
 *                                         the listing stays on sale until 0, then PENDING; SOLD once every order settled
 *
 * Invariants: the oversell race (two buyers for the last unit: one 201, one 409, one debit); the seller is paid price x quantity
 * per order; an approved refund puts its units back; a single-unit listing behaves exactly as before.
 */

test.describe.configure({ mode: 'serial' });

async function stockListing(api: any, world: any, seller: any, stock: number, price = 100) {
  const plans = (await (await api.get('/api/lockers/plans')).json()).plans as { id: string; price: string }[];
  const plan = plans.sort((a, b) => Number(a.price) - Number(b.price))[0];
  await world.fund(seller, Number(plan.price));
  const res = await api.post('/api/items', {
    headers: seller.headers,
    multipart: withPhotos({ data: JSON.stringify({ title: `Resistor pack x${stock}`, category: 'Tech', condition: 'NEW', price, description: 'Five identical resistor packs in one locker.', subscriptionPlanId: plan.id, stock }) }),
  });
  expect(res.status(), await res.text()).toBe(201);
  const item = (await res.json()).item;
  expect((await api.patch(`/api/items/${item.id}/activate`, { headers: await world.asAdmin() })).status()).toBe(200);
  return item as { id: string; stock: number; displayPrice?: number };
}

const itemRow = (id: string) => db().item.findUniqueOrThrow({ where: { id } });

test('validation: stock 1..999; quantity 1..99, more than one unit only from a stocked listing', async ({ api, buyer, seller, world }) => {
  const plans = (await (await api.get('/api/lockers/plans')).json()).plans as { id: string }[];
  for (const stock of [0, 1000, 2.5]) {
    const res = await api.post('/api/items', {
      headers: seller.headers,
      multipart: withPhotos({ data: JSON.stringify({ title: 'Bad stock', category: 'Tech', condition: 'NEW', price: 10, description: 'Refused for its stock value.', subscriptionPlanId: plans[0].id, stock }) }),
    });
    expect(res.status(), String(stock)).toBe(400);
  }
  const single = await world.listItem(seller, { title: 'Single unit', price: 50 });
  await world.fund(buyer, 500);
  expect((await api.post('/api/orders', { headers: buyer.headers, data: { itemId: single.id, quantity: 2 } })).status()).toBe(400);
  expect((await api.post('/api/orders', { headers: buyer.headers, data: { itemId: single.id, quantity: 0 } })).status()).toBe(400);
  // A single-unit listing still sells exactly as before (quantity omitted).
  const ok = await api.post('/api/orders', { headers: buyer.headers, data: { itemId: single.id } });
  expect(ok.status()).toBe(201);
  expect((await itemRow(single.id)).status).toBe('PENDING');
});

test('buy some units: charged per unit, stays on sale until 0, then PENDING; more than left is refused', async ({ api, buyer, seller, world }) => {
  const item = await stockListing(api, world, seller, 5, 100);
  expect((await itemRow(item.id)).stock).toBe(5);
  await world.fund(buyer, 2000);
  const before = await world.balance(buyer);

  const two = await api.post('/api/orders', { headers: buyer.headers, data: { itemId: item.id, quantity: 2 } });
  expect(two.status(), await two.text()).toBe(201);
  const o2 = (await two.json()).order;
  const row2 = await db().order.findUniqueOrThrow({ where: { id: o2.id } });
  expect(row2.quantity).toBe(2);
  const unitTotal = Number(row2.amount) / 2;
  expect(unitTotal).toBeGreaterThan(100); // price + the service fee, per unit
  expect(await world.balance(buyer)).toBeCloseTo(before - Number(row2.amount), 2);
  expect(await itemRow(item.id)).toMatchObject({ stock: 3, status: 'ACTIVE' });

  // The item page says how many are left.
  const shown = await (await api.get(`/api/items/${item.id}`)).json();
  expect((shown.item ?? shown).stock).toBe(3);

  expect((await api.post('/api/orders', { headers: buyer.headers, data: { itemId: item.id, quantity: 4 } })).status()).toBe(409);
  const three = await api.post('/api/orders', { headers: buyer.headers, data: { itemId: item.id, quantity: 3 } });
  expect(three.status()).toBe(201);
  expect(await itemRow(item.id)).toMatchObject({ stock: 0, status: 'PENDING' });
  expect((await api.post('/api/orders', { headers: buyer.headers, data: { itemId: item.id } })).status()).toBe(400);
});

test('oversell race: two buyers for the last unit, one wins, one debit', async ({ api, buyer, seller, world, created }) => {
  const { register } = await import('../works/_works');
  const other = await register(api, 'BUYER', created);
  const item = await stockListing(api, world, seller, 1, 80);
  await world.fund(buyer, 500);
  await world.fund(other, 500);
  const [a, b] = await Promise.all([
    api.post('/api/orders', { headers: buyer.headers, data: { itemId: item.id, quantity: 1 } }),
    api.post('/api/orders', { headers: other.headers, data: { itemId: item.id, quantity: 1 } }),
  ]);
  expect([a.status(), b.status()].sort()).toEqual([201, 409]);
  expect(await db().order.count({ where: { itemId: item.id } })).toBe(1);
  const purchases = await db().walletTransaction.count({ where: { userId: { in: [buyer.id, other.id] }, type: 'PURCHASE' } });
  expect(purchases).toBe(1);
  expect(await itemRow(item.id)).toMatchObject({ stock: 0, status: 'PENDING' });
});

test('settlement per order (seller paid price x quantity), SOLD only when all settled; a refund puts its units back', async ({ api, buyer, seller, world }) => {
  const admin = await world.asAdmin();
  const item = await stockListing(api, world, seller, 4, 100);
  await world.fund(buyer, 2000);
  const oa = (await (await api.post('/api/orders', { headers: buyer.headers, data: { itemId: item.id, quantity: 3 } })).json()).order;
  const ob = (await (await api.post('/api/orders', { headers: buyer.headers, data: { itemId: item.id, quantity: 1 } })).json()).order;
  expect(await itemRow(item.id)).toMatchObject({ stock: 0, status: 'PENDING' });

  // First order settles: the seller gets 3 x 100; the item is not SOLD while the other order is open.
  expect((await api.post(`/api/orders/${oa.id}/complete`, { headers: admin })).status()).toBe(200);
  const payoutA = await db().walletTransaction.findFirstOrThrow({ where: { referenceId: oa.id, type: 'SELLER_PAYOUT' } });
  expect(Number(payoutA.amount)).toBeCloseTo(300, 2);
  expect((await itemRow(item.id)).status).toBe('PENDING');

  // The other is refunded: the buyer returns the unit at the kiosk, then the approval puts it back on sale. (Since 2026-11-11
  // a refund approved before the return leaves the count alone: the unit is still with the buyer. money-returns.spec.ts.)
  const refund = await world.requestRefund(buyer, ob.id);
  const code = (await db().order.findUniqueOrThrow({ where: { id: ob.id } })).personalCode;
  expect((await api.post('/api/orders/kiosk-return', { data: { code } })).status()).toBe(200);
  expect((await api.post(`/api/refunds/${refund.id}/process`, { headers: admin, data: { approved: true } })).status()).toBe(200);
  expect(await itemRow(item.id)).toMatchObject({ stock: 1, status: 'ACTIVE' });

  // Buy the last one and settle: now SOLD.
  const oc = (await (await api.post('/api/orders', { headers: buyer.headers, data: { itemId: item.id } })).json()).order;
  expect((await api.post(`/api/orders/${oc.id}/complete`, { headers: admin })).status()).toBe(200);
  expect(await itemRow(item.id)).toMatchObject({ stock: 0, status: 'SOLD' });
  const payoutC = await db().walletTransaction.findFirstOrThrow({ where: { referenceId: oc.id, type: 'SELLER_PAYOUT' } });
  expect(Number(payoutC.amount)).toBeCloseTo(100, 2);
});
