import { db, expect, loginUI, purgeUsers, test } from '../_works';

/**
 * Proves the works fixtures themselves (Phase 5D §5D.1) before any item relies on them:
 * the builders make real rows through the real API, the money moves as it should, and the
 * purge leaves nothing behind. Not an item's spec; items get <kind>-<item>.works.spec.ts.
 */

test('builders make a real listing, order and refund; money moves; purge leaves nothing', async ({ buyer, seller, world }) => {
  const item = await world.listItem(seller, { price: 150 });
  expect(item.slotId, 'the listing holds a real locker slot').toBeTruthy();

  await world.fund(buyer, 500);
  const before = await world.balance(buyer);
  expect(before).toBe(500);

  const order = await world.buy(buyer, item.id);
  expect(order.status).toBe('HELD');
  expect(await world.balance(buyer), 'the buyer is charged exactly the order amount').toBeCloseTo(before - Number(order.amount), 2);

  const refund = await world.requestRefund(buyer, order.id);
  expect(refund.status).toBe('REQUESTED');

  await purgeUsers([buyer.id, seller.id]);
  const p = db();
  expect(await p.user.count({ where: { id: { in: [buyer.id, seller.id] } } })).toBe(0);
  expect(await p.item.count({ where: { id: item.id } })).toBe(0);
  expect(await p.order.count({ where: { id: order.id } })).toBe(0);
  expect(await p.refund.count({ where: { id: refund.id } })).toBe(0);
  expect(await p.walletTransaction.count({ where: { userId: { in: [buyer.id, seller.id] } } })).toBe(0);
  expect(await p.item.count({ where: { slotId: item.slotId } }), 'the slot is free again').toBe(0);
});

test('a throwaway account logs into the shop through the real form', async ({ page, buyer }) => {
  await loginUI(page, buyer);
  expect(new URL(page.url()).pathname).not.toMatch(/^\/auth/);
});

test('purge refuses an account that is not a works throwaway', async () => {
  const seeded = await db().user.findUnique({ where: { email: 'buyer@demo.com' }, select: { id: true } });
  expect(seeded, 'the seeded demo buyer exists').toBeTruthy();
  await expect(purgeUsers([seeded.id])).rejects.toThrow(/not a works throwaway/);
});
