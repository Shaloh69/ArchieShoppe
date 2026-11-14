import { db, expect, test } from '../works/_works';

/**
 * GET /api/lockers (2026-11-14, owner: the kiosk and the listing page said 6 of 6 free with one locker rented): every slot carries
 * `rented`, true exactly when an ACTIVE rental holds it (the slot's status stays EMPTY until an item is dropped in), and it
 * reveals nothing else about the rental (no subscription, no owner).
 */

test('rented is true exactly for slots with an active rental, and leaks no rental detail', async ({ api }) => {
  const res = await api.get('/api/lockers');
  expect(res.status()).toBe(200);
  const { slots } = await res.json();
  const active = await db().lockerSubscription.findMany({ where: { status: 'ACTIVE' }, select: { slotId: true } });
  const held = new Set(active.map((s: { slotId: string }) => s.slotId));
  expect(slots.length).toBeGreaterThan(0);
  for (const s of slots) {
    expect(typeof s.rented).toBe('boolean');
    expect(s.rented, s.slotId).toBe(held.has(s.slotId));
    expect(s).not.toHaveProperty('subscriptions');
  }
});
