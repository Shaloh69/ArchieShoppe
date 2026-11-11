import { execFile } from 'node:child_process';
import path from 'node:path';
import { promisify } from 'node:util';
import { db, expect, test } from '../works/_works';
import { fakeBoard } from '../_fake-board';

/**
 * Phase 5E E11.22 (docs/decisions/pickup-clock-and-collection.md), against the real API and DB: a rental that ends with the item
 * still inside. Before, the hourly job set the listing REMOVED and the locker EMPTY with the item inside, so the next seller could
 * be given an occupied locker and the first seller's code no longer opened it.
 *
 * Invariants: a dropped-off listing (a delivered SELLER opening, or a PLACEMENT photo) keeps its locker when its rental ends (off
 * sale, `awaitingCollectionSince` set, the seller told), and no job frees it (expireOverdue, releaseStrandedSlots, the legacy sweep,
 * the seller's own removal); the seller's code opens it to collect and, once the door really opened, frees the locker, once; a
 * renewal puts it back on sale in the same locker; an admin may clear it to the counter only after COLLECT_DAYS (7), with a reason,
 * as a recorded opening; a listing never dropped off leaves its locker as before; reminders 3 days and 1 day before a rental ends,
 * once each. Serial: lockers are few, and one fake board and one pass of the jobs at a time.
 */

test.describe.configure({ mode: 'serial', timeout: 120_000 });

const DAY = 86_400_000;
const run = promisify(execFile);
const SERVER = path.resolve(__dirname, '../../../server');

async function jobsOnce(): Promise<{ reminded: number; awaiting: number }> {
  const { stdout } = await run('npx', ['ts-node', '--transpile-only', 'tests/rentalExpiry.once.ts'], { cwd: SERVER, shell: process.platform === 'win32' });
  return { reminded: Number(/reminded=(\d+)/.exec(stdout)?.[1]), awaiting: Number(/awaiting=(\d+)/.exec(stdout)?.[1]) };
}

/** The seller's code at the kiosk with a board connected (a real, delivered opening). */
async function sellerCodeOpens(api: any, code: string, slotId: string) {
  const board = await fakeBoard(slotId);
  try {
    const res = await api.post('/api/items/verify-seller-code', { data: { code, open: true } });
    expect(res.status(), await res.text()).toBe(200);
    expect(board.unlocks).toContain(slotId);
    return res.json();
  } finally {
    await board.close();
  }
}

/** A listing dropped off through the seller's code, its rental then past its end. */
async function droppedOffAndEnded(api: any, world: any, seller: any, title: string) {
  const item = await world.listItem(seller, { title, price: 80 });
  const row = await db().item.findUniqueOrThrow({ where: { id: item.id } });
  const drop = await sellerCodeOpens(api, row.sellerCode, row.slotId);
  expect(drop.collect).toBe(false); // a drop-off, not a collection
  await db().lockerSubscription.update({ where: { id: row.lockerSubscriptionId }, data: { endsAt: new Date(Date.now() - 60_000) } });
  return { id: item.id as string, slotId: row.slotId as string, code: row.sellerCode as string, subscriptionId: row.lockerSubscriptionId as string };
}

const expire = async (api: any, world: any) => {
  const res = await api.post('/api/subscriptions/admin/expire-overdue', { headers: await world.asAdmin() });
  expect(res.status(), await res.text()).toBe(200);
  return res.json();
};

test('auth and validation on the new admin routes', async ({ api, buyer, world }) => {
  expect((await api.get('/api/subscriptions/admin/awaiting-collection')).status()).toBe(401);
  expect((await api.get('/api/subscriptions/admin/awaiting-collection', { headers: buyer.headers })).status()).toBe(403);
  expect((await api.post('/api/subscriptions/admin/collection/x/clear', { data: { reason: 'Not collected in 7 days' } })).status()).toBe(401);
  expect((await api.post('/api/subscriptions/admin/collection/x/clear', { headers: buyer.headers, data: { reason: 'Not collected in 7 days' } })).status()).toBe(403);
  const admin = await world.asAdmin();
  expect((await api.post('/api/subscriptions/admin/collection/x/clear', { headers: admin, data: {} })).status()).toBe(400);
  expect((await api.post('/api/subscriptions/admin/collection/x/clear', { headers: admin, data: { reason: 'abc' } })).status()).toBe(400);
  expect((await api.post('/api/subscriptions/admin/collection/x/clear', { headers: admin, data: { reason: 'Not collected in 7 days' } })).status()).toBe(404);
});

test('a rental ending with the item inside keeps the locker; no job frees it; the seller code collects it once and frees the locker', async ({ api, seller, world }) => {
  const s = await droppedOffAndEnded(api, world, seller, 'Collect: ended with the item inside');
  const since = new Date(Date.now() - 1000);

  const body = await expire(api, world);
  expect(body.subscriptionIds).toContain(s.subscriptionId);
  expect(body.awaitingItemIds).toContain(s.id);
  const after = await db().item.findUniqueOrThrow({ where: { id: s.id } });
  expect(after.status).toBe('REMOVED');
  expect(after.slotId).toBe(s.slotId);
  expect(after.awaitingCollectionSince).not.toBeNull();
  expect((await db().lockerSlot.findUniqueOrThrow({ where: { slotId: s.slotId }, include: { currentItem: true } })).currentItem?.id).toBe(s.id);
  expect(await db().notification.count({ where: { userId: seller.id, kind: 'RENTAL_ENDING', createdAt: { gte: since } } })).toBe(1);

  // Every job again: still kept (stranded release, the legacy sweep, a second expiry).
  const again = await expire(api, world);
  expect(again.releasedItemIds).not.toContain(s.id);
  expect(again.awaitingItemIds).not.toContain(s.id);
  await jobsOnce();
  expect((await db().item.findUniqueOrThrow({ where: { id: s.id } })).slotId).toBe(s.slotId);
  expect(await db().notification.count({ where: { userId: seller.id, kind: 'RENTAL_ENDING', createdAt: { gte: since } } })).toBe(1);

  // Listed for the admin, not clearable yet; clearing early is refused.
  const admin = await world.asAdmin();
  const list = await (await api.get('/api/subscriptions/admin/awaiting-collection', { headers: admin })).json();
  expect(list.collectDays).toBe(7);
  const listed = list.items.find((i: any) => i.id === s.id);
  expect(listed).toMatchObject({ slotId: s.slotId, clearable: false });
  expect((await api.post(`/api/subscriptions/admin/collection/${s.id}/clear`, { headers: admin, data: { reason: 'Trying too early' } })).status()).toBe(409);

  // The seller's code: checked without opening, it says collect and frees nothing.
  const check = await (await api.post('/api/items/verify-seller-code', { data: { code: s.code, open: false } })).json();
  expect(check).toMatchObject({ collect: true, collected: false, unlocked: false });
  expect((await db().item.findUniqueOrThrow({ where: { id: s.id } })).slotId).toBe(s.slotId);
  // Without a board the door did not open: nothing freed.
  const noBoard = await (await api.post('/api/items/verify-seller-code', { data: { code: s.code, open: true } })).json();
  expect(noBoard).toMatchObject({ collect: true, collected: false, unlocked: false });
  expect((await db().item.findUniqueOrThrow({ where: { id: s.id } })).slotId).toBe(s.slotId);

  const collected = await sellerCodeOpens(api, s.code, s.slotId);
  expect(collected).toMatchObject({ collect: true, collected: true, unlocked: true });
  const done = await db().item.findUniqueOrThrow({ where: { id: s.id } });
  expect(done).toMatchObject({ slotId: null, awaitingCollectionSince: null, status: 'REMOVED' });
  expect((await db().lockerSlot.findUniqueOrThrow({ where: { slotId: s.slotId } })).status).toBe('EMPTY');
  expect(await db().auditLog.count({ where: { entity: s.slotId, action: 'COLLECTED_BY_SELLER' } })).toBeGreaterThan(0);
  expect(await db().lockerOpening.count({ where: { itemId: s.id, role: 'SELLER', delivered: true } })).toBe(2);

  // Collected once: the code opens nothing now.
  expect((await api.post('/api/items/verify-seller-code', { data: { code: s.code, open: false } })).status()).toBe(404);
});

test('a listing never dropped off leaves its locker at the end of its rental, as before', async ({ api, seller, world }) => {
  const item = await world.listItem(seller, { title: 'Collect: never dropped off', price: 80 });
  const row = await db().item.findUniqueOrThrow({ where: { id: item.id } });
  await db().lockerSubscription.update({ where: { id: row.lockerSubscriptionId }, data: { endsAt: new Date(Date.now() - 60_000) } });
  const body = await expire(api, world);
  expect(body.awaitingItemIds).not.toContain(item.id);
  expect(await db().item.findUniqueOrThrow({ where: { id: item.id } })).toMatchObject({ status: 'REMOVED', slotId: null, awaitingCollectionSince: null });
  expect((await db().lockerSlot.findUniqueOrThrow({ where: { slotId: row.slotId } })).status).toBe('EMPTY');
});

test('the drop-off photo counts as evidence too; renewing puts the listing back on sale in the same locker', async ({ api, seller, world }) => {
  const item = await world.listItem(seller, { title: 'Collect: renewed', price: 80 });
  const row = await db().item.findUniqueOrThrow({ where: { id: item.id } });
  await db().cameraCapture.create({ data: { slotId: row.slotId, itemId: item.id, captureType: 'PLACEMENT', imagePath: 'qa/collection-spec.jpg' } });
  await db().lockerSubscription.update({ where: { id: row.lockerSubscriptionId }, data: { endsAt: new Date(Date.now() - 60_000) } });
  expect((await expire(api, world)).awaitingItemIds).toContain(item.id);

  await world.fund(seller, 500);
  const before = await world.balance(seller);
  const res = await api.post(`/api/subscriptions/${row.lockerSubscriptionId}/renew`, { headers: seller.headers });
  expect(res.status(), await res.text()).toBe(200);
  expect(await world.balance(seller)).toBeLessThan(before); // charged once for the renewal
  expect(await db().item.findUniqueOrThrow({ where: { id: item.id } })).toMatchObject({ status: 'ACTIVE', slotId: row.slotId, awaitingCollectionSince: null });
  expect((await db().lockerSubscription.findUniqueOrThrow({ where: { id: row.lockerSubscriptionId } })).status).toBe('ACTIVE');
});

test('after 7 days an admin clears it to the counter: an opening with a reason, the locker freed, the seller told; once', async ({ api, seller, world }) => {
  const s = await droppedOffAndEnded(api, world, seller, 'Collect: cleared to the counter');
  expect((await expire(api, world)).awaitingItemIds).toContain(s.id);
  await db().item.update({ where: { id: s.id }, data: { awaitingCollectionSince: new Date(Date.now() - 7 * DAY - 60_000) } });
  const since = new Date(Date.now() - 1000);
  const admin = await world.asAdmin();
  const listed = (await (await api.get('/api/subscriptions/admin/awaiting-collection', { headers: admin })).json()).items.find((i: any) => i.id === s.id);
  expect(listed.clearable).toBe(true);

  const res = await api.post(`/api/subscriptions/admin/collection/${s.id}/clear`, { headers: admin, data: { reason: 'Not collected within 7 days' } });
  expect(res.status(), await res.text()).toBe(200);
  expect(await res.json()).toMatchObject({ itemId: s.id, slotId: s.slotId });
  expect(await db().item.findUniqueOrThrow({ where: { id: s.id } })).toMatchObject({ slotId: null, awaitingCollectionSince: null });
  expect((await db().lockerSlot.findUniqueOrThrow({ where: { slotId: s.slotId } })).status).toBe('EMPTY');
  expect(await db().lockerOpening.count({ where: { itemId: s.id, role: 'ADMIN' } })).toBe(1);
  const audit = await db().auditLog.findFirstOrThrow({ where: { entity: s.slotId, action: 'COLLECTION_CLEARED' }, orderBy: { createdAt: 'desc' } });
  expect((audit.metadata as any).reason).toBe('Not collected within 7 days');
  const told = await db().notification.findMany({ where: { userId: seller.id, kind: 'RENTAL_ENDING', createdAt: { gte: since } } });
  expect(told.map((n: any) => n.title)).toContain('Your item was taken to the counter');

  expect((await api.post(`/api/subscriptions/admin/collection/${s.id}/clear`, { headers: admin, data: { reason: 'Not collected within 7 days' } })).status()).toBe(404);
  expect(await db().lockerOpening.count({ where: { itemId: s.id, role: 'ADMIN' } })).toBe(1);
});

test("the seller removing a dropped-off listing keeps it in the locker for collection; one never dropped off still frees it", async ({ api, seller, world }) => {
  const item = await world.listItem(seller, { title: 'Collect: removed by the seller', price: 80 });
  const row = await db().item.findUniqueOrThrow({ where: { id: item.id } });
  await sellerCodeOpens(api, row.sellerCode, row.slotId);
  expect((await api.delete(`/api/items/${item.id}`, { headers: seller.headers })).status()).toBe(200);
  const kept = await db().item.findUniqueOrThrow({ where: { id: item.id } });
  expect(kept).toMatchObject({ status: 'REMOVED', slotId: row.slotId });
  expect(kept.awaitingCollectionSince).not.toBeNull();
  expect((await sellerCodeOpens(api, row.sellerCode, row.slotId)).collected).toBe(true);
  expect(await db().item.findUniqueOrThrow({ where: { id: item.id } })).toMatchObject({ slotId: null, awaitingCollectionSince: null });

  const other = await world.listItem(seller, { title: 'Collect: removed, never dropped off', price: 80 });
  expect((await api.delete(`/api/items/${other.id}`, { headers: seller.headers })).status()).toBe(200);
  expect(await db().item.findUniqueOrThrow({ where: { id: other.id } })).toMatchObject({ status: 'REMOVED', slotId: null, awaitingCollectionSince: null });
});

test('the legacy sweep (a listing without a subscription) keeps a dropped-off item too', async ({ api, seller, world }) => {
  const item = await world.listItem(seller, { title: 'Collect: legacy listing', price: 80 });
  const row = await db().item.findUniqueOrThrow({ where: { id: item.id } });
  await sellerCodeOpens(api, row.sellerCode, row.slotId);
  // The pre-subscription shape: no subscription, only the listing's own end date.
  await db().lockerSubscription.update({ where: { id: row.lockerSubscriptionId }, data: { status: 'ENDED', activeSlotId: null, endedAt: new Date() } });
  await db().item.update({ where: { id: item.id }, data: { lockerSubscriptionId: null, subscriptionEndsAt: new Date(Date.now() - 60_000) } });
  expect((await jobsOnce()).awaiting).toBeGreaterThanOrEqual(1);
  const kept = await db().item.findUniqueOrThrow({ where: { id: item.id } });
  expect(kept).toMatchObject({ status: 'REMOVED', slotId: row.slotId });
  expect(kept.awaitingCollectionSince).not.toBeNull();
  // Collected, to leave the locker free for the next test.
  expect((await sellerCodeOpens(api, row.sellerCode, row.slotId)).collected).toBe(true);
});

test('reminders 3 days and 1 day before a rental ends, once each', async ({ seller, world }) => {
  const item = await world.listItem(seller, { title: 'Collect: reminders', price: 80 });
  const row = await db().item.findUniqueOrThrow({ where: { id: item.id } });
  const subId = row.lockerSubscriptionId as string;
  const reminders = () => db().notification.count({ where: { userId: seller.id, kind: 'RENTAL_ENDING', title: { startsWith: 'Your locker rental ends' } } });
  const start = await reminders();

  await db().lockerSubscription.update({ where: { id: subId }, data: { endsAt: new Date(Date.now() + 2.5 * DAY) } });
  await jobsOnce();
  expect(await reminders()).toBe(start + 1);
  await jobsOnce();
  expect(await reminders()).toBe(start + 1);

  await db().lockerSubscription.update({ where: { id: subId }, data: { endsAt: new Date(Date.now() + 20 * 3_600_000) } });
  await jobsOnce();
  expect(await reminders()).toBe(start + 2);
  await jobsOnce();
  expect(await reminders()).toBe(start + 2);
  const actions = (await db().auditLog.findMany({ where: { entity: subId }, select: { action: true } })).map((a: { action: string }) => a.action);
  expect(actions.filter((a: string) => a.startsWith('RENTAL_REMINDER')).sort()).toEqual(['RENTAL_REMINDER_1D', 'RENTAL_REMINDER_3D']);
});
