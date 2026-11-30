import { db, expect, test } from '../works/_works';

/**
 * Money going BACK to people, audited end to end (owner 2026-11-11: "Analyze the return money etc process if they are returned
 * properly and logged properly"). For each path that returns money it asserts, against the real API and DB:
 *   - the exact pesos (the buyer gets back what was paid, a split adds up to the order to the centavo),
 *   - the ledger row (type, amount, referenceId) that explains the balance,
 *   - the audit row and the order's own timeline event,
 *   - the item's state afterwards (only on sale when it is really back in its locker),
 *   - /money's books check: the difference is the same before and after (no peso created or lost).
 * Serial: the books check is global.
 */

test.describe.configure({ mode: 'serial', timeout: 120_000 });

const round2 = (n: number) => Math.round(n * 100) / 100;

async function books(api: any, admin: Record<string, string>) {
  const res = await api.get('/api/reports/money', { headers: admin });
  expect(res.status()).toBe(200);
  return Number((await res.json()).books.difference);
}

const ledger = (userId: string, referenceId: string) =>
  db().walletTransaction.findMany({ where: { userId, referenceId }, orderBy: { createdAt: 'asc' }, select: { type: true, amount: true } });

test('a FULL refund returns exactly what the buyer paid, logged in the ledger, the audit and the order timeline; books unchanged', async ({ api, buyer, seller, world }) => {
  const admin = await world.asAdmin();
  const item = await world.listItem(seller, { title: 'Money audit: full refund', price: 133.33 });
  await world.fund(buyer, 500);
  const booksBefore = await books(api, admin);
  const start = await world.balance(buyer);
  const sellerStart = await world.balance(seller);

  const order = await world.buy(buyer, item.id);
  const paid = Number(order.amount);
  expect(await world.balance(buyer)).toBeCloseTo(start - paid, 2);
  const refund = await world.requestRefund(buyer, order.id, 'Money audit: changed my mind about it');
  // The buyer brings it back at the kiosk: REQUESTED -> PROCESSING.
  const back = await api.post('/api/orders/kiosk-return', { data: { code: (await db().order.findUniqueOrThrow({ where: { id: order.id } })).personalCode } });
  expect(back.status(), await back.text()).toBe(200);
  const res = await api.post(`/api/refunds/${refund.id}/process`, { headers: admin, data: { approved: true, adminNotes: 'Money audit' } });
  expect(res.status(), await res.text()).toBe(200);

  expect(await world.balance(buyer)).toBeCloseTo(start, 2); // every centavo back
  expect(await world.balance(seller)).toBeCloseTo(sellerStart, 2);
  expect((await ledger(buyer.id, refund.id)).map((r: any) => [r.type, Number(r.amount)])).toEqual([['REFUND', paid]]);
  expect(await db().auditLog.count({ where: { entity: refund.id, action: 'REFUND_APPROVED' } })).toBe(1);
  expect((await db().order.findUniqueOrThrow({ where: { id: order.id } })).status).toBe('REFUNDED');
  const events = (await db().orderEvent.findMany({ where: { orderId: order.id } })).map((e: any) => e.event);
  expect(events, 'the order timeline records the refund decision').toEqual(expect.arrayContaining([expect.stringMatching(/REFUND/)]));
  // Owner 2026-12-01: back in its locker but reported damaged, so off sale (DRAFT) until the seller deals with it.
  expect(await db().item.findUniqueOrThrow({ where: { id: item.id } })).toMatchObject({ status: 'DRAFT', returnedDamagedAt: expect.any(Date) });
  expect(await books(api, admin)).toBeCloseTo(booksBefore, 2);
});

test('a PARTIAL refund splits the order to the centavo (buyer + seller = paid), both logged; books unchanged', async ({ api, buyer, seller, world }) => {
  const admin = await world.asAdmin();
  const item = await world.listItem(seller, { title: 'Money audit: partial refund', price: 10.1 });
  await world.fund(buyer, 200);
  const booksBefore = await books(api, admin);
  const buyerStart = await world.balance(buyer);
  const sellerStart = await world.balance(seller);
  const order = await world.buy(buyer, item.id);
  const paid = Number(order.amount);
  // 13 hours after the purchase: the PARTIAL policy (75 / 25).
  await db().order.update({ where: { id: order.id }, data: { createdAt: new Date(Date.now() - 13 * 3_600_000) } });
  const refund = await world.requestRefund(buyer, order.id, 'Money audit: not what I expected');
  expect((await db().refund.findUniqueOrThrow({ where: { id: refund.id } })).policy).toBe('PARTIAL');
  const res = await api.post(`/api/refunds/${refund.id}/process`, { headers: admin, data: { approved: true, adminNotes: 'Money audit partial' } });
  expect(res.status(), await res.text()).toBe(200);

  const toBuyer = round2((await world.balance(buyer)) - (buyerStart - paid));
  const toSeller = round2((await world.balance(seller)) - sellerStart);
  expect(round2(toBuyer + toSeller), 'the split adds up to what was paid').toBe(round2(paid));
  expect(toBuyer).toBeCloseTo(paid * 0.75, 1);
  const rows = [...(await ledger(buyer.id, refund.id)), ...(await ledger(seller.id, refund.id))].map((r: any) => [r.type, Number(r.amount)]);
  expect(rows).toEqual([['PARTIAL_REFUND', toBuyer], ['SELLER_PAYOUT', toSeller]]);
  const stored = await db().refund.findUniqueOrThrow({ where: { id: refund.id } });
  expect(round2(Number(stored.buyerRefundAmount) + Number(stored.sellerFeeAmount))).toBe(round2(paid));
  expect(await books(api, admin)).toBeCloseTo(booksBefore, 2);
});

test('a refund approved BEFORE the item came back does not put the item on sale (it is not in the locker)', async ({ api, buyer, seller, world }) => {
  const admin = await world.asAdmin();
  const item = await world.listItem(seller, { title: 'Money audit: approved before return', price: 90 });
  await world.fund(buyer, 200);
  const order = await world.buy(buyer, item.id);
  const refund = await world.requestRefund(buyer, order.id, 'Money audit: never returned yet');
  expect((await db().refund.findUniqueOrThrow({ where: { id: refund.id } })).status).toBe('REQUESTED');
  const res = await api.post(`/api/refunds/${refund.id}/process`, { headers: admin, data: { approved: true, adminNotes: 'approved before return' } });
  expect(res.status(), await res.text()).toBe(200);
  const after = await db().item.findUniqueOrThrow({ where: { id: item.id } });
  expect(after.status, 'an item the buyer still holds must not be sold again').not.toBe('ACTIVE');
});

test('a refund decision tells the seller too', async ({ api, buyer, seller, world }) => {
  const admin = await world.asAdmin();
  const item = await world.listItem(seller, { title: 'Money audit: seller told', price: 80 });
  await world.fund(buyer, 200);
  const order = await world.buy(buyer, item.id);
  const refund = await world.requestRefund(buyer, order.id, 'Money audit: seller should hear');
  const since = new Date(Date.now() - 1000);
  expect((await api.post(`/api/refunds/${refund.id}/process`, { headers: admin, data: { approved: false, adminNotes: 'denied' } })).status()).toBe(200);
  expect(await db().notification.count({ where: { userId: seller.id, kind: 'REFUND_DECIDED', createdAt: { gte: since } } })).toBe(1);
});

test('a denied cashout returns the exact amount with a CASHOUT_RETURN row; books unchanged', async ({ api, buyer, world }) => {
  const admin = await world.asAdmin();
  await world.fund(buyer, 300);
  const booksBefore = await books(api, admin);
  const start = await world.balance(buyer);
  const req = await api.post('/api/wallet/cashout', { headers: buyer.headers, data: { amount: 150.55, method: 'GCASH', accountNumber: '09171234567', accountName: 'Works Buyer' } });
  expect(req.status(), await req.text()).toBe(201);
  const id = (await req.json()).request.id;
  expect(await world.balance(buyer)).toBeCloseTo(start - 150.55, 2);
  const deny = await api.post(`/api/cashouts/${id}/deny`, { headers: admin, data: { adminNotes: 'Money audit: wrong number' } });
  expect(deny.status(), await deny.text()).toBe(200);
  expect(await world.balance(buyer)).toBeCloseTo(start, 2);
  const rows = (await db().walletTransaction.findMany({ where: { userId: buyer.id, referenceId: id }, orderBy: { createdAt: 'asc' } })).map((r: any) => [r.type, Number(r.amount)]);
  expect(rows).toEqual([['CASHOUT', 150.55], ['CASHOUT_RETURN', 150.55]]);
  expect(await books(api, admin)).toBeCloseTo(booksBefore, 2);
});

test('a penalty paid from the wallet is logged once and the books stay balanced (it becomes earned)', async ({ api, buyer, world }) => {
  const admin = await world.asAdmin();
  await world.fund(buyer, 100);
  const booksBefore = await books(api, admin);
  const start = await world.balance(buyer);
  const issued = await api.post('/api/penalties/admin', { headers: admin, data: { userId: buyer.id, kind: 'ADMIN_ISSUED', amount: 35.5, reason: 'Money audit penalty' } });
  expect(issued.status(), await issued.text()).toBe(201);
  const pid = (await issued.json()).penalty.id;
  expect((await api.post(`/api/penalties/${pid}/pay`, { headers: buyer.headers })).status()).toBe(200);
  expect(await world.balance(buyer)).toBeCloseTo(start - 35.5, 2);
  expect((await ledger(buyer.id, pid)).map((r: any) => [r.type, Number(r.amount)])).toEqual([['PENALTY', 35.5]]);
  expect(await books(api, admin)).toBeCloseTo(booksBefore, 2);
});

// ── Phase 5E E11.19: the buyer cancels before pickup (owner 2026-11-11: free, the money returned) ────────────────────────────

test('cancel before pickup: free, every peso back, logged, the item back on sale, the seller told, the code dead; books unchanged', async ({ api, buyer, seller, world }) => {
  const admin = await world.asAdmin();
  const item = await world.listItem(seller, { title: 'Money audit: cancelled', price: 77.77 });
  await world.fund(buyer, 300);
  const booksBefore = await books(api, admin);
  const start = await world.balance(buyer);
  const order = await world.buy(buyer, item.id);
  const code = (await db().order.findUniqueOrThrow({ where: { id: order.id } })).personalCode;
  const since = new Date(Date.now() - 1000);

  const res = await api.post(`/api/orders/${order.id}/cancel`, { headers: buyer.headers });
  expect(res.status(), await res.text()).toBe(200);
  const body = await res.json();
  expect(body.refunded).toBeCloseTo(Number(order.amount), 2);
  expect(body.order.personalCode).toBeUndefined();

  expect(await world.balance(buyer)).toBeCloseTo(start, 2);
  expect((await ledger(buyer.id, order.id)).map((r: any) => r.type)).toEqual(['PURCHASE', 'REFUND']);
  expect((await db().order.findUniqueOrThrow({ where: { id: order.id } })).status).toBe('CANCELLED');
  expect((await db().orderEvent.findMany({ where: { orderId: order.id } })).map((e: any) => e.event)).toContain('ORDER_CANCELLED');
  expect(await db().auditLog.count({ where: { entity: order.id, action: 'ORDER_CANCELLED' } })).toBe(1);
  expect((await db().item.findUniqueOrThrow({ where: { id: item.id } })).status).toBe('ACTIVE');
  expect(await db().notification.count({ where: { userId: seller.id, kind: 'ORDER_CANCELLED', createdAt: { gte: since } } })).toBe(1);
  const pickup = await api.post('/api/orders/verify-personal-code', { data: { code, open: false } });
  expect(pickup.status(), 'a cancelled order\'s code no longer opens the locker').toBeGreaterThanOrEqual(400);
  expect(await books(api, admin)).toBeCloseTo(booksBefore, 2);
});

test('cancel is refused once the locker was opened for the buyer, for someone else\'s order, and twice; credited once', async ({ api, buyer, seller, world }) => {
  const item = await world.listItem(seller, { title: 'Money audit: cancel refused', price: 60 });
  await world.fund(buyer, 300);
  const order = await world.buy(buyer, item.id);

  expect((await api.post(`/api/orders/${order.id}/cancel`, { headers: seller.headers })).status()).toBe(403);
  expect((await api.post(`/api/orders/${order.id}/cancel`)).status()).toBe(401);

  // Two cancels at once: one 200, one 409, the buyer credited once.
  const before = await world.balance(buyer);
  const [a, b] = await Promise.all([1, 2].map(() => api.post(`/api/orders/${order.id}/cancel`, { headers: buyer.headers })));
  expect([a.status(), b.status()].sort()).toEqual([200, 409]);
  expect(await world.balance(buyer)).toBeCloseTo(before + Number(order.amount), 2);
  expect((await ledger(buyer.id, order.id)).filter((r: any) => r.type === 'REFUND')).toHaveLength(1);

  // A second order whose locker was already opened for the buyer (a pickup): cancel refused, nothing moves.
  const item2 = await world.listItem(seller, { title: 'Money audit: opened', price: 60 });
  const order2 = await world.buy(buyer, item2.id);
  await db().lockerOpening.create({ data: { slotId: item2.slotId, role: 'BUYER', userId: buyer.id, orderId: order2.id, itemId: item2.id, delivered: true } });
  const held = await world.balance(buyer);
  const refused = await api.post(`/api/orders/${order2.id}/cancel`, { headers: buyer.headers });
  expect(refused.status()).toBe(409);
  expect((await refused.json()).message).toMatch(/refund/i);
  expect(await world.balance(buyer)).toBeCloseTo(held, 2);
  expect((await db().order.findUniqueOrThrow({ where: { id: order2.id } })).status).toBe('HELD');
});
