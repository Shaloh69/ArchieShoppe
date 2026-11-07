import { db, expect, test } from '../works/_works';

/**
 * The kiosk return marks the item as back in its locker (2026-11-08, docs/decisions/kiosk-return-process.md).
 *
 *   POST /api/orders/kiosk-return {code}            new, additive: a return finished without a photo
 *   POST /api/lockers/:slot/kiosk-capture (RETURN)  existing: a return photo now does the same
 *   POST /api/orders/verify-personal-code           existing: on a return it also says what the buyer gets back (`refund`)
 *
 * Invariants: the refund moves REQUESTED -> PROCESSING once (one ITEM_RETURNED order event however often the kiosk calls);
 * no money moves at the kiosk; the admin decision from PROCESSING still credits the buyer exactly once.
 * Each test lists an item and takes a locker slot: serial.
 */

test.describe.configure({ mode: 'serial' });

const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
);

/** world.buy answers the order's id; the pickup code and locker are read from the DB row. */
async function buyOrder(world: { buy: (b: any, id: string) => Promise<{ id: string }> }, buyer: unknown, itemId: string) {
  const { id } = await world.buy(buyer, itemId);
  return db().order.findUniqueOrThrow({ where: { id } }) as Promise<{ id: string; personalCode: string; slotId: string; amount: unknown }>;
}

const returnedEvents = (orderId: string) => db().orderEvent.count({ where: { orderId, event: 'ITEM_RETURNED' } });

test('verify-personal-code: a return says what the buyer gets back; a pickup has no refund field', async ({ api, buyer, seller, world }) => {
  const item = await world.listItem(seller, { title: 'Return verify', price: 200 });
  await world.fund(buyer, 300);
  const order = await buyOrder(world, buyer, item.id);

  const pickup = await api.post('/api/orders/verify-personal-code', { data: { code: order.personalCode, open: false } });
  expect(pickup.status()).toBe(200);
  expect((await pickup.json()).refund).toBeUndefined();

  await world.requestRefund(buyer, order.id);
  const ret = await api.post('/api/orders/verify-personal-code', { data: { code: order.personalCode.toLowerCase(), open: false } });
  expect(ret.status()).toBe(200);
  const body = await ret.json();
  expect(body.order.status).toBe('REFUND_REQUESTED');
  expect(body.refund).toMatchObject({ status: 'REQUESTED', policy: 'FULL' });
  // FULL policy: everything the buyer paid (the price plus the service fee) comes back.
  expect(Number(body.refund.buyerRefundAmount)).toBeCloseTo(Number(order.amount), 2);
});

test('kiosk-return: validation, wrong code, and an order with no refund requested are refused', async ({ api, buyer, seller, world }) => {
  expect((await api.post('/api/orders/kiosk-return', { data: {} })).status()).toBe(400);
  expect((await api.post('/api/orders/kiosk-return', { data: { code: '   ' } })).status()).toBe(400);
  expect((await api.post('/api/orders/kiosk-return', { data: { code: 'ZZZZZZ' } })).status()).toBe(404);

  const item = await world.listItem(seller, { title: 'Return not requested', price: 150 });
  await world.fund(buyer, 300);
  const order = await buyOrder(world, buyer, item.id);
  // HELD, no refund asked for: nothing to return.
  expect((await api.post('/api/orders/kiosk-return', { data: { code: order.personalCode } })).status()).toBe(404);
  expect(await returnedEvents(order.id)).toBe(0);
});

test('kiosk-return without a photo: refund PROCESSING once, no money moved; the admin approval credits once', async ({ api, buyer, seller, world }) => {
  const item = await world.listItem(seller, { title: 'Return no photo', price: 200 });
  await world.fund(buyer, 300);
  const order = await buyOrder(world, buyer, item.id);
  const refund = await world.requestRefund(buyer, order.id);
  const before = await world.balance(buyer);

  const first = await api.post('/api/orders/kiosk-return', { data: { code: order.personalCode } });
  expect(first.status(), await first.text()).toBe(200);
  const body = await first.json();
  expect(body.refund).toMatchObject({ id: refund.id, status: 'PROCESSING', policy: 'FULL' });
  expect(body.slotId).toBe(order.slotId);

  // The kiosk may call again (a retry, a double tap): still one event, still PROCESSING.
  const again = await api.post('/api/orders/kiosk-return', { data: { code: order.personalCode } });
  expect(again.status()).toBe(200);
  expect(await returnedEvents(order.id)).toBe(1);
  const event = await db().orderEvent.findFirst({ where: { orderId: order.id, event: 'ITEM_RETURNED' } });
  expect(event?.actor).toBe('KIOSK');
  expect((event?.metadata as { photo: boolean }).photo).toBe(false);

  // No money at the kiosk.
  expect(await world.balance(buyer)).toBeCloseTo(before, 2);
  expect((await db().refund.findUnique({ where: { id: refund.id } }))?.status).toBe('PROCESSING');

  // The admin decides from PROCESSING exactly as from REQUESTED: one credit of the refund amount.
  const approve = await api.post(`/api/refunds/${refund.id}/process`, { headers: await world.asAdmin(), data: { approved: true } });
  expect(approve.status(), await approve.text()).toBe(200);
  expect((await approve.json()).refund.status).toBe('APPROVED');
  expect(await world.balance(buyer)).toBeCloseTo(before + Number(order.amount), 2);
  const credits = await db().walletTransaction.count({ where: { referenceId: refund.id, type: 'REFUND' } });
  expect(credits).toBe(1);
});

test('a RETURN photo at the kiosk marks the item returned (photo: true) and links the capture', async ({ api, buyer, seller, world }) => {
  const item = await world.listItem(seller, { title: 'Return photo', price: 200 });
  await world.fund(buyer, 300);
  const order = await buyOrder(world, buyer, item.id);
  const refund = await world.requestRefund(buyer, order.id);

  const capture = await api.post(`/api/lockers/${order.slotId}/kiosk-capture`, {
    multipart: { code: order.personalCode, captureType: 'RETURN', image: { name: 'return.png', mimeType: 'image/png', buffer: PNG } },
  });
  expect(capture.status(), await capture.text()).toBe(201);
  const captureId = (await capture.json()).capture.id;

  expect((await db().refund.findUnique({ where: { id: refund.id } }))?.status).toBe('PROCESSING');
  const event = await db().orderEvent.findFirst({ where: { orderId: order.id, event: 'ITEM_RETURNED' } });
  expect(event?.metadata).toMatchObject({ captureId, photo: true });

  // A photo-less "done" afterwards adds nothing.
  expect((await api.post('/api/orders/kiosk-return', { data: { code: order.personalCode } })).status()).toBe(200);
  expect(await returnedEvents(order.id)).toBe(1);

  // Denied from PROCESSING: the sale settles as before (item SOLD), and the buyer is not refunded.
  const deny = await api.post(`/api/refunds/${refund.id}/process`, { headers: await world.asAdmin(), data: { approved: false, adminNotes: 'item damaged' } });
  expect(deny.status()).toBe(200);
  expect((await db().item.findUnique({ where: { id: item.id } }))?.status).toBe('SOLD');
  expect(await db().walletTransaction.count({ where: { referenceId: refund.id, type: { in: ['REFUND', 'PARTIAL_REFUND'] } } })).toBe(0);
});
