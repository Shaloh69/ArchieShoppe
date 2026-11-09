import { db, expect, test } from '../works/_works';

/**
 * Phase 5E E11.6 (owner 2026-11-10: "Admin dont see Evidences Shown"): a penalty's order, item and locker opening are returned with
 * it (additive `evidence`): the admin list carries the opening's recording; the user's own list carries the item and when the
 * locker was opened, never the clip (recordings are for admins and that locker's seller only).
 */

test.describe.configure({ mode: 'serial', timeout: 120_000 });

test('a left-open penalty carries its item and opening; the admin sees the recording, the user does not', async ({ api, seller, world }) => {
  const admin = await world.asAdmin();
  const item = await world.listItem(seller, { title: 'Penalty evidence item', price: 90 });
  expect((await api.post('/api/items/verify-seller-code', { data: { code: item.sellerCode, open: true } })).status()).toBe(200);
  const opening = await db().lockerOpening.findFirstOrThrow({ where: { itemId: item.id }, orderBy: { unlockedAt: 'desc' } });
  const review = await api.post(`/api/openings/admin/${opening.id}/review`, { headers: admin, data: { closed: false, note: 'Door left open for the whole clip' } });
  expect(review.status(), await review.text()).toBe(200);
  const penaltyId = (await db().lockerOpening.findUniqueOrThrow({ where: { id: opening.id } })).penaltyId;
  expect(penaltyId).toBeTruthy();

  const all = await (await api.get('/api/penalties/admin/all?limit=100', { headers: admin })).json();
  const row = (all.penalties ?? all).find((p: any) => p.id === penaltyId);
  expect(row.evidence.item).toMatchObject({ id: item.id, title: 'Penalty evidence item' });
  expect(row.evidence.opening).toMatchObject({ id: opening.id, slotId: opening.slotId, recordingStatus: expect.any(String) });
  expect(row.evidence.opening).toHaveProperty('recordingUrl');

  const mine = await (await api.get('/api/penalties/mine', { headers: seller.headers })).json();
  const own = (mine.penalties ?? mine).find((p: any) => p.id === penaltyId);
  expect(own.evidence.item).toMatchObject({ id: item.id, title: 'Penalty evidence item' });
  expect(own.evidence.opening).toMatchObject({ id: opening.id, slotId: opening.slotId, recorded: expect.any(Boolean) });
  expect(own.evidence.opening).not.toHaveProperty('recordingUrl');
});
