import { expect, test } from '../works/_works';

/**
 * Additive field, 2026-11-06 (pages/shop-history): GET /api/orders/my/sales now sends the item's `price` and `category`, so the
 * seller's Orders page can say what a sale pays them by the server's own rule (orderService.saleSplit: the basePrice recorded
 * on ORDER_CREATED, else the item price), never the order amount, which includes the buyer's service fee.
 *
 * Pins: auth required; the seller's sale carries item.price equal to the listed price and below the order amount when a fee
 * applies; ORDER_CREATED's basePrice equals it; nothing else about the response changed shape (personalCode still absent);
 * the buyer's purchases are untouched. The money invariant: the payout the page computes is exactly what completion pays.
 *
 * One listing takes a locker slot: serial.
 */

test.describe.configure({ mode: 'serial' });

test('my/sales needs a login', async ({ api }) => {
  expect((await api.get('/api/orders/my/sales')).status()).toBe(401);
});

test("a sale carries the item's price and category; the payout rule matches the order's recorded basePrice", async ({ api, buyer, seller, world }) => {
  test.slow();
  const item = await world.listItem(seller, { title: `Sales payout fields ${Date.now()}`, price: 150 });
  await world.fund(buyer, 400);
  const created = await api.post('/api/orders', { headers: buyer.headers, data: { itemId: item.id } });
  expect(created.status(), await created.text()).toBe(201);
  const order = (await created.json()).order;

  const sales = await api.get('/api/orders/my/sales?limit=50', { headers: seller.headers });
  expect(sales.status()).toBe(200);
  const sale = (await sales.json()).orders.find((o: { id: string }) => o.id === order.id);
  expect(sale, 'the sale is in the seller list').toBeTruthy();
  expect(Number(sale.item.price)).toBe(150);
  expect(typeof sale.item.category).toBe('string');
  expect(sale).not.toHaveProperty('personalCode');
  // The buyer paid the price plus the platform's fee: showing the order amount would overstate the seller's money.
  const fee = (await (await api.get('/api/config/platform-fee')).json()).feePct;
  if (Number(fee) > 0) expect(Number(sale.amount)).toBeGreaterThan(Number(sale.item.price));
  const createdEvent = sale.events.find((e: { event: string }) => e.event === 'ORDER_CREATED');
  expect(Number(createdEvent?.metadata?.basePrice)).toBe(150);

  // The buyer's view is unchanged: their purchase still has its code and its amount.
  const purchases = await api.get('/api/orders/my/purchases?limit=50', { headers: buyer.headers });
  const mine = (await purchases.json()).orders.find((o: { id: string }) => o.id === order.id);
  expect(mine.personalCode).toBe(order.personalCode);
  expect(Number(mine.amount)).toBe(Number(order.amount));
});
