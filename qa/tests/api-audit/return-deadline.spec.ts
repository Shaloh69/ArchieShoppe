import { db, expect, test } from '../works/_works';

/**
 * Phase 5E E1.1, the return deadline (docs/decisions/return-deadline.md).
 *
 *   cron (every 5 min, beside the hold release)    expireUnreturnedRefunds()
 *   POST /api/refunds/expire-overdue (admin, new)  the same sweep, run now
 *
 * A refund REQUESTED whose item is not back within `return_window_hours` (platform config, default 24) of the request expires:
 * refund DENIED "Not returned in time", one RETURN_EXPIRED order event, the sale settles once (completeOrder: item SOLD, one
 * SELLER_PAYOUT, one COMMISSION), buyer and seller notified. A return that reached the system first (PROCESSING) is never
 * expired, nor one the buyer started at the kiosk in the last 15 minutes. Invariant under a race with a return at the same
 * moment: exactly one of {PROCESSING, DENIED}, the seller paid at most once and only when DENIED.
 * Each test takes locker slots and the sweep is global: serial.
 */

test.describe.configure({ mode: 'serial' });

const HOUR = 3600_000;

async function refundedOrder(world: any, buyer: any, seller: any, title: string) {
  const item = await world.listItem(seller, { title, price: 200 });
  await world.fund(buyer, 300);
  const { id } = await world.buy(buyer, item.id);
  const order = await db().order.findUniqueOrThrow({ where: { id } });
  const refund = await world.requestRefund(buyer, order.id);
  return { item, order, refund } as { item: { id: string }; order: { id: string; personalCode: string; slotId: string }; refund: { id: string } };
}

const backdate = (refundId: string, hours: number) =>
  db().refund.update({ where: { id: refundId }, data: { requestedAt: new Date(Date.now() - hours * HOUR) } });

const payouts = (orderId: string) => db().walletTransaction.count({ where: { referenceId: orderId, type: 'SELLER_PAYOUT' } });
const commissions = (orderId: string) => db().walletTransaction.count({ where: { referenceId: orderId, type: 'COMMISSION' } });
const events = (orderId: string, event: string) => db().orderEvent.count({ where: { orderId, event } });

test('expire-overdue: admin only', async ({ api, buyer }) => {
  expect((await api.post('/api/refunds/expire-overdue')).status()).toBe(401);
  expect((await api.post('/api/refunds/expire-overdue', { headers: buyer.headers })).status()).toBe(403);
});

test('an overdue refund expires once: DENIED, the sale settles once, both parties told', async ({ api, buyer, seller, world }) => {
  const { item, order, refund } = await refundedOrder(world, buyer, seller, 'Return overdue');
  const buyerBefore = await world.balance(buyer);
  await backdate(refund.id, 25);

  const res = await api.post('/api/refunds/expire-overdue', { headers: await world.asAdmin() });
  expect(res.status(), await res.text()).toBe(200);
  const body = await res.json();
  expect(body.refundIds).toContain(refund.id);
  expect(body.windowHours).toBe(24);

  const row = await db().refund.findUniqueOrThrow({ where: { id: refund.id } });
  expect(row.status).toBe('DENIED');
  expect(row.adminNotes).toBe('Not returned in time');
  expect(row.processedAt).not.toBeNull();
  expect((await db().order.findUniqueOrThrow({ where: { id: order.id } })).status).toBe('COMPLETED');
  expect((await db().item.findUniqueOrThrow({ where: { id: item.id } })).status).toBe('SOLD');
  expect(await payouts(order.id)).toBe(1);
  expect(await commissions(order.id)).toBe(1);
  expect(await events(order.id, 'RETURN_EXPIRED')).toBe(1);
  expect(await world.balance(buyer)).toBeCloseTo(buyerBefore, 2); // the buyer gets nothing back

  const told = await db().notification.findMany({ where: { userId: { in: [buyer.id, seller.id] } }, orderBy: { createdAt: 'asc' } });
  expect(told.some((n: any) => n.userId === buyer.id && n.kind === 'REFUND_DECIDED' && /not returned in time/i.test(n.title))).toBe(true);
  expect(told.some((n: any) => n.userId === seller.id && n.kind === 'ORDER_COMPLETED' && /return window/i.test(n.body))).toBe(true);

  // A second sweep (the cron's next tick) changes nothing.
  const again = await (await api.post('/api/refunds/expire-overdue', { headers: await world.asAdmin() })).json();
  expect(again.refundIds).not.toContain(refund.id);
  expect(await payouts(order.id)).toBe(1);
  expect(await events(order.id, 'RETURN_EXPIRED')).toBe(1);
});

test('not expired: a returned item, a return started at the kiosk (until 15 minutes pass)', async ({ api, buyer, seller, world }) => {
  const admin = await world.asAdmin();
  const sweep = async () => (await (await api.post('/api/refunds/expire-overdue', { headers: admin })).json()).refundIds as string[];

  // Returned (PROCESSING) long ago: the admin decides it, never the deadline.
  const returned = await refundedOrder(world, buyer, seller, 'Return already back');
  expect((await api.post('/api/orders/kiosk-return', { data: { code: returned.order.personalCode } })).status()).toBe(200);
  await backdate(returned.refund.id, 30);
  // Started at the kiosk (code entered) 25 h after the request: the buyer is at the locker now.
  const started = await refundedOrder(world, buyer, seller, 'Return in progress');
  await backdate(started.refund.id, 25);
  expect((await api.post('/api/orders/verify-personal-code', { data: { code: started.order.personalCode, open: false } })).status()).toBe(200);

  let ids = await sweep();
  for (const r of [returned, started]) expect(ids).not.toContain(r.refund.id);
  expect((await db().refund.findUniqueOrThrow({ where: { id: returned.refund.id } })).status).toBe('PROCESSING');
  expect((await db().refund.findUniqueOrThrow({ where: { id: started.refund.id } })).status).toBe('REQUESTED');
  expect(await payouts(started.order.id)).toBe(0);

  // The kiosk visit is over 15 minutes old: now it expires.
  await db().auditLog.updateMany({
    where: { action: 'BUYER_KIOSK_ACCESS', actor: buyer.id },
    data: { createdAt: new Date(Date.now() - 20 * 60_000) },
  });
  ids = await sweep();
  expect(ids).toContain(started.refund.id);
  expect(ids).not.toContain(returned.refund.id);
});

test('not expired: a fresh request; the window is the return_window_hours config', async ({ api, buyer, seller, world }) => {
  const admin = await world.asAdmin();
  const fresh = await refundedOrder(world, buyer, seller, 'Return fresh');
  expect((await (await api.post('/api/refunds/expire-overdue', { headers: admin })).json()).refundIds).not.toContain(fresh.refund.id);

  // At 48 h, a 25 h old request is still inside the window.
  await backdate(fresh.refund.id, 25);
  await db().platformConfig.upsert({ where: { key: 'return_window_hours' }, update: { value: '48' }, create: { key: 'return_window_hours', value: '48' } });
  try {
    const res = await (await api.post('/api/refunds/expire-overdue', { headers: admin })).json();
    expect(res.windowHours).toBe(48);
    expect(res.refundIds).not.toContain(fresh.refund.id);
    expect((await db().refund.findUniqueOrThrow({ where: { id: fresh.refund.id } })).status).toBe('REQUESTED');
  } finally {
    await db().platformConfig.deleteMany({ where: { key: 'return_window_hours' } });
  }
  // Back to the 24 h default: it expires.
  expect((await (await api.post('/api/refunds/expire-overdue', { headers: admin })).json()).refundIds).toContain(fresh.refund.id);
});

test('race: a return and the deadline at the same moment, exactly one wins; two sweeps at once settle once', async ({ api, buyer, seller, world }) => {
  const admin = await world.asAdmin();
  // The return is sent after a growing delay, so early rounds land inside the sweep and late ones after it: both winners
  // are exercised, and whichever wins, the invariant holds.
  const delays = [0, 0, 5, 20, 80, 400];
  const seen = new Set<string>();
  for (let i = 0; i < delays.length; i++) {
    const { item, order, refund } = await refundedOrder(world, buyer, seller, `Return race ${i}`);
    await backdate(refund.id, 25);

    const [ret, sw1, sw2] = await Promise.all([
      new Promise((r) => setTimeout(r, delays[i])).then(() => api.post('/api/orders/kiosk-return', { data: { code: order.personalCode } })),
      api.post('/api/refunds/expire-overdue', { headers: admin }),
      api.post('/api/refunds/expire-overdue', { headers: admin }),
    ]);
    expect([200, 404, 409]).toContain(ret.status());
    expect(sw1.status()).toBe(200);
    expect(sw2.status()).toBe(200);

    const status = (await db().refund.findUniqueOrThrow({ where: { id: refund.id } })).status;
    expect(['PROCESSING', 'DENIED']).toContain(status);
    seen.add(status);
    console.log(`race round ${i} (+${delays[i]} ms): ${status} (kiosk-return ${ret.status()})`);
    if (status === 'PROCESSING') {
      // The return won: nothing settled, the kiosk was told it is back, no expiry trace.
      expect(ret.status()).toBe(200);
      expect(await payouts(order.id)).toBe(0);
      expect(await events(order.id, 'RETURN_EXPIRED')).toBe(0);
      expect(await events(order.id, 'ITEM_RETURNED')).toBe(1);
      expect((await db().order.findUniqueOrThrow({ where: { id: order.id } })).status).toBe('REFUND_REQUESTED');
    } else {
      // The deadline won: settled exactly once, and the kiosk was not told "returned".
      expect(ret.status()).not.toBe(200);
      expect(await payouts(order.id)).toBe(1);
      expect(await commissions(order.id)).toBe(1);
      expect(await events(order.id, 'RETURN_EXPIRED')).toBe(1);
      expect(await events(order.id, 'ITEM_RETURNED')).toBe(0);
      expect((await db().item.findUniqueOrThrow({ where: { id: item.id } })).status).toBe('SOLD');
    }
    const swept = [...(await sw1.json()).refundIds, ...(await sw2.json()).refundIds].filter((id: string) => id === refund.id);
    expect(swept.length).toBe(status === 'DENIED' ? 1 : 0);
    // Test housekeeping only: free the locker for the next round (six lockers locally, a sold item keeps its slot).
    const freed = await db().item.update({ where: { id: item.id }, data: { slotId: null } });
    // ...and its rental (Phase 5E E2: a locker someone rents is not free even when empty).
    if (freed.lockerSubscriptionId) {
      await db().lockerSubscription.update({ where: { id: freed.lockerSubscriptionId }, data: { status: 'ENDED', activeSlotId: null } });
    }
  }
  expect([...seen].sort(), 'both outcomes should have been exercised').toEqual(['DENIED', 'PROCESSING']);
});

test('E1.4: the buyer and seller order lists carry the refund return deadline (additive field)', async ({ api, buyer, seller, world }) => {
  const { order, refund } = await refundedOrder(world, buyer, seller, 'Return deadline on lists');
  const row = await db().refund.findUniqueOrThrow({ where: { id: refund.id } });
  const expected = new Date(row.requestedAt.getTime() + 24 * HOUR).toISOString();

  const purchases = await (await api.get('/api/orders/my/purchases?limit=50', { headers: buyer.headers })).json();
  const bought = purchases.orders.find((o: any) => o.id === order.id);
  expect(bought.refund).toMatchObject({ id: refund.id, status: 'REQUESTED', returnDeadline: expected });

  const sales = await (await api.get('/api/orders/my/sales?limit=50', { headers: seller.headers })).json();
  const sold = sales.orders.find((o: any) => o.id === order.id);
  expect(sold.refund?.returnDeadline).toBe(expected);
  // Nothing about the pickup or seller code leaks through the new field's path.
  expect(JSON.stringify(sold)).not.toContain(order.personalCode);

  // An order with no refund has no refund object (unchanged).
  const item2 = await world.listItem(seller, { title: 'No refund on list', price: 100 });
  await world.fund(buyer, 200);
  const plain = await world.buy(buyer, item2.id);
  const again = await (await api.get('/api/orders/my/purchases?limit=50', { headers: buyer.headers })).json();
  expect(again.orders.find((o: any) => o.id === plain.id).refund ?? null).toBeNull();
});
