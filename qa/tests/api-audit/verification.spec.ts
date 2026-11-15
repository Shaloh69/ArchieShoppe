import { existsSync } from 'node:fs';
import path from 'node:path';
import { PNG as PNGJS } from 'pngjs';
import { db, expect, test } from '../works/_works';

/**
 * Phase 5E E11.5 (owner 2026-11-10: "find missing parts of features"; EngiRent's ID photo + staff queue): account verification
 * with a student-ID photo. docs/decisions/account-verification.md.
 *
 *   POST /api/verification                     student: multipart `photo` (jpg/png/webp by content, <= 8 MB); one PENDING at a
 *                                              time (409), not when already verified (409)
 *   GET  /api/verification/mine                student: the latest request (status, reason, dates) + isVerified
 *   GET  /api/verification/:id/photo           the owner or an admin only (401 / 403 / 404), private, no-store, nosniff
 *   GET  /api/verification/admin?status=       admin: the queue, oldest first, with the student's name, email and counts
 *   POST /api/verification/admin/:id/decide    admin: {approved:true} sets isVerified; {approved:false, reason 10..500} refuses;
 *                                              both notify (VERIFICATION_DECIDED) and audit; a decided request is 409
 *
 * The photo is personal data: it is stored under PRIVATE_MEDIA_DIR, never under /media, and no response carries a /media URL
 * for it. Deleting the account (E8.3, both modes) deletes the requests and the files.
 */

test.describe.configure({ mode: 'serial', timeout: 120_000 });


// Test accounts start verified (2026-11-15, _works.ts register); these tests are about an account that is not yet.
test.beforeEach(async ({ buyer, seller }) => {
  await db().user.update({ where: { id: buyer.id }, data: { isVerified: false } });
  await db().user.update({ where: { id: seller.id }, data: { isVerified: false } });
});

// A real PNG (content sniffing must accept it); the fake below is a .png name over text (refused).
const PNG = PNGJS.sync.write(new PNGJS({ width: 4, height: 3 }));
const photo = (buffer = PNG, name = 'student-id.png', mimeType = 'image/png') => ({ photo: { name, mimeType, buffer } });
const REASON = 'The photo is blurred: the name and ID number cannot be read.';

// On the server PC the API runs from this same checkout, so its private folder is readable here (dev default
// server/private-media). Elsewhere (the kiosk PC) the file checks are skipped; the HTTP checks still run.
const PRIVATE_DIR = path.resolve(__dirname, '../../../server/private-media');
const canSeeFiles = () => existsSync(PRIVATE_DIR);

test('upload: sign-in, a real image, size, one pending at a time; nothing under /media', async ({ api, buyer }) => {
  expect((await api.post('/api/verification', { multipart: photo() })).status()).toBe(401);
  expect((await api.post('/api/verification', { headers: buyer.headers, multipart: {} })).status()).toBe(400);
  const txt = await api.post('/api/verification', { headers: buyer.headers, multipart: photo(Buffer.from('not an image'), 'id.txt', 'text/plain') });
  expect(txt.status()).toBe(400);
  const fake = await api.post('/api/verification', { headers: buyer.headers, multipart: photo(Buffer.from('<html>not a png</html>')) });
  expect(fake.status(), 'a .png name over other content is refused').toBe(400);
  const big = await api.post('/api/verification', { headers: buyer.headers, multipart: photo(Buffer.concat([PNG, Buffer.alloc(8 * 1024 * 1024)])) });
  expect(big.status()).toBe(413);
  expect(await db().verificationRequest.count({ where: { userId: buyer.id } }), 'nothing stored on a refusal').toBe(0);

  const ok = await api.post('/api/verification', { headers: buyer.headers, multipart: photo() });
  expect(ok.status(), await ok.text()).toBe(201);
  const body = await ok.json();
  expect(body.request).toMatchObject({ status: 'PENDING', reason: null, photoUrl: `/api/verification/${body.request.id}/photo` });
  expect(JSON.stringify(body)).not.toContain('/media');
  expect(body.request).not.toHaveProperty('photoPath');

  const row = await db().verificationRequest.findUniqueOrThrow({ where: { id: body.request.id } });
  expect(row).toMatchObject({ userId: buyer.id, status: 'PENDING', mimeType: 'image/png' });
  expect(row.photoPath).not.toMatch(/^\/?media/);
  expect(path.isAbsolute(row.photoPath), 'a path relative to PRIVATE_MEDIA_DIR').toBe(false);
  // Not served statically: the same name under /media is a 404.
  expect((await api.get(`/media/${row.photoPath.replace(/\\/g, '/')}`)).status()).toBe(404);
  expect((await api.get(`/media/${path.basename(row.photoPath)}`)).status()).toBe(404);
  if (canSeeFiles()) expect(existsSync(path.join(PRIVATE_DIR, row.photoPath)), 'the file is in the private folder').toBe(true);

  const again = await api.post('/api/verification', { headers: buyer.headers, multipart: photo() });
  expect(again.status(), 'one pending request at a time').toBe(409);

  const mine = await (await api.get('/api/verification/mine', { headers: buyer.headers })).json();
  expect(mine).toMatchObject({ isVerified: false, request: { id: body.request.id, status: 'PENDING' } });
  expect((await api.get('/api/verification/mine')).status()).toBe(401);
});

test('the photo: the owner and an admin only, private and not sniffable', async ({ api, buyer, seller, world }) => {
  const admin = await world.asAdmin();
  const { request } = await (await api.post('/api/verification', { headers: buyer.headers, multipart: photo() })).json();
  const url = `/api/verification/${request.id}/photo`;
  expect((await api.get(url)).status()).toBe(401);
  expect((await api.get(url, { headers: seller.headers })).status(), 'another student').toBe(403);
  expect((await api.get('/api/verification/no-such-request/photo', { headers: admin })).status()).toBe(404);
  for (const headers of [buyer.headers, admin]) {
    const res = await api.get(url, { headers });
    expect(res.status()).toBe(200);
    expect(res.headers()['content-type']).toBe('image/png');
    expect(res.headers()['cache-control']).toContain('no-store');
    expect(res.headers()['cache-control']).toContain('private');
    expect(res.headers()['x-content-type-options']).toBe('nosniff');
    expect(Buffer.compare(await res.body(), PNG)).toBe(0);
  }
});

test('the queue: admin only, oldest first, with the student and their counts', async ({ api, buyer, seller, world }) => {
  const admin = await world.asAdmin();
  const first = (await (await api.post('/api/verification', { headers: seller.headers, multipart: photo() })).json()).request;
  const second = (await (await api.post('/api/verification', { headers: buyer.headers, multipart: photo() })).json()).request;
  expect((await api.get('/api/verification/admin')).status()).toBe(401);
  expect((await api.get('/api/verification/admin', { headers: buyer.headers })).status()).toBe(403);
  expect((await api.get('/api/verification/admin?status=NOPE', { headers: admin })).status()).toBe(400);

  const res = await api.get('/api/verification/admin?status=PENDING&limit=200', { headers: admin });
  expect(res.status(), await res.text()).toBe(200);
  const { requests, total } = await res.json();
  expect(total).toBeGreaterThanOrEqual(2);
  const ids = requests.map((r: any) => r.id);
  expect(ids.indexOf(first.id)).toBeGreaterThanOrEqual(0);
  expect(ids.indexOf(first.id), 'oldest first').toBeLessThan(ids.indexOf(second.id));
  const row = requests.find((r: any) => r.id === second.id);
  expect(row).toMatchObject({ status: 'PENDING', photoUrl: `/api/verification/${second.id}/photo` });
  expect(row.user).toMatchObject({ id: buyer.id, email: buyer.email, fullName: 'Works Buyer', isVerified: false, listings: 0, orders: 0 });
  expect(row.user.createdAt).toBeTruthy();
  expect(row).not.toHaveProperty('photoPath');
  expect(requests.every((r: any) => r.status === 'PENDING')).toBe(true);
});

test('decide: refuse needs a reason the student reads; they may send again; approve verifies; decided twice is 409', async ({ api, buyer, world }) => {
  const admin = await world.asAdmin();
  const { request } = await (await api.post('/api/verification', { headers: buyer.headers, multipart: photo() })).json();
  const decide = (id: string, headers: Record<string, string>, data: object) => api.post(`/api/verification/admin/${id}/decide`, { headers, data });

  expect((await decide(request.id, {}, { approved: true })).status()).toBe(401);
  expect((await decide(request.id, buyer.headers, { approved: true })).status()).toBe(403);
  expect((await decide('no-such-request', admin, { approved: true })).status()).toBe(404);
  for (const data of [{}, { approved: 'yes' }, { approved: false }, { approved: false, reason: 'blurry' }, { approved: false, reason: 'x'.repeat(501) }]) {
    expect((await decide(request.id, admin, data)).status(), JSON.stringify(data).slice(0, 40)).toBe(400);
  }

  const refused = await decide(request.id, admin, { approved: false, reason: REASON });
  expect(refused.status(), await refused.text()).toBe(200);
  expect((await refused.json()).request).toMatchObject({ id: request.id, status: 'REFUSED', reason: REASON });
  const row = await db().verificationRequest.findUniqueOrThrow({ where: { id: request.id } });
  expect(row.decidedAt).toBeTruthy();
  expect(row.decidedById).toBeTruthy();
  expect((await db().user.findUniqueOrThrow({ where: { id: buyer.id } })).isVerified).toBe(false);
  const note = await db().notification.findFirst({ where: { userId: buyer.id, kind: 'VERIFICATION_DECIDED' }, orderBy: { createdAt: 'desc' } });
  expect(note?.body).toContain(REASON);
  expect(await db().auditLog.count({ where: { entity: `verification:${request.id}`, action: 'VERIFICATION_REFUSED' } })).toBe(1);
  expect((await decide(request.id, admin, { approved: true })).status(), 'decided once').toBe(409);
  const mine = await (await api.get('/api/verification/mine', { headers: buyer.headers })).json();
  expect(mine).toMatchObject({ isVerified: false, request: { status: 'REFUSED', reason: REASON } });

  // A new photo after a refusal, then approved.
  const next = await api.post('/api/verification', { headers: buyer.headers, multipart: photo() });
  expect(next.status(), await next.text()).toBe(201);
  const nextId = (await next.json()).request.id;
  const approved = await decide(nextId, admin, { approved: true });
  expect(approved.status(), await approved.text()).toBe(200);
  expect((await approved.json()).request).toMatchObject({ status: 'APPROVED', reason: null });
  expect((await db().user.findUniqueOrThrow({ where: { id: buyer.id } })).isVerified).toBe(true);
  expect(await db().notification.count({ where: { userId: buyer.id, kind: 'VERIFICATION_DECIDED' } })).toBe(2);
  expect(await db().auditLog.count({ where: { entity: `verification:${nextId}`, action: 'VERIFICATION_APPROVED' } })).toBe(1);
  expect((await api.post('/api/verification', { headers: buyer.headers, multipart: photo() })).status(), 'already verified').toBe(409);
  // The existing direct switch keeps its contract (unchanged): an admin can still turn it off and on.
  expect((await api.patch(`/api/users/admin/${buyer.id}`, { headers: admin, data: { isVerified: false } })).status()).toBe(200);
});

test('deleting the account deletes its requests and photo files, in both deletion modes', async ({ api, buyer, seller, world }) => {
  const admin = await world.asAdmin();
  const deactivate = (id: string) => api.post(`/api/users/admin/${id}/deactivate`, { headers: admin, data: { reason: 'Verification spec: account closing' } });
  const del = (id: string, email: string) => api.post(`/api/users/admin/${id}/delete`, { headers: admin, data: { reason: 'Verification spec: asked to be deleted', confirmEmail: email } });

  // Removed outright (no money history).
  const a = (await (await api.post('/api/verification', { headers: buyer.headers, multipart: photo() })).json()).request;
  const aPath = (await db().verificationRequest.findUniqueOrThrow({ where: { id: a.id } })).photoPath;
  expect((await deactivate(buyer.id)).status()).toBe(200);
  const removed = await del(buyer.id, buyer.email);
  expect(removed.status(), await removed.text()).toBe(200);
  expect(await removed.json()).toEqual({ mode: 'removed' });
  expect(await db().verificationRequest.count({ where: { userId: buyer.id } })).toBe(0);
  expect((await api.get(`/api/verification/${a.id}/photo`, { headers: admin })).status()).toBe(404);
  if (canSeeFiles()) expect(existsSync(path.join(PRIVATE_DIR, aPath)), 'the removed account\'s photo file').toBe(false);

  // Erased, books kept (a wallet history): the requests and files still go.
  await world.fund(seller, 100);
  await db().user.update({ where: { id: seller.id }, data: { walletBalance: 0 } }); // as if the cashout was sent
  const b = (await (await api.post('/api/verification', { headers: seller.headers, multipart: photo() })).json()).request;
  const bPath = (await db().verificationRequest.findUniqueOrThrow({ where: { id: b.id } })).photoPath;
  expect((await deactivate(seller.id)).status()).toBe(200);
  const erased = await del(seller.id, seller.email);
  expect(erased.status(), await erased.text()).toBe(200);
  expect(await erased.json()).toEqual({ mode: 'erased' });
  expect(await db().verificationRequest.count({ where: { userId: seller.id } })).toBe(0);
  if (canSeeFiles()) expect(existsSync(path.join(PRIVATE_DIR, bPath)), 'the erased account\'s photo file').toBe(false);
});
