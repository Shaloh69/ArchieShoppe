import { db, expect, test } from '../works/_works';

/**
 * Phase 5E E11.17 (contest a penalty) and E11.23 (the seller answers a refund request), docs/decisions/disputes-and-seller-answers.md,
 * against the real API and DB: auth, validation, once-only (even under a double tap), the admin's answer and the notifications, and
 * that the admin stays the final decision (nothing moves money by itself).
 */

test.describe.configure({ mode: 'serial', timeout: 120_000 });

const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');
const photo = { name: 'proof.png', mimeType: 'image/png', buffer: PNG };
const feed = (userId: string, kind: string) => db().notification.findMany({ where: { userId, kind: kind as any }, orderBy: { createdAt: 'asc' } });

async function penalty(api: any, admin: any, userId: string, amount = 30, reason = 'Locker door left open after the drop-off') {
  const res = await api.post('/api/penalties/admin', { headers: admin, data: { userId, kind: 'ADMIN_ISSUED', amount, reason } });
  expect(res.status(), await res.text()).toBe(201);
  return (await res.json()).penalty;
}

test('dispute a penalty: owner only, once (even at once), open penalties only; the admin sees it', async ({ api, buyer, seller, world }) => {
  const admin = await world.asAdmin();
  const p = await penalty(api, admin, buyer.id);
  const url = `/api/penalties/${p.id}/dispute`;
  const text = 'I closed the door myself and the clip will show it';

  expect((await api.post(url, { data: { text } })).status()).toBe(401);
  expect((await api.post(url, { headers: buyer.headers, data: { text: 'short' } })).status()).toBe(400);
  expect((await api.post(url, { headers: buyer.headers, data: {} })).status()).toBe(400);
  expect((await api.post(url, { headers: seller.headers, data: { text } })).status()).toBe(403);
  expect((await api.post('/api/penalties/nope/dispute', { headers: buyer.headers, data: { text } })).status()).toBe(404);

  const [a, b] = await Promise.all([api.post(url, { headers: buyer.headers, data: { text } }), api.post(url, { headers: buyer.headers, data: { text } })]);
  expect([a.status(), b.status()].sort()).toEqual([200, 409]);
  const row = await db().penalty.findUniqueOrThrow({ where: { id: p.id } });
  expect(row).toMatchObject({ disputeText: text, status: 'OPEN', disputeDecision: null });
  expect(row.disputedAt).not.toBeNull();
  expect(await db().auditLog.count({ where: { entity: p.id, action: 'PENALTY_DISPUTED' } })).toBe(1);

  // The person sees their dispute on their list; the admin sees it on /penalties.
  const mine = (await (await api.get('/api/penalties/mine', { headers: buyer.headers })).json()).penalties.find((x: any) => x.id === p.id);
  expect(mine).toMatchObject({ disputeText: text, disputeDecision: null });
  const listed = (await (await api.get(`/api/penalties/admin/all?userId=${buyer.id}`, { headers: admin })).json()).penalties.find((x: any) => x.id === p.id);
  expect(listed.disputeText).toBe(text);

  // Only a penalty still owed can be disputed.
  await world.fund(buyer, 100);
  const q = await penalty(api, admin, buyer.id, 15, 'A second penalty that will be paid');
  expect((await api.post(`/api/penalties/${q.id}/pay`, { headers: buyer.headers })).status()).toBe(200);
  expect((await api.post(`/api/penalties/${q.id}/dispute`, { headers: buyer.headers, data: { text } })).status()).toBe(409);
});

test('the admin upholds or waives a dispute with a reason; the person is told; each is answered once', async ({ api, buyer, world }) => {
  const admin = await world.asAdmin();
  const text = 'It was not me, the opening was my roommate';
  const kept = await penalty(api, admin, buyer.id, 40, 'Left the locker open for ten minutes');
  const waived = await penalty(api, admin, buyer.id, 20, 'Second penalty to waive after a dispute');
  const plain = await penalty(api, admin, buyer.id, 10, 'A penalty nobody disputed');
  for (const x of [kept, waived]) expect((await api.post(`/api/penalties/${x.id}/dispute`, { headers: buyer.headers, data: { text } })).status()).toBe(200);

  const uphold = (id: string, note: unknown, headers = admin) => api.post(`/api/penalties/admin/${id}/uphold`, { headers, data: { note } });
  expect((await uphold(kept.id, 'The recording shows you', buyer.headers)).status()).toBe(403);
  expect((await uphold(kept.id, 'x')).status()).toBe(400);
  expect((await uphold('nope', 'The recording shows you')).status()).toBe(404);
  expect((await uphold(plain.id, 'There was no dispute here')).status()).toBe(409);

  const ok = await uphold(kept.id, 'The recording shows you closing it late');
  expect(ok.status(), await ok.text()).toBe(200);
  expect((await db().penalty.findUniqueOrThrow({ where: { id: kept.id } })).status).toBe('OPEN');
  expect(await db().penalty.findUniqueOrThrow({ where: { id: kept.id } })).toMatchObject({ disputeDecision: 'UPHELD', disputeNote: 'The recording shows you closing it late' });
  expect((await uphold(kept.id, 'Answering a second time')).status()).toBe(409);
  const told = await feed(buyer.id, 'PENALTY_DECIDED');
  expect(told.map((n: any) => n.title)).toEqual(['Your dispute was reviewed: the penalty stands']);
  expect(told[0].body).toContain('40.00');

  const w = await api.post(`/api/penalties/admin/${waived.id}/waive`, { headers: admin, data: { note: 'You were right, the opening was not yours' } });
  expect(w.status(), await w.text()).toBe(200);
  expect(await db().penalty.findUniqueOrThrow({ where: { id: waived.id } })).toMatchObject({ status: 'WAIVED', disputeDecision: 'WAIVED', disputeNote: 'You were right, the opening was not yours' });
  // A penalty nobody disputed, waived, records no dispute decision.
  await api.post(`/api/penalties/admin/${plain.id}/waive`, { headers: admin, data: { note: 'Waived without a dispute' } });
  expect((await db().penalty.findUniqueOrThrow({ where: { id: plain.id } })).disputeDecision).toBeNull();
  // An upheld penalty can still be paid.
  await world.fund(buyer, 100);
  expect((await api.post(`/api/penalties/${kept.id}/pay`, { headers: buyer.headers })).status()).toBe(200);
});

async function requested(world: any, buyer: any, seller: any, title: string) {
  const item = await world.listItem(seller, { title, price: 140 });
  await world.fund(buyer, 400);
  const order = await world.buy(buyer, item.id);
  const refund = await world.requestRefund(buyer, order.id, 'The zipper is broken and it smells of smoke');
  return { item, order, refund };
}

test('the seller answers a refund request once: accept or contest, auth and validation, the buyer is told, the admin reads it; nothing moves money', async ({ api, buyer, seller, world }) => {
  const admin = await world.asAdmin();
  const { order, refund } = await requested(world, buyer, seller, 'Seller answer');
  const url = `/api/refunds/${refund.id}/seller-response`;
  const buyerBalance = await world.balance(buyer);
  const sellerBalance = await world.balance(seller);

  expect((await api.post(url, { data: { response: 'ACCEPT' } })).status()).toBe(401);
  expect((await api.post(url, { headers: buyer.headers, data: { response: 'ACCEPT' } })).status()).toBe(403);
  expect((await api.post(url, { headers: seller.headers, data: { response: 'MAYBE' } })).status()).toBe(400);
  expect((await api.post(url, { headers: seller.headers, data: { response: 'CONTEST' } })).status()).toBe(400);
  expect((await api.post(url, { headers: seller.headers, data: { response: 'CONTEST', note: 'too short' } })).status()).toBe(400);
  expect((await api.post('/api/refunds/nope/seller-response', { headers: seller.headers, data: { response: 'ACCEPT' } })).status()).toBe(404);

  const note = 'The zipper worked when I left it and the photos show it closed';
  const [a, b] = await Promise.all([
    api.post(url, { headers: seller.headers, data: { response: 'CONTEST', note } }),
    api.post(url, { headers: seller.headers, data: { response: 'ACCEPT' } }),
  ]);
  expect([a.status(), b.status()].sort()).toEqual([200, 409]);
  const row = await db().refund.findUniqueOrThrow({ where: { id: refund.id } });
  const won = a.status() === 200 ? 'CONTEST' : 'ACCEPT';
  expect(row.sellerResponse).toBe(won);
  expect(row.sellerRespondedAt).not.toBeNull();
  expect(row.status).toBe('REQUESTED'); // the admin still decides
  expect((await api.post(url, { headers: seller.headers, data: { response: 'ACCEPT' } })).status()).toBe(409);
  expect(await world.balance(buyer)).toBeCloseTo(buyerBalance, 2);
  expect(await world.balance(seller)).toBeCloseTo(sellerBalance, 2);

  const told = await feed(buyer.id, 'REFUND_ANSWERED');
  expect(told).toHaveLength(1);
  expect(told[0].title).toBe(won === 'ACCEPT' ? 'The seller agreed to your refund request' : 'The seller contested your refund request');
  expect(told[0].href).toBe(`/refunds/${refund.id}`);
  expect(told[0].body).not.toContain(note); // the note is for the admin; the buyer is told the outcome

  // Everyone on the refund reads the answer; the admin review carries it.
  const review = await (await api.get(`/api/refunds/${refund.id}/review`, { headers: admin })).json();
  expect(review.refund.sellerResponse).toBe(won);
  const asBuyer = (await (await api.get(`/api/refunds/${refund.id}`, { headers: buyer.headers })).json()).refund;
  expect(asBuyer.sellerResponse).toBe(won);
  expect(await db().auditLog.count({ where: { entity: order.id, action: 'REFUND_SELLER_RESPONSE' } })).toBe(1);
});

test('the seller adds their own photos (3, apart from the buyer 3); the answer window is 48 h; a decided refund takes no answer', async ({ api, buyer, seller, world }) => {
  const admin = await world.asAdmin();
  const { refund } = await requested(world, buyer, seller, 'Seller evidence');
  const buyerUrl = `/api/refunds/${refund.id}/evidence`;
  const sellerUrl = `/api/refunds/${refund.id}/seller-evidence`;

  expect((await api.post(sellerUrl, { multipart: { files: photo } })).status()).toBe(401);
  expect((await api.post(sellerUrl, { headers: buyer.headers, multipart: { files: photo } })).status()).toBe(403);
  expect((await api.post(sellerUrl, { headers: seller.headers, multipart: { files: { name: 'a.txt', mimeType: 'text/plain', buffer: Buffer.from('hi') } } })).status()).toBe(400);
  for (let i = 0; i < 3; i++) expect((await api.post(buyerUrl, { headers: buyer.headers, multipart: { files: photo } })).status()).toBe(201);
  // The buyer is at their three; the seller still has their own three.
  for (let i = 0; i < 3; i++) expect((await api.post(sellerUrl, { headers: seller.headers, multipart: { files: photo } })).status()).toBe(201);
  expect((await api.post(sellerUrl, { headers: seller.headers, multipart: { files: photo } })).status()).toBe(409);
  expect((await api.post(buyerUrl, { headers: buyer.headers, multipart: { files: photo } })).status()).toBe(409);
  const review = await (await api.get(`/api/refunds/${refund.id}/review`, { headers: admin })).json();
  expect(review.evidence).toHaveLength(6);
  expect(review.evidence.filter((e: any) => e.uploadedById === seller.id)).toHaveLength(3);
  expect(review.evidence.filter((e: any) => e.uploadedById === buyer.id)).toHaveLength(3);

  // Past 48 h from the request, the seller can no longer answer: the admin decides as before.
  await db().refund.update({ where: { id: refund.id }, data: { requestedAt: new Date(Date.now() - 49 * 3_600_000) } });
  const late = await api.post(`/api/refunds/${refund.id}/seller-response`, { headers: seller.headers, data: { response: 'ACCEPT' } });
  expect(late.status()).toBe(409);
  expect((await late.json()).message).toContain('48 hours');
  expect((await db().refund.findUniqueOrThrow({ where: { id: refund.id } })).sellerResponse).toBeNull();

  // A refund the admin already decided takes no answer and no photos.
  await db().refund.update({ where: { id: refund.id }, data: { requestedAt: new Date() } });
  const denied = await api.post(`/api/refunds/${refund.id}/process`, { headers: admin, data: { approved: false, adminNotes: 'Denied for the test' } });
  expect(denied.status(), await denied.text()).toBe(200);
  expect((await api.post(`/api/refunds/${refund.id}/seller-response`, { headers: seller.headers, data: { response: 'ACCEPT' } })).status()).toBe(409);
  expect((await api.post(sellerUrl, { headers: seller.headers, multipart: { files: photo } })).status()).toBe(409);
});
