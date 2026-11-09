import { db, expect, test } from '../works/_works';

/**
 * Phase 5E E11.2 (owner 2026-11-10: "think critically, find missing parts of features"): an admin's reason for refusing money
 * reaches the person. A denied cashout and a rejected top-up said nothing about why: the note was stored (cashout) or kept only
 * in the audit log (top-up). Now both are on the user's own rows and in the notification. Additive fields only.
 */

test.describe.configure({ mode: 'serial', timeout: 120_000 });

test('a rejected top-up keeps the admin note on the payer\'s row and the notification says why', async ({ api, buyer, world }) => {
  const admin = await world.asAdmin();
  const created = await (await api.post('/api/wallet/top-up', { headers: buyer.headers, data: { amount: 25000 } })).json();
  const res = await api.post(`/api/wallet/admin/top-ups/${created.id}/reject`, { headers: admin, data: { adminNotes: 'No GCash payment with that reference arrived' } });
  expect(res.status(), await res.text()).toBe(200);
  const mine = await (await api.get('/api/wallet/payments?limit=10', { headers: buyer.headers })).json();
  expect(mine.payments.find((p: any) => p.id === created.id)).toMatchObject({ status: 'rejected', adminNotes: 'No GCash payment with that reference arrived' });
  const note = await db().notification.findFirst({ where: { userId: buyer.id, kind: 'TOPUP_DECIDED' }, orderBy: { createdAt: 'desc' } });
  expect(note?.body).toContain('Reason: No GCash payment with that reference arrived');
  expect(await world.balance(buyer)).toBe(0);
});

test('a denied cashout shows the admin note on the user\'s row and in the notification; the money is back once', async ({ api, buyer, world }) => {
  const admin = await world.asAdmin();
  await world.fund(buyer, 300);
  const asked = await api.post('/api/wallet/cashout', { headers: buyer.headers, data: { amount: 200, method: 'GCASH', accountNumber: '09171234567', accountName: 'Works Buyer' } });
  expect(asked.status(), await asked.text()).toBe(201);
  const { request } = await asked.json();
  expect(await world.balance(buyer)).toBe(100);
  const deny = await api.post(`/api/cashouts/${request.id}/deny`, { headers: admin, data: { adminNotes: 'The GCash name does not match the account' } });
  expect(deny.status(), await deny.text()).toBe(200);
  const mine = await (await api.get('/api/wallet/cashouts?limit=10', { headers: buyer.headers })).json();
  expect(mine.requests.find((r: any) => r.id === request.id)).toMatchObject({ status: 'DENIED', adminNotes: 'The GCash name does not match the account' });
  const note = await db().notification.findFirst({ where: { userId: buyer.id, kind: 'CASHOUT_DECIDED' }, orderBy: { createdAt: 'desc' } });
  expect(note?.body).toContain('Reason: The GCash name does not match the account');
  expect(await world.balance(buyer)).toBe(300);
});
