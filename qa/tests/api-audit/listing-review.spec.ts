import { db, expect, test } from '../works/_works';

/**
 * Phase 5E E11.4 (owner 2026-11-10: "Admin dont see Evidences Shown"): the admin's listing review and reject-with-a-reason.
 * docs/decisions/listing-review.md. GET /api/items/admin/:id/review: everything to decide on (photos, video, seller, drop-off
 * capture, history), never the seller code; admin only. POST /api/items/admin/:id/reject {reason}: DRAFT or ACTIVE only, the
 * reason stored and sent to the seller, the slot freed, a locker rented with the listing kept, no money moved.
 */

test.describe.configure({ mode: 'serial', timeout: 120_000 });

const REASON = 'The photos show a different model from the title.';

test('the review: photos, seller, history, no seller code; admin only', async ({ api, seller, buyer, world }) => {
  const item = (await world.listItem(seller, { title: 'Review spec calculator', price: 300, draft: true })) as any;
  const admin = await world.asAdmin();
  expect((await api.get(`/api/items/admin/${item.id}/review`)).status()).toBe(401);
  expect((await api.get(`/api/items/admin/${item.id}/review`, { headers: buyer.headers })).status()).toBe(403);
  expect((await api.get('/api/items/admin/no-such-item/review', { headers: admin })).status()).toBe(404);

  const res = await api.get(`/api/items/admin/${item.id}/review`, { headers: admin });
  expect(res.status(), await res.text()).toBe(200);
  const body = await res.json();
  expect(JSON.stringify(body)).not.toContain(item.sellerCode);
  expect(body.item).toMatchObject({ id: item.id, title: 'Review spec calculator', status: 'DRAFT', videoUrl: null });
  expect(body.item.imageUrls).toEqual(item.imageUrls);
  expect(body.item).not.toHaveProperty('sellerCode');
  expect(body.seller).toMatchObject({ id: seller.id, email: seller.email, openPenalties: 0 });
  expect(body.seller.listings.DRAFT).toBe(1);
  expect(body.dropOff).toBeNull(); // nothing placed yet
  expect(Array.isArray(body.history)).toBe(true);
});

test('reject needs a reason; a DRAFT is rejected with it: REMOVED, slot freed, rental kept, seller told, audited, no money', async ({ api, seller, world }) => {
  const item = (await world.listItem(seller, { title: 'Reject spec jacket', price: 200, draft: true })) as any;
  const admin = await world.asAdmin();
  const before = await world.balance(seller);
  const rental = await db().item.findUniqueOrThrow({ where: { id: item.id }, select: { lockerSubscriptionId: true, slotId: true } });

  for (const reason of [undefined, '', 'too short']) {
    const r = await api.post(`/api/items/admin/${item.id}/reject`, { headers: admin, data: reason === undefined ? {} : { reason } });
    expect(r.status(), String(reason)).toBe(400);
  }
  expect((await db().item.findUniqueOrThrow({ where: { id: item.id } })).status).toBe('DRAFT');

  const ok = await api.post(`/api/items/admin/${item.id}/reject`, { headers: admin, data: { reason: REASON } });
  expect(ok.status(), await ok.text()).toBe(200);
  const row = await db().item.findUniqueOrThrow({ where: { id: item.id } });
  expect(row).toMatchObject({ status: 'REMOVED', slotId: null, removedReason: REASON });
  expect(row.removedAt).toBeTruthy();
  if (rental.lockerSubscriptionId) {
    const sub = await db().lockerSubscription.findUniqueOrThrow({ where: { id: rental.lockerSubscriptionId } });
    expect(sub.status, 'the rented locker stays the seller\'s').toBe('ACTIVE');
  }
  const note = await db().notification.findFirst({ where: { userId: seller.id, kind: 'LISTING_REVIEWED' }, orderBy: { createdAt: 'desc' } });
  expect(note?.body).toBe(REASON);
  expect(await db().auditLog.count({ where: { entity: item.id, action: 'ITEM_REJECTED' } })).toBe(1);
  expect(await world.balance(seller), 'no money moves').toBe(before);
  // The seller reads it on their own listings.
  const mine = await (await api.get('/api/items/my/listings', { headers: seller.headers })).json();
  expect(mine.items.find((i: any) => i.id === item.id)).toMatchObject({ status: 'REMOVED', removedReason: REASON });
  // Already removed: refused.
  expect((await api.post(`/api/items/admin/${item.id}/reject`, { headers: admin, data: { reason: REASON } })).status()).toBe(409);
});

test('an ACTIVE listing can be rejected; one with an open order cannot; only an admin may', async ({ api, seller, buyer, world }) => {
  const admin = await world.asAdmin();
  const live = (await world.listItem(seller, { title: 'Reject spec active', price: 150 })) as any;
  expect((await api.post(`/api/items/admin/${live.id}/reject`, { headers: seller.headers, data: { reason: REASON } })).status()).toBe(403);
  expect((await api.post(`/api/items/admin/${live.id}/reject`, { data: { reason: REASON } })).status()).toBe(401);
  expect((await api.post(`/api/items/admin/${live.id}/reject`, { headers: admin, data: { reason: REASON } })).status()).toBe(200);

  const sold = (await world.listItem(seller, { title: 'Reject spec ordered', price: 120 })) as any;
  await world.fund(buyer, 400);
  await world.buy(buyer, sold.id);
  const refused = await api.post(`/api/items/admin/${sold.id}/reject`, { headers: admin, data: { reason: REASON } });
  expect(refused.status()).toBe(409);
  expect((await db().item.findUniqueOrThrow({ where: { id: sold.id } })).status).toBe('PENDING');
});
