import WebSocket from 'ws';
import { API_URL, db, expect, test } from '../works/_works';

/**
 * Phase 5E E8.3: admin deactivation / reactivation with a reason (docs/decisions/admin-lockers-revamp.md), against the real API
 * and DB. Owner's policy 2026-11-10: a deactivated account cannot sign in (login, refresh, existing tokens, sockets, its kiosk
 * codes); its listings are hidden (browse, item page, buying) and come back on reactivation; its open orders finish (a buyer
 * still collects from a deactivated seller); its wallet is frozen and kept. Every change, both ways, is kept with its reason.
 */

test.describe.configure({ mode: 'serial', timeout: 120_000 });

const WS_BASE = API_URL.replace(/^http/, 'ws');
const REASON = 'Repeated wrong items returned';

const deactivate = (api: any, id: string, headers: Record<string, string>, reason: unknown = REASON) =>
  api.post(`/api/users/admin/${id}/deactivate`, { headers, data: { reason } });
const reactivate = (api: any, id: string, headers: Record<string, string>, reason: unknown = 'Reviewed with the student, cleared') =>
  api.post(`/api/users/admin/${id}/reactivate`, { headers, data: { reason } });

test('auth, validation, the self guard and 404/409', async ({ api, buyer, seller, world }) => {
  const admin = await world.asAdmin();
  expect((await deactivate(api, buyer.id, {})).status()).toBe(401);
  expect((await deactivate(api, buyer.id, seller.headers)).status()).toBe(403);
  expect((await reactivate(api, buyer.id, seller.headers)).status()).toBe(403);
  // No reason at all (an empty body: the helper's default would fill one in), then bad ones.
  expect((await api.post(`/api/users/admin/${buyer.id}/deactivate`, { headers: admin, data: {} })).status()).toBe(400);
  for (const reason of ['', 'shor', 'x'.repeat(501), 42]) {
    expect((await deactivate(api, buyer.id, admin, reason)).status(), `reason ${String(reason).slice(0, 10)}`).toBe(400);
  }
  expect((await deactivate(api, 'does-not-exist', admin)).status()).toBe(404);
  expect((await reactivate(api, buyer.id, admin)).status()).toBe(409); // not deactivated
  const me = await (await api.get('/api/auth/me', { headers: admin })).json();
  const self = await deactivate(api, (me.user ?? me).id, admin);
  expect(self.status()).toBe(409);
  expect((await self.json()).message).toContain('your own');
  expect(await db().accountStatusChange.count({ where: { userId: buyer.id } })).toBe(0);
});

test('deactivated: sign-in, refresh, existing tokens and sockets refused; reactivated: all back; both reasons kept', async ({ api, buyer, world }) => {
  const admin = await world.asAdmin();
  // A refresh cookie from before the deactivation.
  const login = await api.post('/api/auth/login', { data: { email: buyer.email, password: buyer.password } });
  expect(login.status()).toBe(200);
  const cookie = (login.headers()['set-cookie'] ?? '').split(';')[0];

  const res = await deactivate(api, buyer.id, admin);
  expect(res.status(), await res.text()).toBe(200);
  const row = await db().user.findUniqueOrThrow({ where: { id: buyer.id } });
  expect(row.deactivatedAt).not.toBeNull();
  expect(row.deactivationReason).toBe(REASON);
  expect((await deactivate(api, buyer.id, admin)).status()).toBe(409); // once
  expect(await db().refreshToken.count({ where: { userId: buyer.id } })).toBe(0);

  // The existing access token, a new login, the old refresh cookie.
  const me = await api.get('/api/auth/me', { headers: buyer.headers });
  expect(me.status()).toBe(403);
  expect(await me.json()).toMatchObject({ code: 'ACCOUNT_DEACTIVATED' });
  const again = await api.post('/api/auth/login', { data: { email: buyer.email, password: buyer.password } });
  expect(again.status()).toBe(403);
  expect(await again.json()).toMatchObject({ code: 'ACCOUNT_DEACTIVATED', message: expect.stringContaining('deactivated') });
  // A wrong password still says only "Invalid credentials" (the state is not revealed to a guess).
  expect((await api.post('/api/auth/login', { data: { email: buyer.email, password: 'wrong-password-1' } })).status()).toBe(401);
  expect((await api.post('/api/auth/refresh', { headers: { cookie } })).status()).toBe(401);

  // The chat socket closes with 4003.
  const ws = new WebSocket(`${WS_BASE}/ws/chat?token=${buyer.headers.Authorization.slice(7)}`);
  const code = await new Promise<number>((resolve) => ws.on('close', (c) => resolve(c)));
  expect(code).toBe(4003);

  // The admin sees the status and the reason; the users list filters it.
  const detail = await (await api.get(`/api/users/admin/${buyer.id}`, { headers: admin })).json();
  expect(detail.user).toMatchObject({ deactivationReason: REASON, statusChanges: [expect.objectContaining({ action: 'DEACTIVATE', reason: REASON })] });
  expect(detail.user.open).toMatchObject({ openOrders: 0, listingsOnSale: 0 });
  const list = await (await api.get('/api/users/admin/all?status=deactivated&limit=100', { headers: admin })).json();
  expect(list.users.some((u: any) => u.id === buyer.id && u.deactivatedAt)).toBe(true);
  const active = await (await api.get('/api/users/admin/all?status=active&limit=100', { headers: admin })).json();
  expect(active.users.some((u: any) => u.id === buyer.id)).toBe(false);

  // Reactivate: reason required, then sign-in works again.
  expect((await reactivate(api, buyer.id, admin, 'no')).status()).toBe(400);
  const back = await reactivate(api, buyer.id, admin);
  expect(back.status(), await back.text()).toBe(200);
  expect((await db().user.findUniqueOrThrow({ where: { id: buyer.id } })).deactivatedAt).toBeNull();
  expect((await api.post('/api/auth/login', { data: { email: buyer.email, password: buyer.password } })).status()).toBe(200);
  const changes = await db().accountStatusChange.findMany({ where: { userId: buyer.id }, orderBy: { createdAt: 'asc' } });
  expect(changes.map((c: any) => [c.action, c.reason])).toEqual([
    ['DEACTIVATE', REASON],
    ['REACTIVATE', 'Reviewed with the student, cleared'],
  ]);
  const audits = await db().auditLog.findMany({ where: { entity: `user:${buyer.id}`, action: { in: ['ACCOUNT_DEACTIVATED', 'ACCOUNT_REACTIVATED'] } } });
  expect(audits).toHaveLength(2);
});

test("a deactivated seller's listings are hidden and not for sale; open orders finish; the wallet is kept; reactivation restores", async ({ api, buyer, seller, world }) => {
  const admin = await world.asAdmin();
  const sold = await world.listItem(seller, { title: 'Deactivation open order', price: 60 });
  const onSale = await world.listItem(seller, { title: 'Deactivation hidden listing', price: 80 });
  await world.fund(buyer, 400);
  const order = await world.buy(buyer, sold.id);
  const code = (await db().order.findUniqueOrThrow({ where: { id: order.id } })).personalCode;
  await db().user.update({ where: { id: seller.id }, data: { walletBalance: 125 } });

  expect((await deactivate(api, seller.id, admin)).status()).toBe(200);

  // Hidden: browse, the item page, buying.
  const browse = await (await api.get('/api/items?search=Deactivation%20hidden&limit=50')).json();
  expect(browse.items.some((i: any) => i.id === onSale.id)).toBe(false);
  expect((await api.get(`/api/items/${onSale.id}`)).status()).toBe(404);
  expect((await api.post('/api/orders', { headers: buyer.headers, data: { itemId: onSale.id } })).status()).toBe(400);
  // Not ended: still ACTIVE in the DB.
  expect((await db().item.findUniqueOrThrow({ where: { id: onSale.id } })).status).toBe('ACTIVE');
  // The seller's kiosk code opens nothing.
  const sellerCode = await api.post('/api/items/verify-seller-code', { data: { code: onSale.sellerCode, open: false } });
  expect(sellerCode.status()).toBe(403);
  // The buyer still collects from the deactivated seller (open orders finish).
  expect((await api.post('/api/orders/verify-personal-code', { data: { code, open: false } })).status()).toBe(200);
  // The wallet is kept as it was.
  expect(Number((await db().user.findUniqueOrThrow({ where: { id: seller.id } })).walletBalance)).toBe(125);
  const detail = await (await api.get(`/api/users/admin/${seller.id}`, { headers: admin })).json();
  expect(detail.user.open).toMatchObject({ openOrders: 1, listingsOnSale: 1, walletBalance: 125 });

  // Reactivated: the listing is back on sale.
  expect((await reactivate(api, seller.id, admin)).status()).toBe(200);
  expect((await api.get(`/api/items/${onSale.id}`)).status()).toBe(200);
  const again = await (await api.get('/api/items?search=Deactivation%20hidden&limit=50')).json();
  expect(again.items.some((i: any) => i.id === onSale.id)).toBe(true);
});

test("a deactivated buyer's pickup code stops working", async ({ api, buyer, seller, world }) => {
  const admin = await world.asAdmin();
  const item = await world.listItem(seller, { title: 'Deactivation buyer code', price: 50 });
  await world.fund(buyer, 200);
  const order = await world.buy(buyer, item.id);
  const code = (await db().order.findUniqueOrThrow({ where: { id: order.id } })).personalCode;
  expect((await deactivate(api, buyer.id, admin)).status()).toBe(200);
  const res = await api.post('/api/orders/verify-personal-code', { data: { code, open: false } });
  expect(res.status()).toBe(403);
  expect(await res.json()).toMatchObject({ code: 'ACCOUNT_DEACTIVATED' });
  expect((await db().order.findUniqueOrThrow({ where: { id: order.id } })).status).toBe('HELD'); // runs out as usual
});

test('two admins deactivating at once write one change', async ({ api, buyer, world }) => {
  const admin = await world.asAdmin();
  const [a, b] = await Promise.all([deactivate(api, buyer.id, admin, 'Race one: duplicate account'), deactivate(api, buyer.id, admin, 'Race two: duplicate account')]);
  expect([a.status(), b.status()].sort()).toEqual([200, 409]);
  expect(await db().accountStatusChange.count({ where: { userId: buyer.id, action: 'DEACTIVATE' } })).toBe(1);
});

// ── Complete deletion (owner 2026-11-10: erase the person, keep the books; deactivated first, wallet 0, nothing open, email typed)

const del = (api: any, id: string, headers: Record<string, string>, data: object) => api.post(`/api/users/admin/${id}/delete`, { headers, data });

test('delete: admin only, deactivated first, the email typed, a reason; an account with no history is removed outright', async ({ api, buyer, seller, world }) => {
  const admin = await world.asAdmin();
  const ok = { reason: 'Student asked for the account to be removed', confirmEmail: buyer.email };
  expect((await del(api, buyer.id, {}, ok)).status()).toBe(401);
  expect((await del(api, buyer.id, seller.headers, ok)).status()).toBe(403);
  expect((await del(api, buyer.id, admin, ok)).status()).toBe(409); // still active
  expect((await deactivate(api, buyer.id, admin)).status()).toBe(200);
  expect((await del(api, buyer.id, admin, { ...ok, confirmEmail: 'someone@else.edu' })).status()).toBe(400);
  expect((await del(api, buyer.id, admin, { ...ok, reason: 'no' })).status()).toBe(400);
  const res = await del(api, buyer.id, admin, { ...ok, confirmEmail: buyer.email.toUpperCase() });
  expect(res.status(), await res.text()).toBe(200);
  expect(await res.json()).toEqual({ mode: 'removed' });
  expect(await db().user.findUnique({ where: { id: buyer.id } })).toBeNull();
  expect(await db().accountStatusChange.count({ where: { userId: buyer.id } })).toBe(0);
  const audit = await db().auditLog.findFirst({ where: { entity: `user:${buyer.id}`, action: 'ACCOUNT_DELETED' } });
  expect(audit?.metadata).toEqual({ mode: 'removed', reason: ok.reason });
  expect(JSON.stringify(audit)).not.toContain(buyer.email);
  expect((await del(api, buyer.id, admin, ok)).status()).toBe(404); // once
});

test('delete: a wallet with money or an open order refuses; with history the person is erased and the books kept', async ({ api, buyer, seller, world }) => {
  const admin = await world.asAdmin();
  const item = await world.listItem(seller, { title: 'Deletion keeps the sale', price: 40 });
  await world.fund(buyer, 200);
  const order = await world.buy(buyer, item.id);
  expect((await deactivate(api, buyer.id, admin)).status()).toBe(200);
  const ok = { reason: 'Graduated, asked for deletion', confirmEmail: buyer.email };

  // Open order, then money in the wallet: refused, nothing changed.
  expect((await del(api, buyer.id, admin, ok)).status()).toBe(409);
  await api.post(`/api/orders/${order.id}/complete`, { headers: admin });
  const left = Number((await db().user.findUniqueOrThrow({ where: { id: buyer.id } })).walletBalance);
  expect(left).toBeGreaterThan(0);
  const money = await del(api, buyer.id, admin, ok);
  expect(money.status()).toBe(409);
  expect((await money.json()).message).toContain('cashout');
  await db().user.update({ where: { id: buyer.id }, data: { walletBalance: 0 } }); // as if the cashout was sent

  const res = await del(api, buyer.id, admin, ok);
  expect(res.status(), await res.text()).toBe(200);
  expect(await res.json()).toEqual({ mode: 'erased' });
  const u = await db().user.findUniqueOrThrow({ where: { id: buyer.id } });
  expect(u).toMatchObject({ fullName: 'Deleted user', email: `deleted-${buyer.id}@deleted.invalid`, avatarUrl: null });
  expect(u.deletedAt).not.toBeNull();
  // The books: the order and the wallet rows are still there, the seller's sale too.
  expect(await db().order.count({ where: { id: order.id, buyerId: buyer.id } })).toBe(1);
  expect(await db().walletTransaction.count({ where: { userId: buyer.id } })).toBeGreaterThan(0);
  // Sessions and sign-in are gone; the real email can register again.
  expect(await db().refreshToken.count({ where: { userId: buyer.id } })).toBe(0);
  expect((await api.post('/api/auth/login', { data: { email: buyer.email, password: buyer.password } })).status()).toBe(401);
  const again = await api.post('/api/auth/register', { data: { email: buyer.email, password: buyer.password, fullName: 'Works Buyer Again', role: 'BUYER' } });
  expect(again.status(), await again.text()).toBe(201);
  const reborn = (await again.json()).user.id;
  await db().user.delete({ where: { id: reborn } });
  // The history keeps the DELETE with its reason; the list shows it only when asked.
  const changes = await db().accountStatusChange.findMany({ where: { userId: buyer.id }, orderBy: { createdAt: 'asc' } });
  expect(changes.map((c: any) => c.action)).toEqual(['DEACTIVATE', 'DELETE']);
  const deactivated = await (await api.get('/api/users/admin/all?status=deactivated&limit=200', { headers: admin })).json();
  expect(deactivated.users.some((x: any) => x.id === buyer.id)).toBe(false);
  const deleted = await (await api.get('/api/users/admin/all?status=deleted&limit=200', { headers: admin })).json();
  expect(deleted.users.some((x: any) => x.id === buyer.id && x.deletedAt)).toBe(true);
});
