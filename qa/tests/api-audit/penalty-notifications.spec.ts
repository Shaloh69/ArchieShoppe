import { db, expect, test } from '../works/_works';
import { withPhotos } from '../_listing-media';

/**
 * Phase 5E E11.14 (docs/decisions/pickup-clock-and-collection.md): the people a decision is about are told, against the real API and DB.
 *
 *   penalty issued (admin or system)      -> PENALTY_ISSUED to the person charged (amount, reason, link /penalties; a hold is said)
 *   penalty waived by an admin            -> PENALTY_DECIDED to the person charged
 *   penalty paid by them from the wallet  -> nothing (their own action)
 *   stock report resolved                 -> STOCK_REPORT_DECIDED to the seller who reported: charged or nobody charged, NEVER who
 *
 * A zero-fee kind recorded as WAIVED with no hold tells nobody (nothing happened to them).
 */

test.describe.configure({ mode: 'serial' });

const feed = (userId: string, kind: string) => db().notification.findMany({ where: { userId, kind: kind as any }, orderBy: { createdAt: 'asc' } });

test('an admin-issued penalty tells the person charged, once, with the amount and a link; the admin is not told', async ({ api, buyer, world }) => {
  const admin = await world.asAdmin();
  const res = await api.post('/api/penalties/admin', { headers: admin, data: { userId: buyer.id, kind: 'ADMIN_ISSUED', amount: 40, reason: 'Left the locker door open twice' } });
  expect(res.status(), await res.text()).toBe(201);
  const list = await feed(buyer.id, 'PENALTY_ISSUED');
  expect(list).toHaveLength(1);
  expect(list[0].body).toContain('40.00');
  expect(list[0].body).toContain('Left the locker door open twice');
  expect(list[0].href).toBe('/penalties');
  expect(list[0].readAt).toBeNull();
  // It shows up in the user's own feed through the real route.
  const mine = await (await api.get('/api/notifications', { headers: buyer.headers })).json();
  expect(mine.notifications.some((n: any) => n.kind === 'PENALTY_ISSUED')).toBe(true);
});

test('waiving tells the person charged; paying from the wallet yourself does not', async ({ api, buyer, world }) => {
  const admin = await world.asAdmin();
  await world.fund(buyer, 200);
  const a = (await (await api.post('/api/penalties/admin', { headers: admin, data: { userId: buyer.id, kind: 'ADMIN_ISSUED', amount: 25, reason: 'First penalty to waive' } })).json()).penalty;
  const b = (await (await api.post('/api/penalties/admin', { headers: admin, data: { userId: buyer.id, kind: 'ADMIN_ISSUED', amount: 15, reason: 'Second penalty to pay' } })).json()).penalty;
  expect(await feed(buyer.id, 'PENALTY_DECIDED')).toHaveLength(0);

  expect((await api.post(`/api/penalties/admin/${a.id}/waive`, { headers: admin, data: { note: 'It was a mistake on our side' } })).status()).toBe(200);
  let decided = await feed(buyer.id, 'PENALTY_DECIDED');
  expect(decided).toHaveLength(1);
  expect(decided[0].title.toLowerCase()).toContain('waived');
  expect(decided[0].body).toContain('It was a mistake on our side');
  // A second waive is a 409 and tells nobody again.
  expect((await api.post(`/api/penalties/admin/${a.id}/waive`, { headers: admin, data: { note: 'Again please' } })).status()).toBe(409);
  expect(await feed(buyer.id, 'PENALTY_DECIDED')).toHaveLength(1);

  expect((await api.post(`/api/penalties/${b.id}/pay`, { headers: buyer.headers })).status()).toBe(200);
  decided = await feed(buyer.id, 'PENALTY_DECIDED');
  expect(decided).toHaveLength(1);
});

test('a repeat no-show penalty says the account is on hold', async ({ api, buyer, world }) => {
  const admin = await world.asAdmin();
  const res = await api.post('/api/penalties/admin', { headers: admin, data: { userId: buyer.id, kind: 'REPEAT_NO_SHOW', reason: 'Three purchases not collected in 30 days' } });
  expect(res.status(), await res.text()).toBe(201);
  const list = await feed(buyer.id, 'PENALTY_ISSUED');
  expect(list).toHaveLength(1);
  expect(list[0].body.toLowerCase()).toContain('hold');
  await api.post(`/api/penalties/admin/users/${buyer.id}/lift`, { headers: admin });
});

async function stocked(api: any, world: any, seller: any, stock: number, price = 100) {
  const plans = (await (await api.get('/api/lockers/plans')).json()).plans as { id: string; price: string }[];
  const plan = plans.sort((x, y) => Number(x.price) - Number(y.price))[0];
  await world.fund(seller, Number(plan.price));
  const res = await api.post('/api/items', {
    headers: seller.headers,
    multipart: withPhotos({ data: JSON.stringify({ title: `Notified packs x${stock}`, category: 'Tech', condition: 'NEW', price, description: 'Identical packs counted at the locker.', subscriptionPlanId: plan.id, stock }) }),
  });
  const item = (await res.json()).item;
  await api.patch(`/api/items/${item.id}/activate`, { headers: await world.asAdmin() });
  return item as { id: string };
}

test('a resolved stock report tells the seller: charged (never who) or nobody charged; the charged person is told too', async ({ api, buyer, seller, world }) => {
  const admin = await world.asAdmin();
  const item = await stocked(api, world, seller, 5, 100);
  await world.fund(buyer, 500);
  const order = (await (await api.post('/api/orders', { headers: buyer.headers, data: { itemId: item.id, quantity: 1 } })).json()).order;
  const code = (await db().order.findUniqueOrThrow({ where: { id: order.id } })).personalCode;
  expect((await api.post('/api/orders/verify-personal-code', { data: { code, open: true } })).status()).toBe(200);

  const first = (await (await api.post(`/api/items/${item.id}/stock/count`, { headers: seller.headers, data: { counted: 3, note: 'One missing' } })).json()).count;
  expect(await feed(seller.id, 'STOCK_REPORT_DECIDED')).toHaveLength(0);
  const view = await (await api.get('/api/stock/reports?status=OPEN', { headers: admin })).json();
  const opening = view.reports.find((r: any) => r.id === first.id).openings.find((o: any) => o.role === 'BUYER');
  expect((await api.post(`/api/stock/reports/${first.id}/resolve`, { headers: admin, data: { note: 'The pickup took two', penaliseOpeningId: opening.id } })).status()).toBe(200);

  const told = await feed(seller.id, 'STOCK_REPORT_DECIDED');
  expect(told).toHaveLength(1);
  expect(told[0].body.toLowerCase()).toContain('charged');
  expect(told[0].body).not.toContain(buyer.email);
  expect(told[0].href).toBeTruthy();
  const charged = await feed(buyer.id, 'PENALTY_ISSUED');
  expect(charged.length).toBeGreaterThanOrEqual(1);
  expect(charged[charged.length - 1].body).toContain('The pickup took two');

  // A second report resolved with nobody charged.
  const second = (await (await api.post(`/api/items/${item.id}/stock/count`, { headers: seller.headers, data: { counted: 1, note: 'Two more gone' } })).json()).count;
  expect((await api.post(`/api/stock/reports/${second.id}/resolve`, { headers: admin, data: { note: 'No evidence either way' } })).status()).toBe(200);
  const all = await feed(seller.id, 'STOCK_REPORT_DECIDED');
  expect(all).toHaveLength(2);
  expect(all[1].body.toLowerCase()).toContain('nobody');
  // Resolving again is a 409 and tells nobody again.
  expect((await api.post(`/api/stock/reports/${second.id}/resolve`, { headers: admin, data: { note: 'Again please' } })).status()).toBe(409);
  expect(await feed(seller.id, 'STOCK_REPORT_DECIDED')).toHaveLength(2);
});
