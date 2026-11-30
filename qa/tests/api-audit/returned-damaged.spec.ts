import { db, expect, test } from '../works/_works';

/**
 * An approved refund's returned item (owner 2026-12-01: "the returned item shall automatically be removed from the active product
 * listings. The system shall notify the seller that the returned item has been reported as damaged and must be replaced, removed
 * from the locker, or permanently unlisted"), against the real API and DB. docs/decisions/auto-renew-timed-ban-returned-items.md.
 *
 * Invariants: approved after the kiosk return, the item is off sale (DRAFT, returnedDamagedAt set) in its locker, not on browse,
 * and the seller is told once; the seller's code still opens that locker; "Make live" (a replacement put in) puts it back on sale
 * and clears the mark; removing the listing keeps the locker until it is collected (the item is still inside).
 */

test.describe.configure({ mode: 'serial', timeout: 120_000 });

async function returnedAndApproved(api: any, world: any, buyer: any, seller: any, title: string) {
  const admin = await world.asAdmin();
  const item = await world.listItem(seller, { title, price: 150 });
  await world.fund(buyer, 400);
  const { id } = await world.buy(buyer, item.id);
  const order = await db().order.findUniqueOrThrow({ where: { id } });
  const refund = await world.requestRefund(buyer, order.id, 'It came back damaged in the test');
  expect((await api.post('/api/orders/kiosk-return', { data: { code: order.personalCode } })).status()).toBe(200);
  const res = await api.post(`/api/refunds/${refund.id}/process`, { headers: admin, data: { approved: true, adminNotes: 'Damaged on return' } });
  expect(res.status(), await res.text()).toBe(200);
  return { item, order, admin };
}

test('approved after the return: off sale in its locker, off browse, the seller told what to do', async ({ api, buyer, seller, world }) => {
  const { item, order } = await returnedAndApproved(api, world, buyer, seller, 'Returned damaged lamp');
  const row = await db().item.findUniqueOrThrow({ where: { id: item.id } });
  expect(row.status).toBe('DRAFT');
  expect(row.returnedDamagedAt).not.toBeNull();
  expect(row.slotId).toBe(order.slotId);

  // Not on sale: browse does not list it and it cannot be bought.
  const browse = await (await api.get('/api/items?search=Returned%20damaged%20lamp&limit=50')).json();
  expect((browse.items ?? []).some((i: any) => i.id === item.id)).toBe(false);
  expect((await api.post('/api/orders', { headers: buyer.headers, data: { itemId: item.id } })).status()).not.toBe(201);

  // The seller is told, once, with the three ways out.
  const notes = await db().notification.findMany({ where: { userId: seller.id, title: 'A returned item was reported damaged' } });
  expect(notes).toHaveLength(1);
  expect(notes[0].body).toContain('Returned damaged lamp');
  expect(notes[0].body).toMatch(/Replace it .* make the listing live again, collect it at the kiosk, or remove the listing/);
  expect(notes[0].href).toBe('/listings');

  // The seller's code still opens that locker (to swap the item or take it out); the check alone opens nothing.
  const fresh = await db().item.findUniqueOrThrow({ where: { id: item.id } });
  const check = await api.post('/api/items/verify-seller-code', { data: { code: fresh.sellerCode, open: false } });
  expect(check.status(), await check.text()).toBe(200);
  expect((await check.json()).item.id).toBe(item.id);

  // A replacement put in: Make live puts it back on sale and clears the mark.
  const live = await api.patch(`/api/items/${item.id}/activate`, { headers: seller.headers });
  expect(live.status(), await live.text()).toBe(200);
  expect(await db().item.findUniqueOrThrow({ where: { id: item.id } })).toMatchObject({ status: 'ACTIVE', returnedDamagedAt: null });
});

test('removing the listing keeps the locker until the item is collected (it is still inside)', async ({ api, buyer, seller, world }) => {
  const { item, order } = await returnedAndApproved(api, world, buyer, seller, 'Returned damaged kettle');
  const del = await api.delete(`/api/items/${item.id}`, { headers: seller.headers });
  expect(del.status(), await del.text()).toBe(200);
  const row = await db().item.findUniqueOrThrow({ where: { id: item.id } });
  expect(row.status).toBe('REMOVED');
  expect(row.slotId, 'the locker is kept, not offered to another seller with the item inside').toBe(order.slotId);
  expect(row.awaitingCollectionSince).not.toBeNull();
});

test('a denied refund is unchanged: the sale stands and nothing is marked damaged', async ({ api, buyer, seller, world }) => {
  const admin = await world.asAdmin();
  const item = await world.listItem(seller, { title: 'Denied refund mug', price: 90 });
  await world.fund(buyer, 300);
  const { id } = await world.buy(buyer, item.id);
  const order = await db().order.findUniqueOrThrow({ where: { id } });
  const refund = await world.requestRefund(buyer, order.id, 'Changed my mind in the test');
  expect((await api.post('/api/orders/kiosk-return', { data: { code: order.personalCode } })).status()).toBe(200);
  expect((await api.post(`/api/refunds/${refund.id}/process`, { headers: admin, data: { approved: false, adminNotes: 'Nothing wrong with it' } })).status()).toBe(200);
  const row = await db().item.findUniqueOrThrow({ where: { id: item.id } });
  expect(row.returnedDamagedAt).toBeNull();
  expect(row.status).toBe('SOLD');
  expect(await db().notification.count({ where: { userId: seller.id, title: 'A returned item was reported damaged' } })).toBe(0);
});
