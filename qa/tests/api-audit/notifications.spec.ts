import { expect, test } from '../works/_works';

/**
 * /api/notifications (Phase 5D, additive; docs/decisions/notifications-feed.md).
 * Happy path, auth, validation, ownership, and the invariants: notifications are written after the real
 * event, a body never carries the pickup code, read state only moves one way and only for the owner.
 */
test.describe.configure({ mode: 'serial', timeout: 120_000 });

test('auth: every notifications route needs a session', async ({ api }) => {
  expect((await api.get('/api/notifications')).status()).toBe(401);
  expect((await api.post('/api/notifications/read-all')).status()).toBe(401);
  expect((await api.post('/api/notifications/abc/read')).status()).toBe(401);
});

test('a new account has none; a purchase notifies buyer and seller, never with the code', async ({ api, buyer, seller, world, created }) => {
  void created;
  const empty = await (await api.get('/api/notifications', { headers: buyer.headers })).json();
  expect(empty).toEqual({ notifications: [], unreadCount: 0 });

  await world.fund(buyer, 1000);
  const item = await world.listItem(seller, { title: 'Notif audit lamp', price: 120 });
  const order: any = await world.buy(buyer, item.id);

  const b = await (await api.get('/api/notifications', { headers: buyer.headers })).json();
  expect(b.unreadCount).toBe(b.notifications.filter((n: any) => n.readAt === null).length);
  const placed = b.notifications.find((n: any) => n.kind === 'ORDER_PLACED');
  expect(placed).toMatchObject({ title: 'Your order is ready to pick up', href: `/orders/${order.id}`, readAt: null });
  expect(JSON.stringify(b)).not.toContain(order.personalCode);
  const s = await (await api.get('/api/notifications', { headers: seller.headers })).json();
  expect(s.notifications.some((n: any) => n.kind === 'ORDER_SOLD')).toBe(true);
  expect(s.notifications.some((n: any) => n.kind === 'ORDER_PLACED')).toBe(false);

  // the seller cannot read or mark the buyer's notification
  expect((await api.post(`/api/notifications/${placed.id}/read`, { headers: seller.headers })).status()).toBe(404);
  const still = await (await api.get('/api/notifications?unread=1', { headers: buyer.headers })).json();
  expect(still.notifications.some((n: any) => n.id === placed.id)).toBe(true);
});

test('mark read: one at a time, idempotent, newest first, unread filter, limit; read-all; refund decision notifies the buyer', async ({ api, buyer, seller, world, created }) => {
  void created;
  await world.fund(buyer, 1000);
  const funded = await (await api.get('/api/notifications', { headers: buyer.headers })).json();
  expect(funded.notifications.map((n: any) => n.kind)).toEqual(['TOPUP_DECIDED']); // funding = an admin-approved top-up
  await api.post('/api/notifications/read-all', { headers: buyer.headers });
  const item = await world.listItem(seller, { title: 'Notif audit chair', price: 100 });
  const order: any = await world.buy(buyer, item.id);
  const admin = await world.asAdmin();
  expect((await api.post(`/api/orders/${order.id}/complete`, { headers: admin })).status()).toBe(200);

  const all = await (await api.get('/api/notifications', { headers: buyer.headers })).json();
  expect(all.notifications.map((n: any) => n.kind)).toEqual(['ORDER_COMPLETED', 'ORDER_PLACED', 'TOPUP_DECIDED']); // the read funding one stays listed
  expect(all.unreadCount).toBe(2);

  const limited = await (await api.get('/api/notifications?limit=1', { headers: buyer.headers })).json();
  expect(limited.notifications).toHaveLength(1);
  expect(limited.unreadCount).toBe(2);

  const first = all.notifications[1];
  const r1 = await (await api.post(`/api/notifications/${first.id}/read`, { headers: buyer.headers })).json();
  expect(r1.notification.readAt).toBeTruthy();
  const r2 = await (await api.post(`/api/notifications/${first.id}/read`, { headers: buyer.headers })).json();
  expect(r2.notification.readAt).toBe(r1.notification.readAt); // second read changes nothing
  const unread = await (await api.get('/api/notifications?unread=1', { headers: buyer.headers })).json();
  expect(unread.unreadCount).toBe(1);
  expect(unread.notifications).toHaveLength(1);

  expect((await api.post('/api/notifications/does-not-exist/read', { headers: buyer.headers })).status()).toBe(404);

  const ra = await (await api.post('/api/notifications/read-all', { headers: buyer.headers })).json();
  expect(ra).toEqual({ updated: 1 });
  expect((await (await api.get('/api/notifications', { headers: buyer.headers })).json()).unreadCount).toBe(0);
  expect(await (await api.post('/api/notifications/read-all', { headers: buyer.headers })).json()).toEqual({ updated: 0 });

  // the seller's own unread count is untouched by the buyer's read-all
  expect((await (await api.get('/api/notifications', { headers: seller.headers })).json()).unreadCount).toBeGreaterThan(0);

  // a refund decision reaches the buyer, with the amount from the refund row
  const item2 = await world.listItem(seller, { title: 'Notif audit stool', price: 90 });
  const held: any = await world.buy(buyer, item2.id); // refunds need a HELD order
  const refund = await world.requestRefund(buyer, held.id);
  const sellerFeed = await (await api.get('/api/notifications', { headers: seller.headers })).json();
  expect(sellerFeed.notifications.some((n: any) => n.kind === 'REFUND_REQUESTED')).toBe(true);
  const done = await api.post(`/api/refunds/${refund.id}/process`, { headers: admin, data: { approved: true, adminNotes: 'audit' } });
  expect(done.status()).toBe(200);
  const after = await (await api.get('/api/notifications?unread=1', { headers: buyer.headers })).json();
  expect(after.notifications.find((n: any) => n.kind === 'REFUND_DECIDED')).toMatchObject({ kind: 'REFUND_DECIDED', title: 'Your refund was approved' });
});

test('a failed action writes no notification (refund validation, wallet top-up reject path)', async ({ api, buyer, world, created }) => {
  void created;
  const admin = await world.asAdmin();
  const bad = await api.post('/api/refunds/nope/process', { headers: admin, data: { approved: 'yes' } });
  expect(bad.status()).toBe(400);
  const topup = await api.post('/api/wallet/top-up', { headers: buyer.headers, data: { amount: 20000 } });
  expect(topup.status()).toBeLessThan(300);
  const id = (await topup.json()).id;
  expect((await (await api.get('/api/notifications', { headers: buyer.headers })).json()).notifications).toHaveLength(0);
  if (id) {
    expect((await api.post(`/api/wallet/admin/top-ups/${id}/reject`, { headers: admin, data: { adminNotes: 'no' } })).status()).toBe(200);
    const feed = await (await api.get('/api/notifications', { headers: buyer.headers })).json();
    expect(feed.notifications[0]).toMatchObject({ kind: 'TOPUP_DECIDED', title: 'Top-up rejected' });
    expect(await world.balance(buyer)).toBe(0);
  }
});
