import { db, expect, test } from '../works/_works';

/**
 * Temporary deactivation (owner 2026-12-01: "deactivate or ban a user account for a specified duration, such as 24 hours, 7
 * days, 30 days, or 1 year ... automatically reactivate the account once the selected deactivation period expires"), against the
 * real API and DB. docs/decisions/auto-renew-timed-ban-returned-items.md.
 *
 *   POST /api/users/admin/:id/deactivate {reason, durationHours?}   24 | 168 | 720 | 8760; omitted = until reactivated (unchanged)
 *
 * Invariants: while it lasts the account is refused exactly as a deactivated one (login, refresh, existing tokens); once its time
 * is up it is reactivated by itself at the next request or sign-in (no admin), with a REACTIVATE row in its history; a permanent
 * deactivation never lifts by itself; any other length is refused with nothing written.
 */

test.describe.configure({ mode: 'serial' });

const login = (api: any, who: { email: string; password: string }) => api.post('/api/auth/login', { data: { email: who.email, password: who.password } });

test('validation: only the listed lengths, admin only', async ({ api, buyer, world }) => {
  const admin = await world.asAdmin();
  for (const durationHours of [5, 0, -24, 'week', 100000]) {
    const res = await api.post(`/api/users/admin/${buyer.id}/deactivate`, { headers: admin, data: { reason: 'Timed ban validation', durationHours } });
    expect(res.status(), `durationHours ${durationHours}`).toBe(400);
  }
  expect((await db().user.findUniqueOrThrow({ where: { id: buyer.id } })).deactivatedAt).toBeNull();
  expect((await api.post(`/api/users/admin/${buyer.id}/deactivate`, { headers: buyer.headers, data: { reason: 'Not an admin', durationHours: 24 } })).status()).toBe(403);
});

test('a 7-day ban: refused while it lasts; once its time is up the account works again by itself, recorded', async ({ api, buyer, world }) => {
  const admin = await world.asAdmin();
  const res = await api.post(`/api/users/admin/${buyer.id}/deactivate`, { headers: admin, data: { reason: 'Seven-day ban for the test', durationHours: 168 } });
  expect(res.status(), await res.text()).toBe(200);
  const { change } = await res.json();
  const until = new Date(change.until).getTime();
  expect(Math.abs(until - (Date.now() + 168 * 3_600_000))).toBeLessThan(60_000);
  const row = await db().user.findUniqueOrThrow({ where: { id: buyer.id } });
  expect(row.deactivatedAt).not.toBeNull();
  expect(row.deactivatedUntil?.getTime()).toBe(until);

  // While it lasts: the old token, and a new sign-in, are refused as for any deactivated account.
  const me = await api.get('/api/auth/me', { headers: buyer.headers });
  expect(me.status()).toBe(403);
  expect((await me.json()).code).toBe('ACCOUNT_DEACTIVATED');
  expect((await login(api, buyer)).status()).toBe(403);

  // The admin sees when it ends.
  const detail = await (await api.get(`/api/users/admin/${buyer.id}`, { headers: admin })).json();
  expect(new Date(detail.user.deactivatedUntil).getTime()).toBe(until);

  // Time passes (the end moved into the past): the next sign-in works, the account is active, the history says why.
  await db().user.update({ where: { id: buyer.id }, data: { deactivatedUntil: new Date(Date.now() - 1000) } });
  const back = await login(api, buyer);
  expect(back.status(), await back.text()).toBe(200);
  const after = await db().user.findUniqueOrThrow({ where: { id: buyer.id } });
  expect(after).toMatchObject({ deactivatedAt: null, deactivatedUntil: null, deactivationReason: null });
  const changes = await db().accountStatusChange.findMany({ where: { userId: buyer.id }, orderBy: { createdAt: 'asc' } });
  expect(changes.map((c: any) => c.action)).toEqual(['DEACTIVATE', 'REACTIVATE']);
  expect(changes[1].reason).toContain('reactivated automatically');
  expect(await db().auditLog.count({ where: { entity: `user:${buyer.id}`, action: 'ACCOUNT_REACTIVATED_AUTOMATICALLY' } })).toBe(1);
});

test('an existing token works again once the ban has ended (lifted on the request, not only at sign-in)', async ({ api, buyer, world }) => {
  const admin = await world.asAdmin();
  expect((await api.post(`/api/users/admin/${buyer.id}/deactivate`, { headers: admin, data: { reason: 'One-day ban for the test', durationHours: 24 } })).status()).toBe(200);
  expect((await api.get('/api/auth/me', { headers: buyer.headers })).status()).toBe(403);
  await db().user.update({ where: { id: buyer.id }, data: { deactivatedUntil: new Date(Date.now() - 1000) } });
  // The access token outlives the refusal (its refresh token was revoked at deactivation, the access token was not).
  const me = await api.get('/api/auth/me', { headers: buyer.headers });
  expect(me.status(), await me.text()).toBe(200);
  expect((await db().user.findUniqueOrThrow({ where: { id: buyer.id } })).deactivatedAt).toBeNull();
});

test('without a length it stays deactivated until an admin reactivates it (unchanged)', async ({ api, buyer, world }) => {
  const admin = await world.asAdmin();
  expect((await api.post(`/api/users/admin/${buyer.id}/deactivate`, { headers: admin, data: { reason: 'Permanent for the test' } })).status()).toBe(200);
  expect((await db().user.findUniqueOrThrow({ where: { id: buyer.id } })).deactivatedUntil).toBeNull();
  expect((await login(api, buyer)).status()).toBe(403);
  // Reactivating a timed one by hand clears its end too.
  expect((await api.post(`/api/users/admin/${buyer.id}/reactivate`, { headers: admin, data: { reason: 'Reactivated by hand' } })).status()).toBe(200);
  expect((await api.post(`/api/users/admin/${buyer.id}/deactivate`, { headers: admin, data: { reason: 'Thirty days for the test', durationHours: 720 } })).status()).toBe(200);
  expect((await api.post(`/api/users/admin/${buyer.id}/reactivate`, { headers: admin, data: { reason: 'Lifted early by hand' } })).status()).toBe(200);
  expect(await db().user.findUniqueOrThrow({ where: { id: buyer.id } })).toMatchObject({ deactivatedAt: null, deactivatedUntil: null });
  expect((await login(api, buyer)).status()).toBe(200);
});
