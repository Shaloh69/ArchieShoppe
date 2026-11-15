import { execFile } from 'node:child_process';
import path from 'node:path';
import { promisify } from 'node:util';
import { db, expect, test } from '../works/_works';
import { withPhotos } from '../_listing-media';

/**
 * Phase 5E E11.21 (docs/decisions/pickup-clock-and-collection.md, fees in penalties-and-manual-payments.md): the penalties the system
 * issues by itself, against the real API and DB. The jobs run through POST /api/subscriptions/admin/expire-overdue (the hourly cron
 * runs the same pass; its response carries `penalties`).
 *
 *   NO_DROP_OFF       ACTIVE, approved 48 h+ ago (items.activatedAt), no order, no drop-off evidence: off sale, locker left, ₱20, seller told.
 *                     Approved 47 h ago, dropped off (a placement photo), or approved before the column existed: untouched.
 *   UNCOLLECTED_ITEM  awaiting collection: ₱10 per full day up to ₱100, one row a day, never twice for the same day; told on day 1 and at the cap.
 *   REPEAT_NO_SHOW    3 orders cancelled "not collected" in 30 days: REPEAT_NO_SHOW, ₱0, account on hold; not again until a new no-show after it.
 */

test.describe.configure({ mode: 'serial', timeout: 120_000 });

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const run = promisify(execFile);
const SERVER = path.resolve(__dirname, '../../../server');

const penalties = (where: Record<string, unknown>): Promise<any[]> => db().penalty.findMany({ where: where as any, orderBy: { createdAt: 'asc' } });
const told = (userId: string): Promise<any[]> => db().notification.findMany({ where: { userId, kind: 'PENALTY_ISSUED' } });

async function jobs(api: any, world: any) {
  const res = await api.post('/api/subscriptions/admin/expire-overdue', { headers: await world.asAdmin() });
  expect(res.status(), await res.text()).toBe(200);
  return (await res.json()).penalties as { noDropOff: string[]; uncollected: number; repeatNoShow: string[] };
}

/** Gives the throwaway listing's locker back so a long spec file does not run the six-locker dev DB dry. */
async function free(itemId: string) {
  const row = await db().item.findUnique({ where: { id: itemId }, select: { slotId: true, lockerSubscriptionId: true } });
  if (!row) return;
  const sub = row.lockerSubscriptionId ? await db().lockerSubscription.findUnique({ where: { id: row.lockerSubscriptionId }, select: { slotId: true } }) : null;
  const slotId = row.slotId ?? sub?.slotId ?? null;
  await db().item.update({ where: { id: itemId }, data: { slotId: null, awaitingCollectionSince: null, status: 'REMOVED' } });
  if (row.lockerSubscriptionId) await db().lockerSubscription.updateMany({ where: { id: row.lockerSubscriptionId, status: 'ACTIVE' }, data: { status: 'ENDED', endedAt: new Date(), activeSlotId: null } });
  if (slotId) await db().lockerSlot.update({ where: { slotId }, data: { status: 'EMPTY' } });
}

test('the penalty route and the jobs need an admin', async ({ api, buyer }) => {
  expect((await api.post('/api/subscriptions/admin/expire-overdue')).status()).toBe(401);
  expect((await api.post('/api/subscriptions/admin/expire-overdue', { headers: buyer.headers })).status()).toBe(403);
});

test('NO_DROP_OFF: approved 48 h ago and never dropped off comes off sale with a penalty, once; the rest are left alone', async ({ api, seller, world }) => {
  const late = await world.listItem(seller, { title: 'Approved, never dropped off', price: 90 });
  const inside = await world.listItem(seller, { title: 'Approved and dropped off', price: 90 });
  // The dev DB has few lockers and the suite runs in parallel: never hold more than two at once.
  let early: { id: string } = late;
  try {
    // activateItem stamps the approval time.
    for (const i of [late, inside]) expect((await db().item.findUniqueOrThrow({ where: { id: i.id } })).activatedAt).not.toBeNull();
    await db().item.update({ where: { id: late.id }, data: { activatedAt: new Date(Date.now() - 49 * HOUR) } });
    await db().item.update({ where: { id: inside.id }, data: { activatedAt: new Date(Date.now() - 49 * HOUR) } });
    const slotInside = (await db().item.findUniqueOrThrow({ where: { id: inside.id } })).slotId!;
    await db().cameraCapture.create({ data: { slotId: slotInside, itemId: inside.id, captureType: 'PLACEMENT', imagePath: 'qa/system-penalties.jpg' } });

    const first = await jobs(api, world);
    expect(first.noDropOff).toContain(late.id);
    expect(first.noDropOff).not.toContain(inside.id);

    const gone = await db().item.findUniqueOrThrow({ where: { id: late.id } });
    expect(gone).toMatchObject({ status: 'REMOVED', slotId: null });
    expect(gone.removedReason).toContain('48 hours');
    expect((await db().item.findUniqueOrThrow({ where: { id: inside.id } })).status).toBe('ACTIVE');

    const [p, ...rest] = await penalties({ userId: seller.id, kind: 'NO_DROP_OFF' });
    expect(rest).toHaveLength(0);
    expect(p).toMatchObject({ status: 'OPEN', itemId: late.id, issuedById: null });
    expect(Number(p.amount)).toBe(20);
    const notes = await told(seller.id);
    expect(notes).toHaveLength(1);
    expect(notes[0].body).toContain('Approved, never dropped off');

    // Safe to repeat: no second penalty.
    await jobs(api, world);
    expect(await penalties({ userId: seller.id, kind: 'NO_DROP_OFF' })).toHaveLength(1);

    await free(late.id);
    // 2026-11-15 (owner): an unpaid penalty blocks listing; settle this one first (waived by an admin) so the seller can list again.
    expect((await api.post(`/api/penalties/admin/${p.id}/waive`, { headers: await world.asAdmin(), data: { note: 'Test: settled' } })).status()).toBe(200);
    // Approved 47 hours ago (reusing the locker the charged listing left): not yet.
    early = await world.listItem(seller, { title: 'Approved 47 hours ago', price: 90 });
    await db().item.update({ where: { id: early.id }, data: { activatedAt: new Date(Date.now() - 47 * HOUR) } });
    expect((await jobs(api, world)).noDropOff).not.toContain(early.id);
    expect((await db().item.findUniqueOrThrow({ where: { id: early.id } })).status).toBe('ACTIVE');

    // Approved before the column existed (activatedAt null): never charged for it.
    await db().item.update({ where: { id: early.id }, data: { activatedAt: null } });
    await db().item.update({ where: { id: early.id }, data: { createdAt: new Date(Date.now() - 49 * HOUR) } });
    await jobs(api, world);
    expect((await db().item.findUniqueOrThrow({ where: { id: early.id } })).status).toBe('ACTIVE');
  } finally {
    for (const i of [late, early, inside]) await free(i.id);
  }
});

test('UNCOLLECTED_ITEM: ten pesos a full day up to the cap, never a day twice, told on day one and at the cap, stops when collected', async ({ api, seller, world }) => {
  const item = await world.listItem(seller, { title: 'Left in the locker', price: 70 });
  try {
    const since = (days: number) => new Date(Date.now() - days * DAY - HOUR);
    const wait = (days: number) => db().item.update({ where: { id: item.id }, data: { status: 'REMOVED', awaitingCollectionSince: since(days) } });
    const rows = () => penalties({ userId: seller.id, kind: 'UNCOLLECTED_ITEM', itemId: item.id });

    await wait(0); // a few minutes in: nothing owed yet (less than a full day)
    await db().item.update({ where: { id: item.id }, data: { awaitingCollectionSince: new Date(Date.now() - 20 * HOUR) } });
    await jobs(api, world);
    expect(await rows()).toHaveLength(0);

    await wait(3); // three full days
    await jobs(api, world);
    let list = await rows();
    expect(list).toHaveLength(3);
    expect(list.every((r) => Number(r.amount) === 10 && r.status === 'OPEN')).toBe(true);
    expect(await told(seller.id)).toHaveLength(1); // day one only
    await jobs(api, world);
    expect(await rows()).toHaveLength(3); // never a day twice

    await wait(12); // way past the cap: ten days of ten pesos, then it stops
    await jobs(api, world);
    list = await rows();
    expect(list).toHaveLength(10);
    expect(list.reduce((s, r) => s + Number(r.amount), 0)).toBe(100);
    expect(await told(seller.id)).toHaveLength(2); // day one and the cap
    await jobs(api, world);
    expect(await rows()).toHaveLength(10);

    // Collected (the flag is cleared): nothing more accrues, whatever the date.
    await db().item.update({ where: { id: item.id }, data: { awaitingCollectionSince: null } });
    await jobs(api, world);
    expect(await rows()).toHaveLength(10);
  } finally {
    await free(item.id);
  }
});

async function stocked(api: any, world: any, seller: any, stock: number) {
  const plans = (await (await api.get('/api/lockers/plans')).json()).plans as { id: string; price: string }[];
  const plan = plans.sort((x, y) => Number(x.price) - Number(y.price))[0];
  await world.fund(seller, Number(plan.price));
  const res = await api.post('/api/items', {
    headers: seller.headers,
    multipart: withPhotos({ data: JSON.stringify({ title: `No-show packs x${stock}`, category: 'Tech', condition: 'NEW', price: 40, description: 'Identical packs for the no-show test.', subscriptionPlanId: plan.id, stock }) }),
  });
  const item = (await res.json()).item;
  await api.patch(`/api/items/${item.id}/activate`, { headers: await world.asAdmin() });
  return item as { id: string };
}

test('REPEAT_NO_SHOW: three pickups missed in 30 days puts the buyer on hold, no fee, once; two do not; a lift starts over', async ({ api, buyer, seller, world }) => {
  const item = await stocked(api, world, seller, 6);
  try {
    await world.fund(buyer, 1000);
    const miss = async () => {
      const order = (await (await api.post('/api/orders', { headers: buyer.headers, data: { itemId: item.id, quantity: 1 } })).json()).order;
      await db().order.update({ where: { id: order.id }, data: { holdEndsAt: new Date(Date.now() - 60_000) } });
      const { stdout } = await run('npx', ['ts-node', '--transpile-only', 'tests/releaseHolds.once.ts'], { cwd: SERVER, shell: process.platform === 'win32' });
      expect(stdout).toBeTruthy();
      const row = await db().order.findUniqueOrThrow({ where: { id: order.id } });
      expect(row.status).toBe('CANCELLED');
    };
    await miss();
    await miss();
    expect((await jobs(api, world)).repeatNoShow).not.toContain(buyer.id);
    expect(await penalties({ userId: buyer.id, kind: 'REPEAT_NO_SHOW' })).toHaveLength(0);

    await miss();
    expect((await jobs(api, world)).repeatNoShow).toContain(buyer.id);
    const [p, ...rest] = await penalties({ userId: buyer.id, kind: 'REPEAT_NO_SHOW' });
    expect(rest).toHaveLength(0);
    expect(p).toMatchObject({ issuedById: null });
    expect(Number(p.amount)).toBe(0);
    const mine = await (await api.get('/api/penalties/mine', { headers: buyer.headers })).json();
    expect(mine.restricted).toBe(true);
    expect((await told(buyer.id)).some((n) => n.body.toLowerCase().includes('hold'))).toBe(true);
    // A held account cannot buy (the existing rule), and a second pass does not pile on.
    expect((await api.post('/api/orders', { headers: buyer.headers, data: { itemId: item.id, quantity: 1 } })).status()).toBe(403);
    await jobs(api, world);
    expect(await penalties({ userId: buyer.id, kind: 'REPEAT_NO_SHOW' })).toHaveLength(1);

    // The admin lifts the hold: the same three misses do not hold the account again.
    expect((await api.post(`/api/penalties/admin/users/${buyer.id}/lift`, { headers: await world.asAdmin() })).status()).toBe(200);
    await jobs(api, world);
    expect(await penalties({ userId: buyer.id, kind: 'REPEAT_NO_SHOW' })).toHaveLength(1);
    expect((await (await api.get('/api/penalties/mine', { headers: buyer.headers })).json()).restricted).toBe(false);
  } finally {
    await free(item.id);
  }
});
