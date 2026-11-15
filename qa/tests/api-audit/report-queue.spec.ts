import { db, expect, test } from '../works/_works';

/**
 * Phase 5E E8.1: GET /api/reports/queue (admin only, additive): the counts the overview's queue row shows. Invariants: only an
 * admin reads it (401 without a token, 403 for a buyer); each count follows the real rows (a chat report adds one and a dismiss
 * takes it away again; a penalty issued adds one owed with its amount).
 */

test.describe.configure({ mode: 'serial', timeout: 120_000 });

test('admin only', async ({ api, buyer }) => {
  expect((await api.get('/api/reports/queue')).status()).toBe(401);
  expect((await api.get('/api/reports/queue', { headers: buyer.headers })).status()).toBe(403);
});

test('the counts follow the real rows', async ({ api, buyer, seller, world }) => {
  const admin = await world.asAdmin();
  const read = async () => (await (await api.get('/api/reports/queue', { headers: admin })).json()).queue;
  const before = await read();
  expect(Object.keys(before).sort()).toEqual(['chatReports', 'penaltiesOwed', 'penaltiesOwedAmount', 'proofs', 'returns', 'stockReports', 'verifications']);

  // E11.5: a student-ID photo waiting adds one; deciding it takes it away. (Test accounts start verified since 2026-11-15.)
  await db().user.update({ where: { id: buyer.id }, data: { isVerified: false } });
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
  const sent = await api.post('/api/verification', { headers: buyer.headers, multipart: { photo: { name: 'id.png', mimeType: 'image/png', buffer: png } } });
  expect(sent.status(), await sent.text()).toBe(201);
  expect((await read()).verifications).toBe(before.verifications + 1);
  expect((await api.post(`/api/verification/admin/${(await sent.json()).request.id}/decide`, { headers: admin, data: { approved: true } })).status()).toBe(200);
  expect((await read()).verifications).toBe(before.verifications);

  // A chat report adds one; dismissing it takes it away.
  const item = await world.listItem(seller, { title: 'Queue fixture lamp' });
  const thread = (await (await api.post('/api/chat/threads', { headers: buyer.headers, data: { itemId: item.id } })).json()).thread;
  const msg = (await (await api.post(`/api/chat/threads/${thread.id}/messages`, { headers: seller.headers, data: { body: 'Queue fixture message' } })).json()).message;
  expect((await api.post(`/api/chat/messages/${msg.id}/report`, { headers: buyer.headers, data: { reason: 'Queue fixture report' } })).status()).toBe(200);
  expect((await read()).chatReports).toBe(before.chatReports + 1);
  expect((await api.post(`/api/chat/admin/messages/${msg.id}/dismiss`, { headers: admin })).status()).toBe(200);
  expect((await read()).chatReports).toBe(before.chatReports);

  // A penalty issued by an admin is owed until paid.
  const issued = await api.post('/api/penalties/admin', { headers: admin, data: { userId: buyer.id, kind: 'ADMIN_ISSUED', amount: 25, reason: 'Queue fixture penalty' } });
  expect(issued.status(), await issued.text()).toBe(201);
  const after = await read();
  expect(after.penaltiesOwed).toBe(before.penaltiesOwed + 1);
  expect(after.penaltiesOwedAmount).toBeCloseTo(before.penaltiesOwedAmount + 25, 2);
});
