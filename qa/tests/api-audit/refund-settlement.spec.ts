import { db, expect, test } from '../works/_works';

/**
 * Settling a sale when a refund is denied, and settling it once (found 2026-10-31 while building
 * shop/elements/status-pill; docs/decisions/refund-deny-settles-sale.md).
 *
 * processRefund used to set a denied refund's order COMPLETED and nothing else: the item stayed
 * PENDING and the seller was never paid (the hold release only scans HELD orders). A refund asked
 * for past the window was created DENIED and left the order REFUND_REQUESTED for good. And three
 * read-then-write checks raced: two refund decisions, two "complete" clicks, and a refund request
 * against a "complete".
 *
 * Invariants, not mechanism:
 *   1. a sale that stands pays its seller exactly once: one SELLER_PAYOUT and one COMMISSION row
 *      for the order, summing to what the buyer paid; the item is SOLD;
 *   2. a refund decision moves money once: concurrent decisions give one 200 and clean 4xx;
 *   3. never both: an order is either refunded or paid out to its seller, never both.
 *
 * Uses the works fixtures: every account, item, order and wallet row is purged after each test.
 * Each test lists an item and takes a locker slot (the local DB has two free): serial.
 */

test.describe.configure({ mode: 'serial' });

async function settlement(orderId: string) {
  const rows = await db().walletTransaction.findMany({ where: { referenceId: orderId } });
  const of = (type: string) => rows.filter((r: any) => r.type === type);
  return { payouts: of('SELLER_PAYOUT'), commissions: of('COMMISSION'), refunds: [...of('REFUND'), ...of('PARTIAL_REFUND')] };
}

test('a denied refund settles the sale: item SOLD, seller paid once, buyer not refunded', async ({ api, buyer, seller, world }) => {
  const item = await world.listItem(seller, { title: 'Settle deny', price: 200 });
  await world.fund(buyer, 300);
  const order = await world.buy(buyer, item.id);
  const refund = await world.requestRefund(buyer, order.id);
  expect(refund.status).toBe('REQUESTED');
  const buyerBefore = await world.balance(buyer);
  const sellerBefore = await world.balance(seller);

  // Auth and validation first: a buyer cannot decide, a decision needs approved:boolean.
  expect((await api.post(`/api/refunds/${refund.id}/process`, { headers: buyer.headers, data: { approved: false } })).status()).toBe(403);
  expect((await api.post(`/api/refunds/${refund.id}/process`, { headers: await world.asAdmin(), data: {} })).status()).toBe(400);

  const res = await api.post(`/api/refunds/${refund.id}/process`, { headers: await world.asAdmin(), data: { approved: false, adminNotes: 'refund-settlement.spec' } });
  expect(res.status(), await res.text()).toBe(200);
  expect((await res.json()).refund.status).toBe('DENIED');

  const row = await db().order.findUnique({ where: { id: order.id }, include: { item: true } });
  expect(row.status).toBe('COMPLETED');
  expect(row.item.status).toBe('SOLD');
  const s = await settlement(order.id);
  expect(s.payouts).toHaveLength(1);
  expect(s.commissions).toHaveLength(1);
  expect(s.refunds).toHaveLength(0);
  expect(Number(s.payouts[0].amount) + Number(s.commissions[0].amount)).toBeCloseTo(Number(order.amount), 2);
  expect(await world.balance(seller)).toBeCloseTo(sellerBefore + Number(s.payouts[0].amount), 2);
  expect(await world.balance(buyer)).toBeCloseTo(buyerBefore, 2);

  // Decided once: a second decision is refused and moves nothing.
  expect((await api.post(`/api/refunds/${refund.id}/process`, { headers: await world.asAdmin(), data: { approved: true } })).status()).toBe(400);
  expect((await settlement(order.id)).refunds).toHaveLength(0);
});

test('two refund decisions at once: one 200, a clean 4xx, the buyer credited once', async ({ api, buyer, seller, world }) => {
  const item = await world.listItem(seller, { title: 'Settle twice', price: 200 });
  await world.fund(buyer, 300);
  const order = await world.buy(buyer, item.id);
  const refund = await world.requestRefund(buyer, order.id);
  const admin = await world.asAdmin();
  const before = await world.balance(buyer);

  const results = await Promise.all(
    Array.from({ length: 4 }, () => api.post(`/api/refunds/${refund.id}/process`, { headers: admin, data: { approved: true, adminNotes: 'race' } })),
  );
  const codes = results.map((r) => r.status()).sort();
  expect(codes.filter((c) => c === 200), codes.join(',')).toHaveLength(1);
  for (const c of codes.filter((c) => c !== 200)) expect(c).toBe(400);

  const s = await settlement(refund.id);
  expect(s.refunds, 'one refund credit').toHaveLength(1);
  expect(await world.balance(buyer)).toBeCloseTo(before + Number(s.refunds[0].amount), 2);
  expect((await settlement(order.id)).payouts, 'a refunded order pays no seller').toHaveLength(0);
});

test('two "complete" clicks at once: one 200, one 400, the seller paid once', async ({ api, buyer, seller, world }) => {
  const item = await world.listItem(seller, { title: 'Settle complete twice', price: 200 });
  await world.fund(buyer, 300);
  const order = await world.buy(buyer, item.id);
  const admin = await world.asAdmin();
  const sellerBefore = await world.balance(seller);

  const results = await Promise.all([0, 1, 2].map(() => api.post(`/api/orders/${order.id}/complete`, { headers: admin })));
  const codes = results.map((r) => r.status()).sort();
  expect(codes, codes.join(',')).toEqual([200, 400, 400]);
  const s = await settlement(order.id);
  expect(s.payouts).toHaveLength(1);
  expect(s.commissions).toHaveLength(1);
  expect(await world.balance(seller)).toBeCloseTo(sellerBefore + Number(s.payouts[0].amount), 2);
  // And a buyer cannot ask for a refund on it any more.
  expect((await api.post('/api/refunds', { headers: buyer.headers, data: { orderId: order.id, reason: 'Returned after pickup, late' } })).status()).toBe(400);
});

test('a refund request against a "complete" at the same moment: one wins, never both', async ({ api, buyer, seller, world }) => {
  const item = await world.listItem(seller, { title: 'Settle vs refund', price: 200 });
  await world.fund(buyer, 300);
  const order = await world.buy(buyer, item.id);
  const [refundRes, completeRes] = await Promise.all([
    api.post('/api/refunds', { headers: buyer.headers, data: { orderId: order.id, reason: 'Refund race against complete' } }),
    api.post(`/api/orders/${order.id}/complete`, { headers: await world.asAdmin() }),
  ]);
  // The refund wins with 201 and the complete loses with 400, or the complete wins with 200.
  const pair = [refundRes.status(), completeRes.status()];
  expect([[201, 400], [400, 200]].map(String), `exactly one wins: ${pair}`).toContain(String(pair));
  const row = await db().order.findUnique({ where: { id: order.id } });
  const s = await settlement(order.id);
  if (refundRes.status() === 201) {
    expect(row.status).toBe('REFUND_REQUESTED');
    expect(s.payouts, 'refund in progress: no seller payout').toHaveLength(0);
  } else {
    expect(row.status).toBe('COMPLETED');
    expect(s.payouts).toHaveLength(1);
    expect(await db().refund.count({ where: { orderId: order.id } })).toBe(0);
  }
});

test('a refund asked for past the window is denied and the sale settles at once', async ({ api, buyer, seller, world }) => {
  const item = await world.listItem(seller, { title: 'Settle late', price: 200 });
  await world.fund(buyer, 300);
  const order = await world.buy(buyer, item.id);
  // Past the 24 h window while still HELD (the hold release has not run yet): local DB only.
  await db().order.update({ where: { id: order.id }, data: { createdAt: new Date(Date.now() - 25 * 3600_000) } });
  const res = await api.post('/api/refunds', { headers: buyer.headers, data: { orderId: order.id, reason: 'Returned after pickup, late' } });
  expect(res.status(), await res.text()).toBe(201);
  expect((await res.json()).refund.status).toBe('DENIED');
  const row = await db().order.findUnique({ where: { id: order.id }, include: { item: true } });
  expect(row.status).toBe('COMPLETED');
  expect(row.item.status).toBe('SOLD');
  const s = await settlement(order.id);
  expect(s.payouts).toHaveLength(1);
  expect(s.refunds).toHaveLength(0);
});
