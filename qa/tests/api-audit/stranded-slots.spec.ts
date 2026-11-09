import { db, expect, test } from '../works/_works';

/**
 * E9 follow-up: stranded lockers (docs/decisions/locker-subscriptions.md, "Stranded lockers"), against the real API and DB.
 *
 * A listing kept `slotId` after nothing entitled it to the locker any more: the E2 backfill wrote EXPIRED subscriptions for
 * listings already past their end, which expireOverdue (ACTIVE only) never revisits, so a SOLD listing in one held its locker
 * forever and the locker was never offered again. POST /api/subscriptions/admin/expire-overdue (and the hourly cron) now also
 * runs releaseStrandedSlots, reported as `releasedItemIds` (additive).
 *
 * Invariants: a SOLD listing stays SOLD and leaves the locker, which goes EMPTY; a listing whose subscription is still ACTIVE
 * keeps it; a listing with a return under way (REFUND_REQUESTED) or an uncollected sale (HELD / PENDING) keeps it until that
 * settles, because the returning buyer opens order.slotId; admin only. States the API cannot reach quickly (a backfilled
 * EXPIRED row, a sale already collected) are written straight to the dev DB, as the expiry test does. Serial: lockers are few.
 */

test.describe.configure({ mode: 'serial' });

async function soldInExpiredLocker(world: any, seller: any, title: string) {
  const item = await world.listItem(seller, { title, price: 90 });
  const row = await db().item.findUniqueOrThrow({ where: { id: item.id } });
  // The backfilled shape: the sale collected (SOLD), the subscription already EXPIRED with the locker unclaimed.
  await db().item.update({ where: { id: item.id }, data: { status: 'SOLD' } });
  await db().lockerSubscription.update({
    where: { id: row.lockerSubscriptionId },
    data: { status: 'EXPIRED', activeSlotId: null, endsAt: new Date(Date.now() - 60_000) },
  });
  return { id: item.id as string, slotId: row.slotId as string, subscriptionId: row.lockerSubscriptionId as string };
}

test('admin only', async ({ api, buyer }) => {
  expect((await api.post('/api/subscriptions/admin/expire-overdue')).status()).toBe(401);
  expect((await api.post('/api/subscriptions/admin/expire-overdue', { headers: buyer.headers })).status()).toBe(403);
});

test('a SOLD listing in an EXPIRED locker leaves it: stays SOLD, the locker goes EMPTY and can be rented again', async ({ api, seller, world }) => {
  const s = await soldInExpiredLocker(world, seller, 'Stranded sold listing');
  const res = await api.post('/api/subscriptions/admin/expire-overdue', { headers: await world.asAdmin() });
  expect(res.status(), await res.text()).toBe(200);
  const body = await res.json();
  expect(body.releasedItemIds).toContain(s.id);
  expect(Array.isArray(body.subscriptionIds)).toBe(true); // the existing field keeps its shape

  const after = await db().item.findUniqueOrThrow({ where: { id: s.id } });
  expect(after).toMatchObject({ status: 'SOLD', slotId: null });
  const slot = await db().lockerSlot.findUniqueOrThrow({ where: { slotId: s.slotId }, include: { currentItem: true } });
  expect(slot.status).toBe('EMPTY');
  expect(slot.currentItem).toBeNull();
  expect(await db().auditLog.count({ where: { entity: s.slotId, action: 'STRANDED_SLOT_RELEASED' } })).toBeGreaterThan(0);

  // Run again: nothing left to release for this listing (released once).
  const again = await (await api.post('/api/subscriptions/admin/expire-overdue', { headers: await world.asAdmin() })).json();
  expect(again.releasedItemIds).not.toContain(s.id);
});

test('a SOLD listing whose subscription is still ACTIVE keeps the locker (the seller may reuse it)', async ({ api, seller, world }) => {
  const item = await world.listItem(seller, { title: 'Sold, locker still rented', price: 90 });
  await db().item.update({ where: { id: item.id }, data: { status: 'SOLD' } });
  const body = await (await api.post('/api/subscriptions/admin/expire-overdue', { headers: await world.asAdmin() })).json();
  expect(body.releasedItemIds).not.toContain(item.id);
  const after = await db().item.findUniqueOrThrow({ where: { id: item.id } });
  expect(after.slotId).toBeTruthy();
});

test('a return under way keeps the locker until the refund settles, then it is released', async ({ api, seller, buyer, world }) => {
  await world.fund(buyer, 500);
  const s = await soldInExpiredLocker(world, seller, 'Stranded listing with a return');
  // An order on it whose buyer is bringing the item back (REFUND_REQUESTED); the item row as a collected sale.
  await db().item.update({ where: { id: s.id }, data: { status: 'ACTIVE' } });
  const order = await world.buy(buyer, s.id);
  await db().order.update({ where: { id: order.id }, data: { status: 'REFUND_REQUESTED' } });
  await db().item.update({ where: { id: s.id }, data: { status: 'SOLD' } });

  const held = await (await api.post('/api/subscriptions/admin/expire-overdue', { headers: await world.asAdmin() })).json();
  expect(held.releasedItemIds).not.toContain(s.id);
  expect((await db().item.findUniqueOrThrow({ where: { id: s.id } })).slotId).toBe(s.slotId);

  await db().order.update({ where: { id: order.id }, data: { status: 'REFUNDED' } });
  const freed = await (await api.post('/api/subscriptions/admin/expire-overdue', { headers: await world.asAdmin() })).json();
  expect(freed.releasedItemIds).toContain(s.id);
  expect((await db().item.findUniqueOrThrow({ where: { id: s.id } })).slotId).toBeNull();
});
