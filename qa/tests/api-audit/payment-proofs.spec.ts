import { db, expect, test } from '../works/_works';

/**
 * Phase 5E E6.1 GCash QR + proof payments (docs/decisions/gcash-qr-and-proofs.md), against the real API and DB.
 *
 *   GET  /api/payments/options                      signed in: the QR url, account name and number (never in public GET /api/config)
 *   PUT  /api/payments/options                      admin: upload the QR (multipart `qr`), set the name / number
 *   POST /api/payments/top-ups/:id/proof            the payer: gcashReference + `proof` screenshot for a pending top-up
 *   POST /api/payments/penalties/:id/proof          the payer: the same for an OPEN penalty
 *   GET  /api/payments/proofs                       admin queue (status, kind), with what each proof pays
 *   GET  /api/payments/proofs/mine                  the payer's own proofs
 *   POST /api/payments/proofs/:id/accept            admin: credits the top-up / marks the penalty PAID via GCASH, once
 *   POST /api/payments/proofs/:id/reject {reason}   admin: the proof only; the top-up stays pending, the payer resubmits
 *
 * Invariants: an accept credits once (two at once: one 200, one 409, one TOP_UP row); reject needs a reason and moves no money;
 * one proof waiting per payment; a reference already used on another payment is flagged (duplicateOfId), not blocked; a penalty
 * with a proof waiting cannot also be paid from the wallet; the /top-ups approve settles a waiting proof too.
 */

test.describe.configure({ mode: 'serial' });

const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==',
  'base64',
);
const shot = (name = 'receipt.png') => ({ name, mimeType: 'image/png', buffer: PNG });
const ref = () => `90${Date.now().toString().slice(-9)}${Math.floor(Math.random() * 90 + 10)}`;

async function topUp(api: any, user: any, pesos = 150) {
  const res = await api.post('/api/wallet/top-up', { headers: user.headers, data: { amount: pesos * 100 } });
  expect(res.status(), await res.text()).toBe(201);
  return (await res.json()).id as string;
}

const topUpRows = (userId: string) => db().walletTransaction.count({ where: { userId, type: 'TOP_UP' } });

test('options: signed in only, admin sets the QR and number, never in the public config', async ({ api, buyer, world }) => {
  const admin = await world.asAdmin();
  expect((await api.get('/api/payments/options')).status()).toBe(401);
  expect((await api.put('/api/payments/options', { headers: buyer.headers, multipart: { accountName: 'X Y' } })).status()).toBe(403);
  expect((await api.put('/api/payments/options', { headers: admin, multipart: {} })).status()).toBe(400);
  expect((await api.put('/api/payments/options', { headers: admin, multipart: { accountNumber: 'not a number' } })).status()).toBe(400);
  expect((await api.put('/api/payments/options', { headers: admin, multipart: { qr: { name: 'qr.txt', mimeType: 'text/plain', buffer: Buffer.from('x') } } })).status()).toBe(400);

  const before = await (await api.get('/api/payments/options', { headers: buyer.headers })).json();
  const set = await api.put('/api/payments/options', { headers: admin, multipart: { qr: shot('gcash-qr.png') } });
  expect(set.status(), await set.text()).toBe(200);
  const after = await set.json();
  expect(after.qrUrl).toMatch(/^\/media\/payments\/[0-9a-f]{24}\.png$/);
  expect(after.accountNumber).toBe(before.accountNumber); // unchanged when not sent
  expect((await api.get(after.qrUrl)).status()).toBe(200);

  const seen = await (await api.get('/api/payments/options', { headers: buyer.headers })).json();
  expect(seen).toMatchObject({ mode: 'MANUAL', qrUrl: after.qrUrl, minAmount: 100, maxAmount: 10000 });
  // The legacy wallet route answers the same, with the QR (additive).
  expect((await (await api.get('/api/wallet/payment-options', { headers: buyer.headers })).json()).qrUrl).toBe(after.qrUrl);

  const pub = (await (await api.get('/api/config')).json()).config as Record<string, string>;
  expect(Object.keys(pub).filter((k) => k.startsWith('payment_'))).toEqual([]);
});

test('top-up proof: validation, ownership, one waiting at a time', async ({ api, buyer, seller }) => {
  const id = await topUp(api, buyer);
  const url = `/api/payments/top-ups/${id}/proof`;
  expect((await api.post(url, { multipart: { gcashReference: ref(), proof: shot() } })).status()).toBe(401);
  expect((await api.post(url, { headers: buyer.headers, multipart: { gcashReference: ref() } })).status()).toBe(400);
  expect((await api.post(url, { headers: buyer.headers, multipart: { gcashReference: '12', proof: shot() } })).status()).toBe(400);
  expect((await api.post(url, { headers: buyer.headers, multipart: { gcashReference: ref(), proof: { name: 'x.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF') } } })).status()).toBe(400);
  expect((await api.post(url, { headers: seller.headers, multipart: { gcashReference: ref(), proof: shot() } })).status()).toBe(403);
  expect((await api.post('/api/payments/top-ups/nope/proof', { headers: buyer.headers, multipart: { gcashReference: ref(), proof: shot() } })).status()).toBe(404);

  const ok = await api.post(url, { headers: buyer.headers, multipart: { gcashReference: ' 1234 567 890-123 ', proof: shot() } });
  expect(ok.status(), await ok.text()).toBe(201);
  const proof = (await ok.json()).proof;
  expect(proof).toMatchObject({ kind: 'TOPUP', topUpId: id, status: 'SUBMITTED', gcashReference: '1234567890123', duplicateOfId: null });
  expect(proof.proofUrl).toMatch(/^\/media\/proofs\//);
  expect((await api.post(url, { headers: buyer.headers, multipart: { gcashReference: ref(), proof: shot() } })).status()).toBe(409);

  // The payer's own lists show it: their proofs, and the top-up's latest proof (additive field).
  const mine = (await (await api.get('/api/payments/proofs/mine', { headers: buyer.headers })).json()).proofs;
  expect(mine.map((p: any) => p.id)).toContain(proof.id);
  const payments = (await (await api.get('/api/wallet/payments', { headers: buyer.headers })).json()).payments;
  expect(payments.find((p: any) => p.id === id).proof).toMatchObject({ id: proof.id, status: 'SUBMITTED' });
});

test('accept credits exactly once (race); reject keeps the top-up pending and the payer resubmits', async ({ api, buyer, world }) => {
  const admin = await world.asAdmin();
  expect((await api.get('/api/payments/proofs', { headers: buyer.headers })).status()).toBe(403);

  // Reject first: reason required, nothing credited, top-up still pending, resubmit allowed.
  const id = await topUp(api, buyer, 200);
  const first = (await (await api.post(`/api/payments/top-ups/${id}/proof`, { headers: buyer.headers, multipart: { gcashReference: ref(), proof: shot() } })).json()).proof;
  const before = await world.balance(buyer);
  const credits = await topUpRows(buyer.id);
  expect((await api.post(`/api/payments/proofs/${first.id}/reject`, { headers: admin, data: { reason: '' } })).status()).toBe(400);
  const rej = await api.post(`/api/payments/proofs/${first.id}/reject`, { headers: admin, data: { reason: 'The screenshot is cut off' } });
  expect(rej.status(), await rej.text()).toBe(200);
  expect((await rej.json()).proof).toMatchObject({ status: 'REJECTED', rejectReason: 'The screenshot is cut off' });
  expect((await db().paymongoPayment.findUniqueOrThrow({ where: { id } })).status).toBe('pending');
  expect(await world.balance(buyer)).toBeCloseTo(before, 2);
  expect((await api.post(`/api/payments/proofs/${first.id}/accept`, { headers: admin })).status()).toBe(409);
  const note = await db().notification.findFirst({ where: { userId: buyer.id, title: 'Payment proof not accepted' }, orderBy: { createdAt: 'desc' } });
  expect(note?.body).toContain('The screenshot is cut off');

  // Resubmit with the SAME reference: the same payment, so not flagged as a duplicate.
  const again = await api.post(`/api/payments/top-ups/${id}/proof`, { headers: buyer.headers, multipart: { gcashReference: first.gcashReference, proof: shot() } });
  expect(again.status(), await again.text()).toBe(201);
  const second = (await again.json()).proof;
  expect(second.duplicateOfId).toBeNull();

  const queue = await (await api.get('/api/payments/proofs?status=SUBMITTED&kind=TOPUP', { headers: admin })).json();
  const row = queue.proofs.find((p: any) => p.id === second.id);
  expect(row.topUp).toMatchObject({ id, status: 'pending' });
  expect(row.user.id).toBe(buyer.id);
  expect(queue.counts.SUBMITTED).toBeGreaterThanOrEqual(1);

  const [a, b] = await Promise.all([
    api.post(`/api/payments/proofs/${second.id}/accept`, { headers: admin }),
    api.post(`/api/payments/proofs/${second.id}/accept`, { headers: admin }),
  ]);
  expect([a.status(), b.status()].sort()).toEqual([200, 409]);
  expect(await world.balance(buyer)).toBeCloseTo(before + 200, 2);
  expect(await topUpRows(buyer.id)).toBe(credits + 1);
  expect((await db().paymongoPayment.findUniqueOrThrow({ where: { id } })).status).toBe('paid');
  // The /top-ups queue cannot credit it a second time.
  expect((await api.post(`/api/wallet/admin/top-ups/${id}/approve`, { headers: admin })).status()).toBe(409);
  expect(await world.balance(buyer)).toBeCloseTo(before + 200, 2);
  // A proof for a top-up that is no longer pending is refused.
  expect((await api.post(`/api/payments/top-ups/${id}/proof`, { headers: buyer.headers, multipart: { gcashReference: ref(), proof: shot() } })).status()).toBe(409);
});

test('a reference used on another payment is flagged, not blocked', async ({ api, buyer, seller }) => {
  const used = ref();
  const one = await topUp(api, buyer);
  const p1 = (await (await api.post(`/api/payments/top-ups/${one}/proof`, { headers: buyer.headers, multipart: { gcashReference: used, proof: shot() } })).json()).proof;
  const two = await topUp(api, seller);
  const res = await api.post(`/api/payments/top-ups/${two}/proof`, { headers: seller.headers, multipart: { gcashReference: used, proof: shot() } });
  expect(res.status(), await res.text()).toBe(201);
  expect((await res.json()).proof.duplicateOfId).toBe(p1.id);
});

test('the /top-ups approve and reject settle a waiting proof in the same step', async ({ api, buyer, world }) => {
  const admin = await world.asAdmin();
  const a = await topUp(api, buyer);
  const pa = (await (await api.post(`/api/payments/top-ups/${a}/proof`, { headers: buyer.headers, multipart: { gcashReference: ref(), proof: shot() } })).json()).proof;
  expect((await api.post(`/api/wallet/admin/top-ups/${a}/approve`, { headers: admin })).status()).toBe(200);
  expect((await db().paymentProof.findUniqueOrThrow({ where: { id: pa.id } })).status).toBe('ACCEPTED');
  expect((await api.post(`/api/payments/proofs/${pa.id}/accept`, { headers: admin })).status()).toBe(409);

  const b = await topUp(api, buyer);
  const pb = (await (await api.post(`/api/payments/top-ups/${b}/proof`, { headers: buyer.headers, multipart: { gcashReference: ref(), proof: shot() } })).json()).proof;
  expect((await api.post(`/api/wallet/admin/top-ups/${b}/reject`, { headers: admin, data: { adminNotes: 'No such payment in GCash' } })).status()).toBe(200);
  expect(await db().paymentProof.findUniqueOrThrow({ where: { id: pb.id } })).toMatchObject({ status: 'REJECTED', rejectReason: 'No such payment in GCash' });
});

test('penalty by GCash: proof, no wallet double-pay while it waits, accept marks PAID via GCASH and counts in /money', async ({ api, buyer, seller, world }) => {
  const admin = await world.asAdmin();
  await world.fund(buyer, 500);
  const p = (await (await api.post('/api/penalties/admin', { headers: admin, data: { userId: buyer.id, kind: 'ADMIN_ISSUED', amount: 35, reason: 'Paid by GCash in the spec' } })).json()).penalty;
  const money = await (await api.get('/api/reports/money', { headers: admin })).json();

  const url = `/api/payments/penalties/${p.id}/proof`;
  expect((await api.post(url, { headers: seller.headers, multipart: { gcashReference: ref(), proof: shot() } })).status()).toBe(403);
  const sent = await api.post(url, { headers: buyer.headers, multipart: { gcashReference: ref(), proof: shot() } });
  expect(sent.status(), await sent.text()).toBe(201);
  const proof = (await sent.json()).proof;
  expect(proof).toMatchObject({ kind: 'PENALTY', penaltyId: p.id, status: 'SUBMITTED' });
  expect(Number(proof.amount)).toBe(35);
  // While the proof waits, the wallet cannot pay it too.
  expect((await api.post(`/api/penalties/${p.id}/pay`, { headers: buyer.headers })).status()).toBe(409);
  const mine = await (await api.get('/api/penalties/mine', { headers: buyer.headers })).json();
  expect(mine.penalties.find((x: any) => x.id === p.id).proof).toMatchObject({ id: proof.id, status: 'SUBMITTED' });

  const balance = await world.balance(buyer);
  const ok = await api.post(`/api/payments/proofs/${proof.id}/accept`, { headers: admin });
  expect(ok.status(), await ok.text()).toBe(200);
  expect(await db().penalty.findUniqueOrThrow({ where: { id: p.id } })).toMatchObject({ status: 'PAID', paidVia: 'GCASH' });
  expect(await world.balance(buyer)).toBeCloseTo(balance, 2); // the wallet is untouched: the money came by GCash
  const after = await (await api.get('/api/reports/money', { headers: admin })).json();
  expect(after.earned.penalties).toBeCloseTo(money.earned.penalties + 35, 2);
  expect(after.cash.receivedTotal).toBeCloseTo(money.cash.receivedTotal + 35, 2);
  expect(after.books.difference).toBeCloseTo(money.books.difference, 2); // in and earned by the same amount: still balanced
  expect((await api.post(url, { headers: buyer.headers, multipart: { gcashReference: ref(), proof: shot() } })).status()).toBe(409);

  // A penalty paid from the wallet while a proof waits is impossible, and a waived one refuses proofs.
  const w = (await (await api.post('/api/penalties/admin', { headers: admin, data: { userId: buyer.id, kind: 'ADMIN_ISSUED', amount: 20, reason: 'To waive in the spec' } })).json()).penalty;
  await api.post(`/api/penalties/admin/${w.id}/waive`, { headers: admin, data: { note: 'Let it go' } });
  expect((await api.post(`/api/payments/penalties/${w.id}/proof`, { headers: buyer.headers, multipart: { gcashReference: ref(), proof: shot() } })).status()).toBe(409);
});
