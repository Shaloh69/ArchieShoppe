import { db, expect, test } from '../works/_works';

/**
 * Good standing before transacting (owner, 2026-11-15: "if a user has an active penalty they should pay it first before they can
 * list or buy or do anything; the same with needs a verified ID first"). Against the real API and DB:
 * - an unpaid penalty refuses buying, listing, renting a locker and a cash-out with 403 UNPAID_PENALTY and the amount owed, and
 *   nothing is written (no order, no item, no rental, no cash-out, the wallet untouched); paying it lets the same purchase through;
 * - an unverified student ID refuses the same with 403 UNVERIFIED; approval lets it through;
 * - what gets an account back in good standing still works while blocked: a top-up request, paying the penalty, sending the ID.
 */

test.describe.configure({ mode: 'serial', timeout: 120_000 });

async function cheapestPlan(api: import('@playwright/test').APIRequestContext) {
  const body = await (await api.get('/api/lockers/plans')).json();
  const plans = (body.plans ?? body) as { id: string; price: string }[];
  return plans.sort((a, b) => Number(a.price) - Number(b.price))[0];
}

test('an unpaid penalty blocks buy, list, rent and cash-out until it is paid', async ({ api, buyer, seller, world }) => {
  const admin = await world.asAdmin();
  const item = await world.listItem(seller, { title: 'Good standing item', price: 100 });
  await world.fund(buyer, 600);
  const pen = (await (await api.post('/api/penalties/admin', { headers: admin, data: { userId: buyer.id, kind: 'ADMIN_ISSUED', amount: 40, reason: 'Left the locker door open after pickup' } })).json()).penalty;
  const balance = await world.balance(buyer);

  const buy = await api.post('/api/orders', { headers: buyer.headers, data: { itemId: item.id } });
  expect(buy.status()).toBe(403);
  const body = await buy.json();
  expect(body.code).toBe('UNPAID_PENALTY');
  expect(body.message).toContain('₱40.00');
  expect(await db().order.count({ where: { buyerId: buyer.id } })).toBe(0);

  const plan = await cheapestPlan(api);
  const rent = await api.post('/api/subscriptions', { headers: buyer.headers, data: { planId: plan.id } });
  expect(rent.status()).toBe(403);
  expect((await rent.json()).code).toBe('UNPAID_PENALTY');
  expect(await db().lockerSubscription.count({ where: { userId: buyer.id } })).toBe(0);

  const cash = await api.post('/api/wallet/cashout', { headers: buyer.headers, data: { amount: 100, method: 'GCASH', accountNumber: '09171234567', accountName: 'Works Buyer' } });
  expect(cash.status()).toBe(403);
  expect(await db().cashoutRequest.count({ where: { userId: buyer.id } })).toBe(0);
  expect(await world.balance(buyer)).toBeCloseTo(balance, 2);

  // A top-up request is still allowed (it is how a short wallet pays a penalty).
  expect((await api.post('/api/wallet/top-up', { headers: buyer.headers, data: { amount: 10000 } })).status()).toBeLessThan(400);

  // Pay it: the same purchase goes through.
  expect((await api.post(`/api/penalties/${pen.id}/pay`, { headers: buyer.headers })).status()).toBe(200);
  expect((await api.post('/api/orders', { headers: buyer.headers, data: { itemId: item.id } })).status()).toBe(201);
});

test('a seller with an unpaid penalty cannot list', async ({ api, seller, world }) => {
  const admin = await world.asAdmin();
  await api.post('/api/penalties/admin', { headers: admin, data: { userId: seller.id, kind: 'ADMIN_ISSUED', amount: 25, reason: 'Late drop-off of an approved listing' } });
  const before = await db().item.count({ where: { sellerId: seller.id } });
  // The fixture's own valid listing request: the API answers 403 with the unpaid penalty (the fixture expects 201).
  await expect(world.listItem(seller, { title: 'Blocked listing' })).rejects.toThrow(/UNPAID_PENALTY/);
  expect(await db().item.count({ where: { sellerId: seller.id } })).toBe(before);
});

test('an unverified student ID blocks buy and rent until an admin approves it; sending the ID still works', async ({ api, buyer, seller, world }) => {
  const admin = await world.asAdmin();
  const item = await world.listItem(seller, { title: 'Verified-only item', price: 90 });
  await world.fund(buyer, 400);
  await db().user.update({ where: { id: buyer.id }, data: { isVerified: false } });

  const buy = await api.post('/api/orders', { headers: buyer.headers, data: { itemId: item.id } });
  expect(buy.status()).toBe(403);
  const body = await buy.json();
  expect(body.code).toBe('UNVERIFIED');
  expect(body.message).toMatch(/student ID/);
  const plan = await cheapestPlan(api);
  expect((await api.post('/api/subscriptions', { headers: buyer.headers, data: { planId: plan.id } })).status()).toBe(403);
  expect(await db().order.count({ where: { buyerId: buyer.id } })).toBe(0);

  // Sending the ID is allowed, and an admin's approval lets the purchase through.
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
  const sent = await api.post('/api/verification', { headers: buyer.headers, multipart: { photo: { name: 'id.png', mimeType: 'image/png', buffer: png } } });
  expect(sent.status()).toBe(201);
  const id = (await sent.json()).request.id;
  expect((await api.post(`/api/verification/admin/${id}/decide`, { headers: admin, data: { approved: true } })).status()).toBe(200);
  expect((await api.post('/api/orders', { headers: buyer.headers, data: { itemId: item.id } })).status()).toBe(201);
});
