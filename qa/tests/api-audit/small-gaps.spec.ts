import { db, expect, test } from '../works/_works';

/**
 * Phase 5E E11.25 (small process gaps), against the real API and DB: a user withdraws their own pending top-up or cashout (the
 * cashout debit comes back once, an admin deciding at the same moment wins cleanly), and a reviewed seller replies to a review once.
 */

test.describe.configure({ mode: 'serial', timeout: 120_000 });

test('withdraw a pending top-up: owner only, once, not after an admin decided; it leaves the admin queue and credits nothing', async ({ api, buyer, seller, world }) => {
  const admin = await world.asAdmin();
  const made = await (await api.post('/api/wallet/top-up', { headers: buyer.headers, data: { amount: 20000 } })).json();
  const url = `/api/wallet/top-up/${made.id}/cancel`;
  expect((await api.post(url)).status()).toBe(401);
  expect((await api.post(url, { headers: seller.headers })).status()).toBe(403);
  expect((await api.post('/api/wallet/top-up/nope/cancel', { headers: buyer.headers })).status()).toBe(404);

  const [a, b] = await Promise.all([api.post(url, { headers: buyer.headers }), api.post(url, { headers: buyer.headers })]);
  expect([a.status(), b.status()].sort()).toEqual([200, 409]);
  expect((await db().paymongoPayment.findUniqueOrThrow({ where: { id: made.id } })).status).toBe('cancelled');
  expect(await world.balance(buyer)).toBe(0);
  // An admin can no longer approve it.
  expect((await api.post(`/api/wallet/admin/top-ups/${made.id}/approve`, { headers: admin, data: {} })).status()).toBe(409);
  expect(await world.balance(buyer)).toBe(0);

  // An approved top-up cannot be withdrawn.
  await world.fund(buyer, 100);
  const paid = await db().paymongoPayment.findFirstOrThrow({ where: { userId: buyer.id, status: 'paid' } });
  expect((await api.post(`/api/wallet/top-up/${paid.id}/cancel`, { headers: buyer.headers })).status()).toBe(409);
});

test('withdraw a pending cashout: the debit comes back once, with a ledger row; a decided cashout cannot be withdrawn', async ({ api, buyer, seller, world }) => {
  const admin = await world.asAdmin();
  await world.fund(buyer, 300);
  const start = await world.balance(buyer);
  const ask = async () =>
    (await (await api.post('/api/wallet/cashout', { headers: buyer.headers, data: { amount: 100, method: 'GCASH', accountNumber: '09171234567', accountName: 'Works Buyer' } })).json()).request;
  const c = await ask();
  expect(await world.balance(buyer)).toBeCloseTo(start - 100, 2);
  const url = `/api/wallet/cashout/${c.id}/cancel`;
  expect((await api.post(url)).status()).toBe(401);
  expect((await api.post(url, { headers: seller.headers })).status()).toBe(403);
  expect((await api.post('/api/wallet/cashout/nope/cancel', { headers: buyer.headers })).status()).toBe(404);

  const [a, b] = await Promise.all([api.post(url, { headers: buyer.headers }), api.post(url, { headers: buyer.headers })]);
  expect([a.status(), b.status()].sort()).toEqual([200, 400]);
  expect(await world.balance(buyer)).toBeCloseTo(start, 2);
  const rows = await db().walletTransaction.findMany({ where: { userId: buyer.id, referenceId: c.id, type: 'CASHOUT_RETURN' } });
  expect(rows.map((r: any) => Number(r.amount))).toEqual([100]);
  // The admin cannot pay out what was withdrawn.
  expect((await api.post(`/api/cashouts/${c.id}/approve`, { headers: admin, data: {} })).status()).toBe(400);

  // A cashout the admin already paid cannot be withdrawn.
  const d = await ask();
  expect((await api.post(`/api/cashouts/${d.id}/approve`, { headers: admin, data: {} })).status()).toBe(200);
  expect((await api.post(`/api/wallet/cashout/${d.id}/cancel`, { headers: buyer.headers })).status()).toBe(400);
  expect(await world.balance(buyer)).toBeCloseTo(start - 100, 2);
});

test('a reviewed seller replies to a review once; only that seller; the reviewer is told; the review list carries it', async ({ api, buyer, seller, world }) => {
  const admin = await world.asAdmin();
  const item = await world.listItem(seller, { title: 'Review reply', price: 80 });
  await world.fund(buyer, 200);
  const order = await world.buy(buyer, item.id);
  expect((await api.post(`/api/orders/${order.id}/complete`, { headers: admin })).status()).toBe(200);
  const review = (await (await api.post('/api/reviews', { headers: buyer.headers, data: { orderId: order.id, rating: 4, comment: 'Good, a little worn' } })).json()).review;

  const url = `/api/reviews/${review.id}/reply`;
  expect((await api.post(url, { data: { reply: 'Thanks!' } })).status()).toBe(401);
  expect((await api.post(url, { headers: buyer.headers, data: { reply: 'Thanks!' } })).status()).toBe(403);
  expect((await api.post(url, { headers: seller.headers, data: { reply: 'x' } })).status()).toBe(400);
  expect((await api.post('/api/reviews/nope/reply', { headers: seller.headers, data: { reply: 'Thanks!' } })).status()).toBe(404);
  const [a, b] = await Promise.all([
    api.post(url, { headers: seller.headers, data: { reply: 'Thanks for buying' } }),
    api.post(url, { headers: seller.headers, data: { reply: 'Thanks for buying' } }),
  ]);
  expect([a.status(), b.status()].sort()).toEqual([200, 409]);
  const list = await (await api.get(`/api/reviews?sellerId=${seller.id}`)).json();
  expect(list.reviews[0]).toMatchObject({ id: review.id, sellerReply: 'Thanks for buying' });
  const told = await db().notification.findMany({ where: { userId: buyer.id, title: 'The seller replied to your review' } });
  expect(told).toHaveLength(1);
});
