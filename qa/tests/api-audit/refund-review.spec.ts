import { db, expect, test } from '../works/_works';

/**
 * Phase 5E E1.2, GET /api/refunds/:id/review (admin only, docs/decisions/return-review.md): everything an admin needs to
 * decide a returned item. The drop-off photo (this item's PLACEMENT capture), the return photos taken since the request with
 * their comparison, the ITEM_RETURNED event, the return deadline, the order's event trail, and `opening` (null until E4).
 * Never the pickup or seller code. Each test lists an item and takes a slot: serial.
 */

test.describe.configure({ mode: 'serial' });

const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
);

async function refunded(world: any, buyer: any, seller: any, title: string) {
  const item = await world.listItem(seller, { title, price: 180 });
  await world.fund(buyer, 300);
  const { id } = await world.buy(buyer, item.id);
  const order = await db().order.findUniqueOrThrow({ where: { id } });
  const refund = await world.requestRefund(buyer, order.id);
  return { item, order, refund };
}

test('review: admin only; 404 for an unknown refund', async ({ api, buyer, seller, world }) => {
  const { refund } = await refunded(world, buyer, seller, 'Review auth');
  expect((await api.get(`/api/refunds/${refund.id}/review`)).status()).toBe(401);
  // Not even the refund's own buyer or seller: the review is the admin's evidence page.
  expect((await api.get(`/api/refunds/${refund.id}/review`, { headers: buyer.headers })).status()).toBe(403);
  expect((await api.get(`/api/refunds/${refund.id}/review`, { headers: seller.headers })).status()).toBe(403);
  expect((await api.get('/api/refunds/does-not-exist/review', { headers: await world.asAdmin() })).status()).toBe(404);
});

test('review before the return: deadline, no photos, not returned, no codes', async ({ api, buyer, seller, world }) => {
  const { item, order, refund } = await refunded(world, buyer, seller, 'Review before return');
  const res = await api.get(`/api/refunds/${refund.id}/review`, { headers: await world.asAdmin() });
  expect(res.status(), await res.text()).toBe(200);
  const body = await res.json();

  expect(body.refund).toMatchObject({ id: refund.id, status: 'REQUESTED', policy: 'FULL', windowHours: 24 });
  const deadline = new Date(body.refund.returnDeadline).getTime();
  expect(deadline - new Date(body.refund.requestedAt).getTime()).toBe(24 * 3600_000);
  expect(body.order).toMatchObject({ id: order.id, status: 'REFUND_REQUESTED', slotId: order.slotId });
  expect(body.item).toMatchObject({ id: item.id, title: 'Review before return' });
  expect(body.buyer.id).toBe(buyer.id);
  expect(body.seller.id).toBe(seller.id);
  expect(body.dropOffPhoto).toBeNull();
  expect(body.returnPhotos).toEqual([]);
  expect(body.returned).toBeNull();
  expect(body.opening).toBeNull();
  expect(body.events.map((e: any) => e.event)).toContain('ORDER_CREATED');

  const raw = JSON.stringify(body);
  expect(raw).not.toContain(order.personalCode);
  expect(raw).not.toContain(item.sellerCode);
  expect(raw).not.toMatch(/personalCode|sellerCode|password/);
});

test('review after a photo return: drop-off photo, return photo, the ITEM_RETURNED event; photos are served', async ({ api, buyer, seller, world }) => {
  const { item, order, refund } = await refunded(world, buyer, seller, 'Review photo return');
  // In real life the drop-off photo is taken while the item is ACTIVE, before the sale; the route only accepts a PLACEMENT
  // then, so the item is put back ACTIVE for that one call.
  await db().item.update({ where: { id: item.id }, data: { status: 'ACTIVE' } });
  const place = await api.post(`/api/lockers/${order.slotId}/kiosk-capture`, {
    multipart: { code: item.sellerCode, captureType: 'PLACEMENT', image: { name: 'drop.png', mimeType: 'image/png', buffer: PNG } },
  });
  expect(place.status(), await place.text()).toBe(201);
  await db().item.update({ where: { id: item.id }, data: { status: 'PENDING' } });

  const ret = await api.post(`/api/lockers/${order.slotId}/kiosk-capture`, {
    multipart: { code: order.personalCode, captureType: 'RETURN', image: { name: 'ret.png', mimeType: 'image/png', buffer: PNG } },
  });
  expect(ret.status(), await ret.text()).toBe(201);
  const returnCaptureId = (await ret.json()).capture.id;

  const body = await (await api.get(`/api/refunds/${refund.id}/review`, { headers: await world.asAdmin() })).json();
  expect(body.refund.status).toBe('PROCESSING');
  expect(body.dropOffPhoto?.id).toBe((await place.json()).capture.id);
  expect(body.dropOffPhoto.url).toMatch(/^\/media\/captures\/cam-.+\.jpg$/);
  expect(body.returnPhotos).toHaveLength(1);
  expect(body.returnPhotos[0]).toMatchObject({ id: returnCaptureId });
  expect(body.returnPhotos[0].url).toMatch(/^\/media\/captures\/cam-.+\.jpg$/);
  expect(body.returned).toMatchObject({ actor: 'KIOSK', photo: true, captureId: returnCaptureId });

  // Both photos are really served (the admin page shows them).
  for (const url of [body.dropOffPhoto.url, body.returnPhotos[0].url]) {
    const img = await api.get(url);
    expect(img.status(), url).toBe(200);
    expect((await img.body()).length).toBeGreaterThan(0);
  }
  // A photo-less return of another refund shows returned with photo:false (covered in kiosk-return.spec.ts); the review is
  // read-only: nothing on the refund changed by reading it.
  expect((await db().refund.findUniqueOrThrow({ where: { id: refund.id } })).status).toBe('PROCESSING');
});
