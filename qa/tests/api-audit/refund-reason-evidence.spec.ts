import { db, expect, test } from '../works/_works';

/**
 * Phase 5E E11.1 (owner 2026-11-10: "Refunds dont actually show why, Admin dont see Evidences Shown", "Also Photos and Videos"):
 * the buyer's reason and reason kind are kept on the refund; the buyer adds up to 3 photos or videos while the refund is open;
 * the admin's Return review, the refund itself (buyer and seller) and the admin list carry them.
 * docs/decisions/refund-reason-and-evidence.md.
 */

test.describe.configure({ mode: 'serial', timeout: 120_000 });

// A real 1x1 PNG and a few bytes labelled as an mp4 (the API stores the bytes; it does not transcode).
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const MP4 = Buffer.concat([Buffer.from([0, 0, 0, 0x18]), Buffer.from('ftypmp42'), Buffer.alloc(16)]);

async function heldOrder(world: any, buyer: any, seller: any, title: string) {
  const item = await world.listItem(seller, { title, price: 120 });
  await world.fund(buyer, 400);
  return world.buy(buyer, item.id);
}

test('the reason and its kind are stored and returned; an unknown kind is refused; old clients (no kind) still work', async ({ api, buyer, seller, world }) => {
  const order = await heldOrder(world, buyer, seller, 'Reason kept');
  const bad = await api.post('/api/refunds', { headers: buyer.headers, data: { orderId: order.id, reason: 'The screen is cracked on the left', reasonKind: 'BROKEN' } });
  expect(bad.status()).toBe(400);
  const res = await api.post('/api/refunds', { headers: buyer.headers, data: { orderId: order.id, reason: 'The screen is cracked on the left', reasonKind: 'DAMAGED' } });
  expect(res.status(), await res.text()).toBe(201);
  const { refund } = await res.json();
  expect(refund).toMatchObject({ reason: 'The screen is cracked on the left', reasonKind: 'DAMAGED' });
  expect(await db().refund.findUniqueOrThrow({ where: { id: refund.id } })).toMatchObject({ reason: 'The screen is cracked on the left', reasonKind: 'DAMAGED' });

  const other = await heldOrder(world, buyer, seller, 'Reason without kind');
  const plain = await api.post('/api/refunds', { headers: buyer.headers, data: { orderId: other.id, reason: 'Not what the photo showed at all' } });
  expect(plain.status()).toBe(201);
  expect((await plain.json()).refund).toMatchObject({ reason: 'Not what the photo showed at all', reasonKind: null });
});

test('evidence: the buyer adds photos and videos (up to 3) while open; others, wrong types and a fourth are refused', async ({ api, buyer, seller, world }) => {
  const order = await heldOrder(world, buyer, seller, 'Evidence photos');
  const { refund } = await (await api.post('/api/refunds', { headers: buyer.headers, data: { orderId: order.id, reason: 'It does not turn on at all', reasonKind: 'NOT_AS_DESCRIBED' } })).json();
  const photo = { name: 'screen.png', mimeType: 'image/png', buffer: PNG };
  const video = { name: 'clip.mp4', mimeType: 'video/mp4', buffer: MP4 };

  expect((await api.post(`/api/refunds/${refund.id}/evidence`, { multipart: { files: photo } })).status()).toBe(401);
  expect((await api.post(`/api/refunds/${refund.id}/evidence`, { headers: seller.headers, multipart: { files: photo } })).status()).toBe(403);
  expect((await api.post(`/api/refunds/${refund.id}/evidence`, { headers: buyer.headers, multipart: { files: { name: 'a.txt', mimeType: 'text/plain', buffer: Buffer.from('hello') } } })).status()).toBe(400);
  expect((await api.post(`/api/refunds/does-not-exist/evidence`, { headers: buyer.headers, multipart: { files: photo } })).status()).toBe(404);

  // Four files in one request: refused before anything is stored (multer's count limit is a 400, not a 500).
  const many = await api.fetch(`/api/refunds/${refund.id}/evidence`, {
    method: 'POST',
    headers: buyer.headers,
    multipart: (() => {
      const form = new FormData();
      for (let i = 0; i < 4; i++) form.append('files', new Blob([PNG], { type: 'image/png' }), `p${i}.png`);
      return form as any;
    })(),
  });
  expect(many.status()).toBe(400);
  expect(await db().refundEvidence.count({ where: { refundId: refund.id } })).toBe(0);

  const one = await api.post(`/api/refunds/${refund.id}/evidence`, { headers: buyer.headers, multipart: { files: photo } });
  expect(one.status(), await one.text()).toBe(201);
  const two = await api.post(`/api/refunds/${refund.id}/evidence`, { headers: buyer.headers, multipart: { files: video } });
  expect(two.status(), await two.text()).toBe(201);
  expect((await two.json()).evidence[0]).toMatchObject({ kind: 'VIDEO', mimeType: 'video/mp4', url: expect.stringMatching(/^\/media\/refund-evidence\/.+\.mp4$/) });
  // Three is the most: one more is fine, the fourth is refused.
  expect((await api.post(`/api/refunds/${refund.id}/evidence`, { headers: buyer.headers, multipart: { files: photo } })).status()).toBe(201);
  expect((await api.post(`/api/refunds/${refund.id}/evidence`, { headers: buyer.headers, multipart: { files: photo } })).status()).toBe(409);
  expect(await db().refundEvidence.count({ where: { refundId: refund.id } })).toBe(3);

  // The files are served; the buyer, the seller and the admin see the reason and the evidence.
  const rows = await db().refundEvidence.findMany({ where: { refundId: refund.id }, orderBy: { createdAt: 'asc' } });
  const served = await api.get(rows[0].url);
  expect(served.status()).toBe(200);
  expect(Buffer.compare(await served.body(), PNG)).toBe(0);
  for (const headers of [buyer.headers, seller.headers]) {
    const r = await (await api.get(`/api/refunds/${refund.id}`, { headers })).json();
    expect(r.refund).toMatchObject({ reason: 'It does not turn on at all', reasonKind: 'NOT_AS_DESCRIBED' });
    expect(r.refund.evidence.map((e: any) => e.kind)).toEqual(['PHOTO', 'VIDEO', 'PHOTO']);
  }
  const admin = await world.asAdmin();
  const review = await (await api.get(`/api/refunds/${refund.id}/review`, { headers: admin })).json();
  expect(review.refund).toMatchObject({ reason: 'It does not turn on at all', reasonKind: 'NOT_AS_DESCRIBED' });
  expect(review.evidence).toHaveLength(3);
  const list = await (await api.get('/api/refunds/admin/all?limit=100', { headers: admin })).json();
  const row = (list.refunds ?? list).find((x: any) => x.id === refund.id);
  expect(row).toMatchObject({ reason: 'It does not turn on at all', reasonKind: 'NOT_AS_DESCRIBED', evidenceCount: 3 });

  // Decided: no more evidence.
  expect((await api.post(`/api/refunds/${refund.id}/process`, { headers: admin, data: { approved: false, adminNotes: 'Works when tested at the locker' } })).status()).toBe(200);
  expect((await api.post(`/api/refunds/${refund.id}/evidence`, { headers: buyer.headers, multipart: { files: photo } })).status()).toBe(409);
});
