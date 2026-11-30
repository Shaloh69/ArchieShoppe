import { db, expect, test, type Account } from '../works/_works';

/**
 * Automatic locker renewal (owner 2026-12-01, docs/decisions/auto-renew-timed-ban-returned-items.md), against the real API and DB.
 *
 *   POST  /api/subscriptions {planId, autoRenew?}      a new rental renews itself unless autoRenew:false
 *   PATCH /api/subscriptions/:id/auto-renew {autoRenew} the seller turns it on or off (off = keep it to the end of the paid period)
 *   POST  /api/subscriptions/admin/run-renewals         what the hourly cron runs before expiry (admin only)
 *
 * Invariants: one charge of the plan price per period, never twice (run twice = charged once), the new end is the old end plus
 * one period; a wallet short of the price, an unpaid penalty, or autoRenew off: nothing charged, the seller told once, the rental
 * expires at its end as before. Serial: each test rents a locker and ends it.
 */

test.describe.configure({ mode: 'serial' });

async function cheapestPlan(api: any) {
  const body = await (await api.get('/api/lockers/plans')).json();
  const plans = (body.plans ?? body) as { id: string; price: string; durationDays: number }[];
  return plans.sort((a, b) => Number(a.price) - Number(b.price))[0];
}

const rentals = (userId: string) => db().walletTransaction.count({ where: { userId, type: 'SLOT_RENTAL' } });
const notices = (userId: string, title: string) => db().notification.count({ where: { userId, title } });

async function rent(api: any, seller: Account, planId: string, extra: object = {}) {
  const res = await api.post('/api/subscriptions', { headers: seller.headers, data: { planId, ...extra } });
  expect(res.status(), await res.text()).toBe(201);
  return (await res.json()).subscription as { id: string; endsAt: string; autoRenew: boolean; slotId: string };
}

/** Moves the rental's end to `ms` from now (the hourly cron's window is the last hour). */
const endIn = (id: string, ms: number) => db().lockerSubscription.update({ where: { id }, data: { endsAt: new Date(Date.now() + ms) } });

async function runRenewals(api: any, admin: Record<string, string>) {
  const res = await api.post('/api/subscriptions/admin/run-renewals', { headers: admin });
  expect(res.status(), await res.text()).toBe(200);
  return (await res.json()) as { renewed: string[]; failed: string[]; lowBalance: number };
}

async function finish(api: any, seller: Account, id: string) {
  await api.post(`/api/subscriptions/${id}/end`, { headers: seller.headers });
}

test('auth and validation', async ({ api, buyer, seller, world }) => {
  const p = await cheapestPlan(api);
  await world.fund(seller, Number(p.price));
  const sub = await rent(api, seller, p.id);
  expect((await api.patch(`/api/subscriptions/${sub.id}/auto-renew`, { data: { autoRenew: false } })).status()).toBe(401);
  expect((await api.patch(`/api/subscriptions/${sub.id}/auto-renew`, { headers: buyer.headers, data: { autoRenew: false } })).status()).toBe(403);
  expect((await api.patch(`/api/subscriptions/${sub.id}/auto-renew`, { headers: seller.headers, data: { autoRenew: 'no' } })).status()).toBe(400);
  expect((await api.patch('/api/subscriptions/nope/auto-renew', { headers: seller.headers, data: { autoRenew: true } })).status()).toBe(404);
  expect((await api.post('/api/subscriptions/admin/run-renewals')).status()).toBe(401);
  expect((await api.post('/api/subscriptions/admin/run-renewals', { headers: seller.headers })).status()).toBe(403);
  await finish(api, seller, sub.id);
});

test('a new rental renews itself unless asked not to; existing behaviour without the field', async ({ api, seller, world }) => {
  const p = await cheapestPlan(api);
  await world.fund(seller, 2 * Number(p.price));
  const on = await rent(api, seller, p.id);
  expect(on.autoRenew).toBe(true);
  const off = await rent(api, seller, p.id, { autoRenew: false });
  expect(off.autoRenew).toBe(false);
  const mine = (await (await api.get('/api/subscriptions/mine', { headers: seller.headers })).json()).subscriptions;
  expect(mine.find((s: any) => s.id === on.id).autoRenew).toBe(true);
  await finish(api, seller, on.id);
  await finish(api, seller, off.id);
});

test('due: charged the plan once, extended by exactly one period from its end, the seller told; run twice = charged once', async ({ api, seller, world }) => {
  const admin = await world.asAdmin();
  const p = await cheapestPlan(api);
  const price = Number(p.price);
  await world.fund(seller, 2 * price);
  const sub = await rent(api, seller, p.id);
  await endIn(sub.id, 30 * 60 * 1000);
  const end = (await db().lockerSubscription.findUniqueOrThrow({ where: { id: sub.id } })).endsAt;
  const before = await world.balance(seller);
  const charges = await rentals(seller.id);

  const first = await runRenewals(api, admin);
  expect(first.renewed).toContain(sub.id);
  const row = await db().lockerSubscription.findUniqueOrThrow({ where: { id: sub.id } });
  expect(row.status).toBe('ACTIVE');
  expect(row.endsAt.getTime() - end.getTime()).toBe(p.durationDays * 86_400_000);
  expect(await world.balance(seller)).toBeCloseTo(before - price, 2);
  expect(await rentals(seller.id)).toBe(charges + 1);
  expect(await notices(seller.id, 'Your locker renewed')).toBe(1);

  // Not due any more: a second run charges nothing.
  const second = await runRenewals(api, admin);
  expect(second.renewed).not.toContain(sub.id);
  expect(await rentals(seller.id)).toBe(charges + 1);
  expect(await world.balance(seller)).toBeCloseTo(before - price, 2);
  await finish(api, seller, sub.id);
});

test('a wallet short of the price: told a day ahead and at renewal (once each period), nothing charged, then it expires', async ({ api, seller, world }) => {
  const admin = await world.asAdmin();
  const p = await cheapestPlan(api);
  await world.fund(seller, Number(p.price)); // exactly the first period: nothing left for the next
  const sub = await rent(api, seller, p.id);
  expect(await world.balance(seller)).toBeCloseTo(0, 2);
  const charges = await rentals(seller.id);

  // A day ahead: one "top up" notice, not renewed.
  await endIn(sub.id, 20 * 60 * 60 * 1000);
  const ahead = await runRenewals(api, admin);
  expect(ahead.renewed).not.toContain(sub.id);
  expect(await notices(seller.id, 'Top up to keep your locker')).toBe(1);
  await runRenewals(api, admin);
  expect(await notices(seller.id, 'Top up to keep your locker'), 'once per period').toBe(1);

  // At renewal time, still short: not charged, not told again for the same period.
  await db().lockerSubscription.update({ where: { id: sub.id }, data: { endsAt: new Date(Date.now() + 30 * 60 * 1000), lowBalanceNoticeFor: null } });
  const due = await runRenewals(api, admin);
  expect(due.failed).toContain(sub.id);
  expect(await rentals(seller.id)).toBe(charges);
  expect(await notices(seller.id, 'Top up to keep your locker')).toBe(2);
  expect((await db().lockerSubscription.findUniqueOrThrow({ where: { id: sub.id } })).status).toBe('ACTIVE');

  // Past its end it expires as before.
  await endIn(sub.id, -60_000);
  expect((await api.post('/api/subscriptions/admin/expire-overdue', { headers: admin })).status()).toBe(200);
  expect((await db().lockerSubscription.findUniqueOrThrow({ where: { id: sub.id } })).status).toBe('EXPIRED');
});

test('cancelled (autoRenew off): no charge at the end, the locker kept until then', async ({ api, seller, world }) => {
  const admin = await world.asAdmin();
  const p = await cheapestPlan(api);
  await world.fund(seller, 3 * Number(p.price));
  const sub = await rent(api, seller, p.id);
  const off = await api.patch(`/api/subscriptions/${sub.id}/auto-renew`, { headers: seller.headers, data: { autoRenew: false } });
  expect(off.status(), await off.text()).toBe(200);
  expect((await off.json()).subscription).toMatchObject({ id: sub.id, autoRenew: false, status: 'ACTIVE' });
  expect(await db().auditLog.count({ where: { action: 'AUTO_RENEW_OFF', metadata: { path: '$.subscriptionId', equals: sub.id } } })).toBe(1);

  await endIn(sub.id, 30 * 60 * 1000);
  const charges = await rentals(seller.id);
  const run = await runRenewals(api, admin);
  expect(run.renewed).not.toContain(sub.id);
  expect(await rentals(seller.id)).toBe(charges);
  const row = await db().lockerSubscription.findUniqueOrThrow({ where: { id: sub.id } });
  expect(row.status, 'still the seller\'s until the paid period ends').toBe('ACTIVE');
  expect(row.activeSlotId).toBe(sub.slotId);

  // Turned back on: renews at the next run.
  expect((await api.patch(`/api/subscriptions/${sub.id}/auto-renew`, { headers: seller.headers, data: { autoRenew: true } })).status()).toBe(200);
  expect((await runRenewals(api, admin)).renewed).toContain(sub.id);
  expect(await rentals(seller.id)).toBe(charges + 1);
  await finish(api, seller, sub.id);
});

test('good standing: an unpaid penalty stops the renewal (told why), nothing charged', async ({ api, seller, world }) => {
  const admin = await world.asAdmin();
  const p = await cheapestPlan(api);
  await world.fund(seller, 3 * Number(p.price));
  const sub = await rent(api, seller, p.id);
  const pen = await api.post('/api/penalties/admin', { headers: admin, data: { userId: seller.id, kind: 'ADMIN_ISSUED', amount: 20, reason: 'Auto-renew good-standing test' } });
  expect(pen.status(), await pen.text()).toBe(201);
  await endIn(sub.id, 30 * 60 * 1000);
  const charges = await rentals(seller.id);

  const run = await runRenewals(api, admin);
  expect(run.failed).toContain(sub.id);
  expect(await rentals(seller.id)).toBe(charges);
  const n = await db().notification.findFirstOrThrow({ where: { userId: seller.id, title: 'Your locker did not renew' } });
  expect(n.body).toContain('unpaid penalty');

  // Turning it on is refused too while the penalty is unpaid.
  await api.patch(`/api/subscriptions/${sub.id}/auto-renew`, { headers: seller.headers, data: { autoRenew: false } });
  const on = await api.patch(`/api/subscriptions/${sub.id}/auto-renew`, { headers: seller.headers, data: { autoRenew: true } });
  expect(on.status()).toBe(403);
  expect((await on.json()).code).toBe('UNPAID_PENALTY');
  await finish(api, seller, sub.id);
});
