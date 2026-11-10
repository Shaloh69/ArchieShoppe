import { db, expect, register, test } from '../works/_works';
import { withPhotos } from '../_listing-media';

/**
 * Phase 5E E2 locker subscriptions (docs/decisions/locker-subscriptions.md), against the real API and DB.
 *
 *   GET  /api/subscriptions/mine            the caller's lockers (active and past), each with its listing
 *   POST /api/subscriptions {planId}        rent a locker: the plan charged once from the wallet, no listing yet
 *   POST /api/subscriptions/:id/renew       charges the plan again, extends from max(endsAt, now)
 *   POST /api/subscriptions/:id/end         ends it early (no refund); refused while a listing is on sale or sold-and-held
 *   POST /api/items {.., lockerSubscriptionId}                 reuse: no charge, the subscription's locker and end date
 *   POST /api/items {.., lockerSubscriptionId, replaceItemId}  replace: the old listing taken off sale (refused with an open order)
 *   GET  /api/subscriptions/admin/all, POST /admin/:id/extend {days}, POST /admin/:id/end   admin only
 *
 * Invariants: one ACTIVE subscription per locker (DB unique); a charge per rental or renewal, none for reuse/replace; two
 * listings racing for one subscription: one wins, one 409, nothing charged. Serial: each test takes lockers.
 */

test.describe.configure({ mode: 'serial' });

async function plan(api: any) {
  const res = await api.get('/api/lockers/plans');
  const body = await res.json();
  const plans = (body.plans ?? body) as { id: string; price: string; durationDays: number }[];
  return plans.sort((a, b) => Number(a.price) - Number(b.price))[0];
}

/** The listing form as the shop posts it: multipart with the fields in `data`. */
const listingForm = (title: string, extra: Record<string, string> = {}) =>
  withPhotos({
    data: JSON.stringify({
      title,
      category: 'Books',
      condition: 'GOOD',
      price: 120,
      description: 'A works fixture listing for the subscriptions test.',
      ...extra,
    }),
  });

const debits = (userId: string) => db().walletTransaction.count({ where: { userId, type: 'SLOT_RENTAL' } });

test('auth and validation', async ({ api, buyer }) => {
  expect((await api.get('/api/subscriptions/mine')).status()).toBe(401);
  expect((await api.post('/api/subscriptions', { data: {} })).status()).toBe(401);
  expect((await api.post('/api/subscriptions', { headers: buyer.headers, data: {} })).status()).toBe(400);
  expect((await api.post('/api/subscriptions', { headers: buyer.headers, data: { planId: 'nope' } })).status()).toBe(404);
  expect((await api.get('/api/subscriptions/admin/all', { headers: buyer.headers })).status()).toBe(403);
  expect((await api.post('/api/subscriptions/does-not-exist/renew', { headers: buyer.headers })).status()).toBe(404);
});

test('rent a locker: charged once, listed in mine, the locker held by one ACTIVE subscription', async ({ api, created, seller, world }) => {
  const p = await plan(api);
  await world.fund(seller, 1000);
  const before = await world.balance(seller);

  const res = await api.post('/api/subscriptions', { headers: seller.headers, data: { planId: p.id } });
  expect(res.status(), await res.text()).toBe(201);
  const { subscription } = await res.json();
  expect(subscription).toMatchObject({ status: 'ACTIVE', planId: p.id });
  expect(subscription.slotId).toBeTruthy();
  expect(await world.balance(seller)).toBeCloseTo(before - Number(p.price), 2);
  expect(await debits(seller.id)).toBe(1);

  const days = (new Date(subscription.endsAt).getTime() - new Date(subscription.startsAt).getTime()) / 86_400_000;
  expect(Math.round(days)).toBe(p.durationDays);

  const mine = await (await api.get('/api/subscriptions/mine', { headers: seller.headers })).json();
  expect(mine.subscriptions.map((s: any) => s.id)).toContain(subscription.id);
  expect(await db().lockerSubscription.count({ where: { slotId: subscription.slotId, status: 'ACTIVE' } })).toBe(1);

  // Not enough money: refused, nothing charged, no subscription.
  const poor = await api.post('/api/subscriptions', { headers: (await register(api, 'SELLER', created)).headers, data: { planId: p.id } });
  expect(poor.status()).toBe(400);
});

test('reuse my locker for a listing: no charge; a second listing for the same occupied locker needs replace', async ({ api, created, seller, world }) => {
  const p = await plan(api);
  await world.fund(seller, 1000);
  const sub = (await (await api.post('/api/subscriptions', { headers: seller.headers, data: { planId: p.id } })).json()).subscription;
  const charged = await debits(seller.id);

  const made = await api.post('/api/items', { headers: seller.headers, multipart: listingForm('Reuse listing', { lockerSubscriptionId: sub.id }) });
  expect(made.status(), await made.text()).toBe(201);
  const item = (await made.json()).item;
  expect(item.slotId ?? item.slot?.slotId).toBe(sub.slotId);
  expect(await debits(seller.id)).toBe(charged); // reuse charges nothing
  const row = await db().item.findUniqueOrThrow({ where: { id: item.id } });
  expect(row.lockerSubscriptionId).toBe(sub.id);
  expect(row.subscriptionEndsAt?.toISOString()).toBe(new Date(sub.endsAt).toISOString());

  // The locker holds a listing now: another plain reuse is refused (one kind of item per locker).
  const again = await api.post('/api/items', { headers: seller.headers, multipart: listingForm('Second in same locker', { lockerSubscriptionId: sub.id }) });
  expect(again.status()).toBe(409);
  expect(await debits(seller.id)).toBe(charged);

  // Someone else's subscription cannot be used.
  const other = await register(api, 'SELLER', created);
  const stolen = await api.post('/api/items', { headers: other.headers, multipart: listingForm('Not mine', { lockerSubscriptionId: sub.id }) });
  expect(stolen.status()).toBe(403);
});

test('replace: the old listing comes off sale, the new one takes the locker, free; refused while the old one has an open order', async ({ api, seller, buyer, world }) => {
  const p = await plan(api);
  await world.fund(seller, 1000);
  const sub = (await (await api.post('/api/subscriptions', { headers: seller.headers, data: { planId: p.id } })).json()).subscription;
  const first = (await (await api.post('/api/items', { headers: seller.headers, multipart: listingForm('Old listing', { lockerSubscriptionId: sub.id }) })).json()).item;
  await api.patch(`/api/items/${first.id}/activate`, { headers: await world.asAdmin() });

  // An open order on the old listing: replace refused, nothing changes.
  await world.fund(buyer, 500);
  const order = await world.buy(buyer, first.id);
  const blocked = await api.post('/api/items', {
    headers: seller.headers,
    multipart: listingForm('Blocked replacement', { lockerSubscriptionId: sub.id, replaceItemId: first.id }),
  });
  expect(blocked.status()).toBe(409);
  expect((await db().item.findUniqueOrThrow({ where: { id: first.id } })).slotId).toBe(sub.slotId);

  // The sale settles (admin completes it); the sold item still sits in the locker record: replace it now.
  expect((await api.post(`/api/orders/${order.id}/complete`, { headers: await world.asAdmin() })).status()).toBe(200);
  const charged = await debits(seller.id);
  const res = await api.post('/api/items', {
    headers: seller.headers,
    multipart: listingForm('New listing', { lockerSubscriptionId: sub.id, replaceItemId: first.id }),
  });
  expect(res.status(), await res.text()).toBe(201);
  const replacement = (await res.json()).item;
  expect(await debits(seller.id)).toBe(charged);
  const old = await db().item.findUniqueOrThrow({ where: { id: first.id } });
  expect(old.slotId).toBeNull();
  expect(old.status).toBe('SOLD'); // a sold listing keeps its status; it only leaves the locker
  expect((await db().item.findUniqueOrThrow({ where: { id: replacement.id } })).slotId).toBe(sub.slotId);
  expect(await db().order.count({ where: { itemId: first.id } })).toBe(1); // history kept
});

test('race: two listings for one empty subscription at once, one wins, nothing charged', async ({ api, seller, world }) => {
  const p = await plan(api);
  await world.fund(seller, 1000);
  const sub = (await (await api.post('/api/subscriptions', { headers: seller.headers, data: { planId: p.id } })).json()).subscription;
  const charged = await debits(seller.id);
  const [a, b] = await Promise.all([
    api.post('/api/items', { headers: seller.headers, multipart: listingForm('Race A', { lockerSubscriptionId: sub.id }) }),
    api.post('/api/items', { headers: seller.headers, multipart: listingForm('Race B', { lockerSubscriptionId: sub.id }) }),
  ]);
  expect([a.status(), b.status()].sort()).toEqual([201, 409]);
  expect(await db().item.count({ where: { lockerSubscriptionId: sub.id } })).toBe(1);
  expect(await debits(seller.id)).toBe(charged);
});

test('renew charges once and extends; end refuses a listed locker, then ends and frees it', async ({ api, created, seller, world }) => {
  const p = await plan(api);
  await world.fund(seller, 2000);
  const sub = (await (await api.post('/api/subscriptions', { headers: seller.headers, data: { planId: p.id } })).json()).subscription;
  const charged = await debits(seller.id);
  const before = await world.balance(seller);

  const renewed = await api.post(`/api/subscriptions/${sub.id}/renew`, { headers: seller.headers });
  expect(renewed.status(), await renewed.text()).toBe(200);
  const r = (await renewed.json()).subscription;
  expect(new Date(r.endsAt).getTime() - new Date(sub.endsAt).getTime()).toBe(p.durationDays * 86_400_000);
  expect(await debits(seller.id)).toBe(charged + 1);
  expect(await world.balance(seller)).toBeCloseTo(before - Number(p.price), 2);

  const item = (await (await api.post('/api/items', { headers: seller.headers, multipart: listingForm('Listed locker', { lockerSubscriptionId: sub.id }) })).json()).item;
  // The listing follows the renewed end date.
  expect((await db().item.findUniqueOrThrow({ where: { id: item.id } })).subscriptionEndsAt?.toISOString()).toBe(new Date(r.endsAt).toISOString());
  expect((await api.post(`/api/subscriptions/${sub.id}/end`, { headers: seller.headers })).status()).toBe(409);

  // Someone else cannot end or renew it.
  const other = await register(api, 'SELLER', created);
  expect((await api.post(`/api/subscriptions/${sub.id}/end`, { headers: other.headers })).status()).toBe(403);

  await api.delete(`/api/items/${item.id}`, { headers: seller.headers });
  const ended = await api.post(`/api/subscriptions/${sub.id}/end`, { headers: seller.headers });
  expect(ended.status(), await ended.text()).toBe(200);
  expect((await ended.json()).subscription.status).toBe('ENDED');
  const row = await db().lockerSubscription.findUniqueOrThrow({ where: { id: sub.id } });
  expect(row.activeSlotId).toBeNull();
  expect(await debits(seller.id)).toBe(charged + 1); // ending refunds and charges nothing
});

test('a listing made the old way still works and gets its own subscription (backward compatible)', async ({ seller, world }) => {
  const item = await world.listItem(seller, { title: 'Old-style listing', price: 90 });
  const row = await db().item.findUniqueOrThrow({ where: { id: item.id } });
  expect(row.lockerSubscriptionId).toBeTruthy();
  const sub = await db().lockerSubscription.findUniqueOrThrow({ where: { id: row.lockerSubscriptionId } });
  expect(sub).toMatchObject({ userId: seller.id, slotId: row.slotId, status: 'ACTIVE', activeSlotId: row.slotId });
});

test('expiry: an expired subscription frees its locker and takes its unsold listing off sale', async ({ api, seller, world }) => {
  const item = await world.listItem(seller, { title: 'Expiring listing', price: 90 });
  const row = await db().item.findUniqueOrThrow({ where: { id: item.id } });
  await db().lockerSubscription.update({ where: { id: row.lockerSubscriptionId }, data: { endsAt: new Date(Date.now() - 60_000) } });
  const res = await api.post('/api/subscriptions/admin/expire-overdue', { headers: await world.asAdmin() });
  expect(res.status()).toBe(200);
  expect((await res.json()).subscriptionIds).toContain(row.lockerSubscriptionId);
  const sub = await db().lockerSubscription.findUniqueOrThrow({ where: { id: row.lockerSubscriptionId } });
  expect(sub.status).toBe('EXPIRED');
  expect(sub.activeSlotId).toBeNull();
  const after = await db().item.findUniqueOrThrow({ where: { id: item.id } });
  expect(after.status).toBe('REMOVED');
  expect(after.slotId).toBeNull();
});

test('admin: list by user and locker, extend for free, end', async ({ api, seller, world }) => {
  const admin = await world.asAdmin();
  const item = await world.listItem(seller, { title: 'Admin managed', price: 90 });
  const row = await db().item.findUniqueOrThrow({ where: { id: item.id } });
  const all = await (await api.get(`/api/subscriptions/admin/all?userId=${seller.id}`, { headers: admin })).json();
  const sub = all.subscriptions.find((s: any) => s.id === row.lockerSubscriptionId);
  expect(sub).toMatchObject({ slotId: row.slotId, status: 'ACTIVE' });
  expect(sub.user.id).toBe(seller.id);
  expect(sub.items.map((i: any) => i.id)).toContain(item.id);

  const charged = await debits(seller.id);
  const ext = await api.post(`/api/subscriptions/admin/${sub.id}/extend`, { headers: admin, data: { days: 3 } });
  expect(ext.status(), await ext.text()).toBe(200);
  expect(new Date((await ext.json()).subscription.endsAt).getTime() - new Date(sub.endsAt).getTime()).toBe(3 * 86_400_000);
  expect(await debits(seller.id)).toBe(charged);
  expect((await api.post(`/api/subscriptions/admin/${sub.id}/extend`, { headers: admin, data: { days: 0 } })).status()).toBe(400);

  const byLocker = await (await api.get(`/api/subscriptions/admin/all?slotId=${row.slotId}`, { headers: admin })).json();
  expect(byLocker.subscriptions.some((s: any) => s.id === sub.id)).toBe(true);
});

test('removing an old-style listing releases the locker it was rented with (the old contract); a rented-on-its-own locker stays', async ({ api, seller, world }) => {
  const item = await world.listItem(seller, { title: 'Old-style removed', price: 90 });
  const row = await db().item.findUniqueOrThrow({ where: { id: item.id } });
  expect((await api.delete(`/api/items/${item.id}`, { headers: seller.headers })).status()).toBe(200);
  const sub = await db().lockerSubscription.findUniqueOrThrow({ where: { id: row.lockerSubscriptionId } });
  expect(sub.status).toBe('ENDED');
  expect(sub.activeSlotId).toBeNull();

  // A locker rented on its own and then used for a listing is kept when that listing is removed.
  const p = await plan(api);
  await world.fund(seller, 1000);
  const own = (await (await api.post('/api/subscriptions', { headers: seller.headers, data: { planId: p.id } })).json()).subscription;
  const listed = (await (await api.post('/api/items', { headers: seller.headers, multipart: listingForm('In my own locker', { lockerSubscriptionId: own.id }) })).json()).item;
  expect((await api.delete(`/api/items/${listed.id}`, { headers: seller.headers })).status()).toBe(200);
  expect((await db().lockerSubscription.findUniqueOrThrow({ where: { id: own.id } })).status).toBe('ACTIVE');
});
