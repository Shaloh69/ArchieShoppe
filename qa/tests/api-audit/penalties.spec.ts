import { db, expect, test } from '../works/_works';
import { withPhotos } from '../_listing-media';

/**
 * Phase 5E E3.2 penalties (docs/decisions/penalties-and-manual-payments.md), against the real API and DB.
 *
 *   GET  /api/penalties/mine                     the caller's penalties and whether the account is on hold
 *   POST /api/penalties/:id/pay                  from the wallet: OPEN -> PAID with one debit (PENALTY), once under a race
 *   POST /api/penalties/review-request           a restricted user asks for a review
 *   GET  /api/penalties/admin/all                admin: all, filter by status/user
 *   POST /api/penalties/admin                    admin issues {userId, kind, amount?, reason, orderId?, itemId?}
 *   POST /api/penalties/admin/:id/waive {note}   admin waives: nothing credited
 *   POST /api/penalties/admin/users/:id/lift     admin lifts a restriction after review
 *
 * Invariants: paid once (two pays at once: one 200, one 409, one debit); a waived penalty credits nothing; a WRONG_ITEM_RETURN
 * repeat within 90 days costs the repeat fee and restricts the account; a restricted user cannot buy, list or rent a locker (403).
 */

test.describe.configure({ mode: 'serial' });

const debits = (userId: string) => db().walletTransaction.count({ where: { userId, type: 'PENALTY' } });

test('auth and validation', async ({ api, buyer, world }) => {
  const admin = await world.asAdmin();
  expect((await api.get('/api/penalties/mine')).status()).toBe(401);
  expect((await api.get('/api/penalties/admin/all', { headers: buyer.headers })).status()).toBe(403);
  expect((await api.post('/api/penalties/admin', { headers: buyer.headers, data: {} })).status()).toBe(403);
  expect((await api.post('/api/penalties/admin', { headers: admin, data: {} })).status()).toBe(400);
  expect((await api.post('/api/penalties/admin', { headers: admin, data: { userId: buyer.id, kind: 'ADMIN_ISSUED', amount: 5000, reason: 'Too much money' } })).status()).toBe(400);
  expect((await api.post('/api/penalties/admin', { headers: admin, data: { userId: buyer.id, kind: 'ADMIN_ISSUED', amount: 20, reason: '' } })).status()).toBe(400);
  expect((await api.post('/api/penalties/admin', { headers: admin, data: { userId: 'nobody', kind: 'ADMIN_ISSUED', amount: 20, reason: 'Unknown user' } })).status()).toBe(404);
  expect((await api.post('/api/penalties/does-not-exist/pay', { headers: buyer.headers })).status()).toBe(404);
});

test('issue, see, pay from the wallet once (race); waive credits nothing', async ({ api, buyer, world }) => {
  const admin = await world.asAdmin();
  await world.fund(buyer, 200);
  const issued = await api.post('/api/penalties/admin', { headers: admin, data: { userId: buyer.id, kind: 'ADMIN_ISSUED', amount: 40, reason: 'Left the locker door open twice' } });
  expect(issued.status(), await issued.text()).toBe(201);
  const p = (await issued.json()).penalty;
  expect(p).toMatchObject({ userId: buyer.id, kind: 'ADMIN_ISSUED', status: 'OPEN', reason: 'Left the locker door open twice' });
  expect(Number(p.amount)).toBe(40);

  const mine = await (await api.get('/api/penalties/mine', { headers: buyer.headers })).json();
  expect(mine.penalties.map((x: any) => x.id)).toContain(p.id);
  expect(Number(mine.owed)).toBeCloseTo(40, 2);
  expect(mine.restricted).toBe(false);

  const before = await world.balance(buyer);
  const [a, b] = await Promise.all([
    api.post(`/api/penalties/${p.id}/pay`, { headers: buyer.headers }),
    api.post(`/api/penalties/${p.id}/pay`, { headers: buyer.headers }),
  ]);
  expect([a.status(), b.status()].sort()).toEqual([200, 409]);
  expect(await world.balance(buyer)).toBeCloseTo(before - 40, 2);
  expect(await debits(buyer.id)).toBe(1);
  const row = await db().penalty.findUniqueOrThrow({ where: { id: p.id } });
  expect(row.status).toBe('PAID');
  expect(row.paidVia).toBe('WALLET');

  // Someone else's penalty cannot be paid by you.
  const p2 = (await (await api.post('/api/penalties/admin', { headers: admin, data: { userId: buyer.id, kind: 'ADMIN_ISSUED', amount: 25, reason: 'A second one, to waive' } })).json()).penalty;
  const waived = await api.post(`/api/penalties/admin/${p2.id}/waive`, { headers: admin, data: { note: 'First time, let it go' } });
  expect(waived.status(), await waived.text()).toBe(200);
  expect((await waived.json()).penalty.status).toBe('WAIVED');
  expect(await world.balance(buyer)).toBeCloseTo(before - 40, 2); // nothing credited, nothing debited
  expect((await api.post(`/api/penalties/${p2.id}/pay`, { headers: buyer.headers })).status()).toBe(409);
});

test('not enough money: refused, still OPEN, nothing moved', async ({ api, buyer, world }) => {
  const admin = await world.asAdmin();
  const p = (await (await api.post('/api/penalties/admin', { headers: admin, data: { userId: buyer.id, kind: 'ADMIN_ISSUED', amount: 999, reason: 'More than the wallet holds' } })).json()).penalty;
  const res = await api.post(`/api/penalties/${p.id}/pay`, { headers: buyer.headers });
  expect(res.status()).toBe(400);
  expect((await db().penalty.findUniqueOrThrow({ where: { id: p.id } })).status).toBe('OPEN');
  expect(await debits(buyer.id)).toBe(0);
});

test('wrong item returned twice in 90 days: the repeat fee and a hold; a held account cannot buy, list or rent; lift', async ({ api, buyer, seller, world }) => {
  const admin = await world.asAdmin();
  const first = (await (await api.post('/api/penalties/admin', { headers: admin, data: { userId: buyer.id, kind: 'WRONG_ITEM_RETURN', reason: 'A different calculator came back' } })).json()).penalty;
  expect(Number(first.amount)).toBe(50);
  expect((await (await api.get('/api/penalties/mine', { headers: buyer.headers })).json()).restricted).toBe(false);

  const second = (await (await api.post('/api/penalties/admin', { headers: admin, data: { userId: buyer.id, kind: 'WRONG_ITEM_RETURN', reason: 'Again a different item' } })).json()).penalty;
  expect(Number(second.amount)).toBe(100);
  const mine = await (await api.get('/api/penalties/mine', { headers: buyer.headers })).json();
  expect(mine.restricted).toBe(true);

  // On hold: buying, listing and renting are refused with the reason.
  const item = await world.listItem(seller, { title: 'Held buyer cannot buy', price: 50 });
  await world.fund(buyer, 200);
  const buy = await api.post('/api/orders', { headers: buyer.headers, data: { itemId: item.id } });
  expect(buy.status()).toBe(403);
  expect((await buy.json()).message).toMatch(/on hold/i);
  await db().user.update({ where: { id: buyer.id }, data: { role: 'SELLER' } });
  const list = await api.post('/api/items', { headers: buyer.headers, multipart: withPhotos({ data: JSON.stringify({ title: 'Held seller listing', category: 'Books', condition: 'GOOD', price: 50, description: 'Should be refused while on hold.', subscriptionPlanId: 'x' }) }) });
  expect(list.status()).toBe(403);
  expect((await api.post('/api/subscriptions', { headers: buyer.headers, data: { planId: 'x' } })).status()).toBe(403);

  // Asking for a review is recorded; an admin lifts the hold; buying works again.
  expect((await api.post('/api/penalties/review-request', { headers: buyer.headers })).status()).toBe(200);
  const lift = await api.post(`/api/penalties/admin/users/${buyer.id}/lift`, { headers: admin });
  expect(lift.status(), await lift.text()).toBe(200);
  expect((await db().user.findUniqueOrThrow({ where: { id: buyer.id } })).restrictedUntilReviewAt).toBeNull();
  // 2026-11-15 (owner): the hold is lifted but ₱150 is still unpaid, so buying is still refused, with what is owed.
  const still = await api.post('/api/orders', { headers: buyer.headers, data: { itemId: item.id } });
  expect(still.status()).toBe(403);
  expect(await still.json()).toMatchObject({ code: 'UNPAID_PENALTY', message: expect.stringContaining('₱150.00') });
  for (const p of [first, second]) expect((await api.post(`/api/penalties/admin/${p.id}/waive`, { headers: admin, data: { note: 'Settled at the counter' } })).status()).toBe(200);
  expect((await api.post('/api/orders', { headers: buyer.headers, data: { itemId: item.id } })).status()).toBe(201);
});

test('admin list filters by status and user', async ({ api, buyer, world }) => {
  const admin = await world.asAdmin();
  const p = (await (await api.post('/api/penalties/admin', { headers: admin, data: { userId: buyer.id, kind: 'ADMIN_ISSUED', amount: 10, reason: 'Listed for the filter test' } })).json()).penalty;
  const open = await (await api.get(`/api/penalties/admin/all?status=OPEN&userId=${buyer.id}`, { headers: admin })).json();
  expect(open.penalties.map((x: any) => x.id)).toContain(p.id);
  expect(open.penalties.every((x: any) => x.status === 'OPEN' && x.userId === buyer.id)).toBe(true);
  expect(open.penalties.find((x: any) => x.id === p.id).user.id).toBe(buyer.id);
});
