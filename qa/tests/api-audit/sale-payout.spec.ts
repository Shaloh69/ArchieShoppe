import { execFile } from 'node:child_process';
import path from 'node:path';
import { promisify } from 'node:util';
import { db, expect, test } from '../works/_works';

/**
 * A sale pays its seller the price they listed, whatever the fee does afterwards, and the hold
 * release settles a sale exactly as an admin's completion does (found 2026-10-31 while building
 * elements/tooltip's fee explanation; docs/decisions/sale-payout-at-purchase-price.md).
 *
 * Before: completeOrder and the hold-release cron paid totalAmount / (1 + the fee rate at
 * settlement), so a fee changed between a purchase and its pickup paid the seller another price;
 * the cron also updated the order unconditionally (racing an admin's completion: paid twice) and
 * wrote no COMMISSION row (/money's books check lost the commission of every auto-released sale).
 *
 * Invariants:
 *   1. the seller's payout is the item's price at purchase; payout + commission = what the buyer paid;
 *   2. every settled sale has exactly one SELLER_PAYOUT and one COMMISSION row, whichever path settled it;
 *   3. a sale settles once even when the cron and an admin settle it at the same moment.
 *
 * The fee is a global setting: each test restores it in `finally`. Each test lists an item and
 * takes a locker slot (the local DB has two free): serial.
 */

test.describe.configure({ mode: 'serial' });

const run = promisify(execFile);
const SERVER = path.resolve(__dirname, '../../../server');

async function releaseHoldsOnce(): Promise<number> {
  const { stdout } = await run('npx', ['ts-node', '--transpile-only', 'tests/releaseHolds.once.ts'], {
    cwd: SERVER,
    shell: process.platform === 'win32',
  });
  return Number(/released=(\d+)/.exec(stdout)?.[1] ?? NaN);
}

async function settlement(orderId: string) {
  const rows = await db().walletTransaction.findMany({ where: { referenceId: orderId } });
  const of = (type: string) => rows.filter((r: any) => r.type === type);
  return { payouts: of('SELLER_PAYOUT'), commissions: of('COMMISSION') };
}

async function withFee<T>(api: any, admin: Record<string, string>, body: () => Promise<T>) {
  const before = (await (await api.get('/api/config/platform-fee')).json()).feePct;
  try {
    return await body();
  } finally {
    const res = await api.patch('/api/config/platform-fee', { headers: admin, data: { feePct: before } });
    expect(res.status(), 'fee restored').toBe(200);
  }
}

const setFee = async (api: any, admin: Record<string, string>, feePct: number) => {
  const res = await api.patch('/api/config/platform-fee', { headers: admin, data: { feePct } });
  expect(res.status(), await res.text()).toBe(200);
};

test('fee raised after the purchase: an admin completion pays the listed price, the platform keeps the fee it charged', async ({ api, buyer, seller, world }) => {
  test.slow();
  const admin = await world.asAdmin();
  await withFee(api, admin, async () => {
    await setFee(api, admin, 8);
    const item = await world.listItem(seller, { title: 'Payout at purchase price', price: 200 });
    await world.fund(buyer, 300);
    const order = await world.buy(buyer, item.id);
    expect(Number(order.amount)).toBe(216); // 200 + 8 %
    const sellerBefore = await world.balance(seller);

    await setFee(api, admin, 10); // before the fix: 216 / 1.10 = 196.36 to the seller
    const res = await api.post(`/api/orders/${order.id}/complete`, { headers: admin });
    expect(res.status(), await res.text()).toBe(200);

    const s = await settlement(order.id);
    expect(s.payouts).toHaveLength(1);
    expect(s.commissions).toHaveLength(1);
    expect(Number(s.payouts[0].amount)).toBe(200);
    expect(Number(s.commissions[0].amount)).toBe(16);
    expect(await world.balance(seller)).toBeCloseTo(sellerBefore + 200, 2);
  });
});

test('fee lowered, then the hold expires: the cron pays the listed price and records the commission', async ({ api, buyer, seller, world }) => {
  test.slow();
  const admin = await world.asAdmin();
  await withFee(api, admin, async () => {
    await setFee(api, admin, 8);
    const item = await world.listItem(seller, { title: 'Payout by the cron', price: 250 });
    await world.fund(buyer, 300);
    const order = await world.buy(buyer, item.id);
    expect(Number(order.amount)).toBe(270);
    await setFee(api, admin, 0); // before the fix: 270 / 1.00 = 270 to the seller, the fee given away

    await db().order.update({ where: { id: order.id }, data: { holdEndsAt: new Date(Date.now() - 60_000), pickedUpAt: new Date(Date.now() - 25 * 3_600_000) } });
    expect(await releaseHoldsOnce()).toBeGreaterThanOrEqual(1);

    const row = await db().order.findUnique({ where: { id: order.id }, include: { item: true, events: true } });
    expect(row.status).toBe('COMPLETED');
    expect(row.item.status).toBe('SOLD');
    expect(row.events.map((e: any) => e.event)).toContain('HOLD_EXPIRED_AUTO_COMPLETE');
    const s = await settlement(order.id);
    expect(s.payouts).toHaveLength(1);
    expect(s.payouts[0].description).toBe('Auto-release: Payout by the cron');
    expect(Number(s.payouts[0].amount)).toBe(250);
    expect(s.commissions, 'the cron records the commission too: /money counts it as earned').toHaveLength(1);
    expect(Number(s.commissions[0].amount)).toBe(20);

    // Already settled: another pass leaves it alone.
    await releaseHoldsOnce();
    expect((await settlement(order.id)).payouts).toHaveLength(1);
  });
});

test('the cron and an admin settle the same expired hold at once: the seller is paid once', async ({ api, buyer, seller, world }) => {
  test.slow();
  const admin = await world.asAdmin();
  const item = await world.listItem(seller, { title: 'Payout race', price: 120 });
  await world.fund(buyer, 200);
  const order = await world.buy(buyer, item.id);
  await db().order.update({ where: { id: order.id }, data: { holdEndsAt: new Date(Date.now() - 60_000), pickedUpAt: new Date(Date.now() - 25 * 3_600_000) } });

  const [cron, ...completes] = await Promise.all([
    releaseHoldsOnce(),
    ...Array.from({ length: 3 }, () => api.post(`/api/orders/${order.id}/complete`, { headers: admin })),
  ]);
  const ok = completes.filter((r) => r.status() === 200).length;
  for (const r of completes) expect([200, 400]).toContain(r.status());
  expect(ok + (cron >= 1 ? 1 : 0), `admin 200s: ${ok}, cron released: ${cron}`).toBeGreaterThanOrEqual(1);

  const s = await settlement(order.id);
  expect(s.payouts, 'one payout whoever won').toHaveLength(1);
  expect(s.commissions).toHaveLength(1);
  expect(Number(s.payouts[0].amount) + Number(s.commissions[0].amount)).toBeCloseTo(Number(order.amount), 2);
});

// The price a buyer is shown is the price they are charged, to the centavo (found the same day by
// the tooltip's fee card: ₱200 at 10 % was shown as ₱220.01 and charged ₱220.00; ₱150 at 7 % was
// charged a ₱10.51 fee). utils/money.ts priceWithFee, used by both the item and the order.
for (const [price, feePct, fee, total] of [
  [200, 10, 20, 220],
  [150, 7, 10.5, 160.5],
] as const) {
  test(`₱${price} at ${feePct} %: shown ₱${total}, fee ₱${fee}, charged ₱${total}, seller paid ₱${price}`, async ({ api, buyer, seller, world }) => {
    test.slow();
    const admin = await world.asAdmin();
    await withFee(api, admin, async () => {
      await setFee(api, admin, feePct);
      const item = await world.listItem(seller, { title: `Shown is charged ${price}`, price });
      const shown = (await (await api.get(`/api/items/${item.id}`)).json()).item;
      expect([shown.serviceFee, shown.displayPrice]).toEqual([fee, total]);
      const listed = (await (await api.get(`/api/items?limit=50`)).json()).items.find((i: any) => i.id === item.id);
      expect(listed?.displayPrice, 'the list shows the same total').toBe(total);

      await world.fund(buyer, total + 10);
      const before = await world.balance(buyer);
      const order = await world.buy(buyer, item.id);
      expect(Number(order.amount)).toBe(total);
      expect(await world.balance(buyer)).toBeCloseTo(before - total, 2);

      expect((await api.post(`/api/orders/${order.id}/complete`, { headers: admin })).status()).toBe(200);
      const s = await settlement(order.id);
      expect(Number(s.payouts[0].amount)).toBe(price);
      expect(Number(s.commissions[0].amount)).toBe(fee);
    });
  });
}
