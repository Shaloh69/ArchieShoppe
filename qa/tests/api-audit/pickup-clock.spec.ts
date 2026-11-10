import WebSocket from 'ws';
import { execFile } from 'node:child_process';
import path from 'node:path';
import { promisify } from 'node:util';
import { API_URL, db, expect, test } from '../works/_works';
import { espSecret } from './_helpers';

/**
 * Phase 5E E11.15 (docs/decisions/pickup-clock-and-collection.md), against the real API and DB: a purchase waits 48 h at its
 * locker; the first DELIVERED pickup (the kiosk code with a board connected) starts a 24 h inspection window; at the deadline a
 * picked-up order completes and pays the seller once, and one never picked up is cancelled and the buyer paid back in full; the
 * buyer can say "All good" early; reminders go out once each, 24 h and 2 h before; refunds are clocked from the pickup.
 * Serial: one fake board and one hold-release pass at a time.
 */

test.describe.configure({ mode: 'serial', timeout: 120_000 });

const HOUR = 3_600_000;
const run = promisify(execFile);
const SERVER = path.resolve(__dirname, '../../../server');

async function releaseOnce(): Promise<{ released: number; reminded: number }> {
  const { stdout } = await run('npx', ['ts-node', '--transpile-only', 'tests/releaseHolds.once.ts'], { cwd: SERVER, shell: process.platform === 'win32' });
  return { released: Number(/released=(\d+)/.exec(stdout)?.[1]), reminded: Number(/reminded=(\d+)/.exec(stdout)?.[1]) };
}

/** A pretend locker board on /ws/esp under the slot's real device id, so the API's unlock is DELIVERED. */
async function fakeBoard(slotId: string) {
  const slot = await db().lockerSlot.findUniqueOrThrow({ where: { slotId }, select: { kioskDevice: { select: { deviceId: true } } } });
  const deviceId = slot.kioskDevice?.deviceId ?? 'Kiosk-1';
  const ws = new WebSocket(`${API_URL.replace(/^http/, 'ws')}/ws/esp?deviceId=${encodeURIComponent(deviceId)}`, {
    headers: { Authorization: `Bearer ${espSecret()}` },
  });
  const unlocks: string[] = [];
  ws.on('message', (raw) => {
    const m = JSON.parse(raw.toString());
    if (m.type === 'UNLOCK_SLOT') unlocks.push(m.slotId);
  });
  await new Promise<void>((resolve, reject) => {
    ws.once('open', () => resolve());
    ws.once('error', reject);
  });
  await new Promise((r) => setTimeout(r, 300));
  return {
    unlocks,
    close: async () => {
      if (ws.readyState === WebSocket.CLOSED) return;
      await new Promise<void>((r) => {
        ws.once('close', () => r());
        ws.close();
      });
    },
  };
}

const code = async (orderId: string) => (await db().order.findUniqueOrThrow({ where: { id: orderId } })).personalCode;
const events = async (orderId: string): Promise<string[]> =>
  (await db().orderEvent.findMany({ where: { orderId }, orderBy: { createdAt: 'asc' } })).map((e: any) => e.event as string);

test('a purchase waits 48 h; a delivered pickup starts a 24 h window; the deadline then completes the sale and pays the seller once', async ({ api, buyer, seller, world }) => {
  const item = await world.listItem(seller, { title: 'Pickup clock: picked up', price: 100 });
  await world.fund(buyer, 300);
  const order = await world.buy(buyer, item.id);
  const fresh = await db().order.findUniqueOrThrow({ where: { id: order.id } });
  expect(fresh.pickedUpAt).toBeNull();
  const wait = fresh.holdEndsAt.getTime() - fresh.createdAt.getTime();
  expect(Math.abs(wait - 48 * HOUR)).toBeLessThan(60_000);

  // Without a board the unlock is not delivered: no pickup is recorded.
  expect((await api.post('/api/orders/verify-personal-code', { data: { code: await code(order.id), open: true } })).status()).toBe(200);
  expect((await db().order.findUniqueOrThrow({ where: { id: order.id } })).pickedUpAt).toBeNull();

  const board = await fakeBoard(item.slotId);
  try {
    const res = await api.post('/api/orders/verify-personal-code', { data: { code: await code(order.id), open: true } });
    expect((await res.json()).unlocked).toBe(true);
    expect(board.unlocks).toContain(item.slotId);
  } finally {
    await board.close();
  }
  const picked = await db().order.findUniqueOrThrow({ where: { id: order.id } });
  expect(picked.pickedUpAt).not.toBeNull();
  expect(Math.abs(picked.holdEndsAt.getTime() - picked.pickedUpAt!.getTime() - 24 * HOUR)).toBeLessThan(60_000);
  expect(await events(order.id)).toContain('PICKED_UP');

  // A second pickup changes nothing (once only).
  const board2 = await fakeBoard(item.slotId);
  try {
    await api.post('/api/orders/verify-personal-code', { data: { code: await code(order.id), open: true } });
  } finally {
    await board2.close();
  }
  const again = await db().order.findUniqueOrThrow({ where: { id: order.id } });
  expect(again.pickedUpAt!.getTime()).toBe(picked.pickedUpAt!.getTime());
  expect((await events(order.id)).filter((e) => e === 'PICKED_UP')).toHaveLength(1);

  // Cancel is refused once picked up.
  expect((await api.post(`/api/orders/${order.id}/cancel`, { headers: buyer.headers })).status()).toBe(409);

  // The window ends: the sale completes, the seller paid once.
  const sellerBefore = await world.balance(seller);
  await db().order.update({ where: { id: order.id }, data: { holdEndsAt: new Date(Date.now() - 60_000) } });
  expect((await releaseOnce()).released).toBeGreaterThanOrEqual(1);
  expect((await db().order.findUniqueOrThrow({ where: { id: order.id } })).status).toBe('COMPLETED');
  expect(await world.balance(seller)).toBeCloseTo(sellerBefore + 100, 2);
  await releaseOnce();
  expect(await world.balance(seller)).toBeCloseTo(sellerBefore + 100, 2);
});

test('never picked up by the deadline: cancelled, every peso back, the item back on sale, both told, the code dead; books unchanged', async ({ api, buyer, seller, world }) => {
  const admin = await world.asAdmin();
  const books = async () => Number((await (await api.get('/api/reports/money', { headers: admin })).json()).books.difference);
  const item = await world.listItem(seller, { title: 'Pickup clock: not collected', price: 88 });
  await world.fund(buyer, 300);
  const booksBefore = await books();
  const start = await world.balance(buyer);
  const sellerStart = await world.balance(seller);
  const order = await world.buy(buyer, item.id);
  const since = new Date(Date.now() - 1000);

  await db().order.update({ where: { id: order.id }, data: { holdEndsAt: new Date(Date.now() - 60_000) } });
  expect((await releaseOnce()).released).toBeGreaterThanOrEqual(1);

  const row = await db().order.findUniqueOrThrow({ where: { id: order.id } });
  expect(row.status).toBe('CANCELLED');
  expect(await world.balance(buyer)).toBeCloseTo(start, 2);
  expect(await world.balance(seller)).toBeCloseTo(sellerStart, 2);
  const ev = await db().orderEvent.findFirstOrThrow({ where: { orderId: order.id, event: 'ORDER_CANCELLED' } });
  expect(ev.metadata).toMatchObject({ by: 'SYSTEM', reason: 'NOT_COLLECTED' });
  expect((await db().item.findUniqueOrThrow({ where: { id: item.id } })).status).toBe('ACTIVE');
  expect(await db().notification.count({ where: { userId: buyer.id, kind: 'ORDER_CANCELLED', createdAt: { gte: since } } })).toBe(1);
  expect(await db().notification.count({ where: { userId: seller.id, kind: 'ORDER_CANCELLED', createdAt: { gte: since } } })).toBe(1);
  expect((await api.post('/api/orders/verify-personal-code', { data: { code: row.personalCode, open: false } })).status()).toBeGreaterThanOrEqual(400);
  expect(await books()).toBeCloseTo(booksBefore, 2);
});

test('reminders 24 h and 2 h before the deadline, once each, only while not picked up', async ({ buyer, seller, world }) => {
  const item = await world.listItem(seller, { title: 'Pickup clock: reminders', price: 70 });
  await world.fund(buyer, 300);
  const order = await world.buy(buyer, item.id);
  const reminders = () => db().notification.count({ where: { userId: buyer.id, kind: 'PICKUP_REMINDER' } });

  await releaseOnce(); // 48 h out: none yet
  expect(await reminders()).toBe(0);
  await db().order.update({ where: { id: order.id }, data: { holdEndsAt: new Date(Date.now() + 20 * HOUR) } });
  await releaseOnce();
  await releaseOnce();
  expect(await reminders()).toBe(1);
  await db().order.update({ where: { id: order.id }, data: { holdEndsAt: new Date(Date.now() + 90 * 60_000) } });
  await releaseOnce();
  await releaseOnce();
  expect(await reminders()).toBe(2);
  expect((await events(order.id)).filter((e) => e.startsWith('PICKUP_REMINDER'))).toEqual(['PICKUP_REMINDER_24H', 'PICKUP_REMINDER_2H']);
});

test('"All good" after the pickup completes the sale at once; refused before a pickup and for someone else', async ({ api, buyer, seller, world }) => {
  const item = await world.listItem(seller, { title: 'Pickup clock: all good', price: 60 });
  await world.fund(buyer, 300);
  const order = await world.buy(buyer, item.id);
  expect((await api.post(`/api/orders/${order.id}/confirm`, { headers: buyer.headers })).status()).toBe(409);
  await db().order.update({ where: { id: order.id }, data: { pickedUpAt: new Date(), holdEndsAt: new Date(Date.now() + 24 * HOUR) } });
  expect((await api.post(`/api/orders/${order.id}/confirm`, { headers: seller.headers })).status()).toBe(403);
  const sellerBefore = await world.balance(seller);
  const res = await api.post(`/api/orders/${order.id}/confirm`, { headers: buyer.headers });
  expect(res.status(), await res.text()).toBe(200);
  expect((await db().order.findUniqueOrThrow({ where: { id: order.id } })).status).toBe('COMPLETED');
  expect(await world.balance(seller)).toBeCloseTo(sellerBefore + 60, 2);
  expect(await events(order.id)).toContain('BUYER_CONFIRMED');
  expect((await api.post(`/api/orders/${order.id}/confirm`, { headers: buyer.headers })).status()).toBe(409);
});

test('the refund policy is clocked from the pickup: 13 h after purchase but 1 h after pickup is FULL', async ({ buyer, seller, world }) => {
  const item = await world.listItem(seller, { title: 'Pickup clock: refund policy', price: 50 });
  await world.fund(buyer, 300);
  const order = await world.buy(buyer, item.id);
  await db().order.update({
    where: { id: order.id },
    data: { createdAt: new Date(Date.now() - 13 * HOUR), pickedUpAt: new Date(Date.now() - HOUR), holdEndsAt: new Date(Date.now() + 23 * HOUR) },
  });
  const refund = await world.requestRefund(buyer, order.id, 'Pickup clock: inspected it after pickup');
  expect((await db().refund.findUniqueOrThrow({ where: { id: refund.id } })).policy).toBe('FULL');
});
