import { expect, test } from '../works/_works';

/**
 * Security fix, 2026-11-01 (found while building shop/elements/code-display). An order's
 * personalCode is the buyer's credential: POST /api/orders/verify-personal-code with it opens
 * the order's locker at the kiosk (pickup while HELD, the return while REFUND_REQUESTED). The
 * seller's reads of their own sales returned every column of the order, the code included:
 * GET /api/orders/my/sales, GET /api/orders/:id and GET /api/refunds/:id. A seller could read
 * the code, open the locker and take back an item the buyer had already paid for.
 *
 * Pins: the seller never sees the code on any of those reads; the buyer still does (the order
 * they created, their purchases, the order, their refund), which is how they pick up. The
 * mirror of seller-code-exposure.spec.ts (the seller's code hidden from everyone else).
 *
 * One listing per test takes a locker slot: serial.
 */

test.describe.configure({ mode: 'serial' });

test('a seller never sees the buyer pickup code; the buyer still does', async ({ api, buyer, seller, world }) => {
  test.slow();
  const item = await world.listItem(seller, { title: `Personal code exposure ${Date.now()}`, price: 120 });
  await world.fund(buyer, 200);
  const created = await api.post('/api/orders', { headers: buyer.headers, data: { itemId: item.id } });
  expect(created.status(), await created.text()).toBe(201);
  const order = (await created.json()).order;
  const code: string = order.personalCode;
  expect(code, 'the buyer gets their code when they buy').toMatch(/^[A-HJ-NP-Z2-9]{6}$/);

  // The seller: their sales list and the order itself.
  const sales = await api.get('/api/orders/my/sales', { headers: seller.headers });
  expect(sales.status()).toBe(200);
  const sale = (await sales.json()).orders.find((o: { id: string }) => o.id === order.id);
  expect(sale, 'the sale is in the seller list').toBeTruthy();
  expect(sale).not.toHaveProperty('personalCode');
  expect(await sales.text()).not.toContain(code);

  const asSeller = await api.get(`/api/orders/${order.id}`, { headers: seller.headers });
  expect(asSeller.status()).toBe(200);
  expect((await asSeller.json()).order ?? (await asSeller.json())).not.toHaveProperty('personalCode');
  expect(await asSeller.text()).not.toContain(code);

  // The buyer: their purchases and the order.
  const purchases = await api.get('/api/orders/my/purchases', { headers: buyer.headers });
  expect((await purchases.json()).orders.find((o: { id: string }) => o.id === order.id).personalCode).toBe(code);
  const asBuyer = await api.get(`/api/orders/${order.id}`, { headers: buyer.headers });
  expect(await asBuyer.text()).toContain(code);

  // A refund request: the code now opens the locker for the return. Same rule.
  const refund = await world.requestRefund(buyer, order.id);
  const refundAsSeller = await api.get(`/api/refunds/${refund.id}`, { headers: seller.headers });
  expect(refundAsSeller.status()).toBe(200);
  expect(await refundAsSeller.text()).not.toContain(code);
  const refundAsBuyer = await api.get(`/api/refunds/${refund.id}`, { headers: buyer.headers });
  expect(await refundAsBuyer.text()).toContain(code);

  // And the code still works where it should: the kiosk lookup.
  const kiosk = await api.post('/api/orders/verify-personal-code', { data: { code } });
  expect(kiosk.status(), await kiosk.text()).toBe(200);
});
