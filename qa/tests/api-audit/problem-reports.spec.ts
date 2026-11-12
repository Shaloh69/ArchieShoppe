import { db, expect, register, test } from '../works/_works';

/**
 * Phase 5E E11.16 / E11.18 (docs/decisions/problem-reports.md): report a problem on an order (both sides), a listing or a user, one
 * admin queue, against the real API and DB: auth and validation, one open report per order per side (race-safe), media, what the
 * reporter may see, the admin's actions and their invariants (a refused action leaves the report open, money moves once, nobody is
 * told what was done to the other person), and the notifications.
 */

test.describe.configure({ mode: 'serial', timeout: 120_000 });

const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');
const photo = { name: 'proof.png', mimeType: 'image/png', buffer: PNG };

async function held(world: any, buyer: any, seller: any, title: string) {
  const item = await world.listItem(seller, { title, price: 120 });
  await world.fund(buyer, 400);
  const order = await world.buy(buyer, item.id);
  return { item, order };
}

const feed = (userId: string, kind: string) => db().notification.findMany({ where: { userId, kind: kind as any }, orderBy: { createdAt: 'asc' } });

test('create: auth, validation and who may report what', async ({ api, buyer, seller, world }) => {
  const { item, order } = await held(world, buyer, seller, 'Report validation');
  const body = { target: 'ORDER', orderId: order.id, reason: 'WRONG_OR_DAMAGED_ITEM', text: 'The strap was torn when I opened the locker' };
  expect((await api.post('/api/problem-reports', { data: body })).status()).toBe(401);
  expect((await api.post('/api/problem-reports', { headers: buyer.headers, data: { ...body, text: 'short' } })).status()).toBe(400);
  // A reason that belongs to another kind of report.
  expect((await api.post('/api/problem-reports', { headers: buyer.headers, data: { ...body, reason: 'ABUSE' } })).status()).toBe(400);
  expect((await api.post('/api/problem-reports', { headers: buyer.headers, data: { ...body, orderId: undefined } })).status()).toBe(400);
  expect((await api.post('/api/problem-reports', { headers: buyer.headers, data: { ...body, orderId: 'nope' } })).status()).toBe(404);
  // A report on your own listing or yourself, or on someone who does not exist.
  expect((await api.post('/api/problem-reports', { headers: seller.headers, data: { target: 'LISTING', itemId: item.id, reason: 'FAKE_LISTING', text: 'This is my own listing here' } })).status()).toBe(400);
  expect((await api.post('/api/problem-reports', { headers: buyer.headers, data: { target: 'USER', userId: buyer.id, reason: 'ABUSE', text: 'Reporting myself, should fail' } })).status()).toBe(400);
  expect((await api.post('/api/problem-reports', { headers: buyer.headers, data: { target: 'USER', userId: 'nobody', reason: 'ABUSE', text: 'Reporting nobody, should 404' } })).status()).toBe(404);
  expect(await db().problemReport.count({ where: { reporterId: { in: [buyer.id, seller.id] } } })).toBe(0);
});

test('someone outside the order cannot report it', async ({ api, buyer, seller, world, created }) => {
  const { order } = await held(world, buyer, seller, 'Report stranger');
  const stranger = await register(api, 'BUYER', created);
  const res = await api.post('/api/problem-reports', {
    headers: stranger.headers,
    data: { target: 'ORDER', orderId: order.id, reason: 'OTHER', text: 'I was not part of this order at all' },
  });
  expect(res.status()).toBe(403);
});

test('both sides report an order: one open per side (even at once), media, own list, and the admin detail never carries the pickup code', async ({ api, buyer, seller, world }) => {
  const admin = await world.asAdmin();
  const { order } = await held(world, buyer, seller, 'Report both sides');
  const code = (await db().order.findUniqueOrThrow({ where: { id: order.id } })).personalCode;

  const buyerBody = { target: 'ORDER', orderId: order.id, reason: 'WRONG_OR_DAMAGED_ITEM', text: 'The item in the locker was not the one in the photos' };
  const [a, b] = await Promise.all([
    api.post('/api/problem-reports', { headers: buyer.headers, data: buyerBody }),
    api.post('/api/problem-reports', { headers: buyer.headers, data: buyerBody }),
  ]);
  expect([a.status(), b.status()].sort()).toEqual([201, 409]);
  const buyerReport = (await (a.status() === 201 ? a : b).json()).report;
  expect(buyerReport).toMatchObject({ target: 'ORDER', side: 'BUYER', status: 'OPEN', orderId: order.id });

  const sellerRes = await api.post('/api/problem-reports', { headers: seller.headers, data: { target: 'ORDER', orderId: order.id, reason: 'DID_NOT_SHOW', text: 'The buyer never came for it and the locker is blocked' } });
  expect(sellerRes.status(), await sellerRes.text()).toBe(201);
  const sellerReport = (await sellerRes.json()).report;
  expect(sellerReport.side).toBe('SELLER');

  // Media: only the reporter, photos or videos only, three at most.
  const mediaUrl = `/api/problem-reports/${buyerReport.id}/media`;
  expect((await api.post(mediaUrl, { multipart: { files: photo } })).status()).toBe(401);
  expect((await api.post(mediaUrl, { headers: seller.headers, multipart: { files: photo } })).status()).toBe(403);
  expect((await api.post(mediaUrl, { headers: buyer.headers, multipart: { files: { name: 'a.txt', mimeType: 'text/plain', buffer: Buffer.from('hi') } } })).status()).toBe(400);
  for (let i = 0; i < 3; i++) expect((await api.post(mediaUrl, { headers: buyer.headers, multipart: { files: photo } })).status()).toBe(201);
  expect((await api.post(mediaUrl, { headers: buyer.headers, multipart: { files: photo } })).status()).toBe(409);

  // Each side sees only their own report.
  const mineBuyer = (await (await api.get('/api/problem-reports/mine', { headers: buyer.headers })).json()).reports;
  expect(mineBuyer.map((r: any) => r.id)).toEqual([buyerReport.id]);
  expect(mineBuyer[0].media).toHaveLength(3);
  const mineSeller = (await (await api.get(`/api/problem-reports/mine?orderId=${order.id}`, { headers: seller.headers })).json()).reports;
  expect(mineSeller.map((r: any) => r.id)).toEqual([sellerReport.id]);

  // Admin queue and detail; the pickup code is nowhere in either.
  expect((await api.get('/api/problem-reports', { headers: buyer.headers })).status()).toBe(403);
  expect((await api.get(`/api/problem-reports/${buyerReport.id}`, { headers: seller.headers })).status()).toBe(403);
  const listText = await (await api.get('/api/problem-reports?status=open', { headers: admin })).text();
  expect(listText).not.toContain(code);
  const list = JSON.parse(listText);
  expect(list.reports.map((r: any) => r.id)).toEqual(expect.arrayContaining([buyerReport.id, sellerReport.id]));
  expect(list.open).toBeGreaterThanOrEqual(2);
  const detailText = await (await api.get(`/api/problem-reports/${buyerReport.id}`, { headers: admin })).text();
  expect(detailText).not.toContain(code);
  const detail = JSON.parse(detailText);
  expect(detail.order).toMatchObject({ id: order.id, status: 'HELD', buyer: { id: buyer.id }, seller: { id: seller.id } });
  expect(detail.report.media).toHaveLength(3);
  expect(detail.otherReports).toBe(1); // the seller's report on the same order
  expect((await api.get('/api/problem-reports/nope', { headers: admin })).status()).toBe(404);
});

test('decide: validation leaves the report open; a penalty is issued once and the reporter is told without the other person outcome; one admin wins a race', async ({ api, buyer, seller, world }) => {
  const admin = await world.asAdmin();
  const { order } = await held(world, buyer, seller, 'Report decide');
  const rep = (await (await api.post('/api/problem-reports', { headers: buyer.headers, data: { target: 'ORDER', orderId: order.id, reason: 'LOCKER_LEFT_OPEN', text: 'The seller left the locker door open after the drop' } })).json()).report;
  const decide = (data: unknown, headers = admin) => api.post(`/api/problem-reports/${rep.id}/decide`, { headers, data });

  expect((await decide({ outcome: 'DISMISS', note: 'nope' }, buyer.headers)).status()).toBe(403);
  expect((await decide({ outcome: 'DISMISS', note: 'x' })).status()).toBe(400);
  expect((await decide({ outcome: 'ACTION', note: 'Needs an action' })).status()).toBe(400);
  expect((await decide({ outcome: 'DISMISS', note: 'Nothing to see', actions: [{ type: 'REFUND_BUYER' }] })).status()).toBe(400);
  // A penalty to someone this report is not about is refused, and the report is still open afterwards.
  const outsider = await decide({ outcome: 'ACTION', note: 'Charging the wrong person', actions: [{ type: 'PENALTY', userId: 'someone-else', kind: 'ADMIN_ISSUED', amount: 10, reason: 'Not a party here' }] });
  expect(outsider.status()).toBe(400);
  expect((await db().problemReport.findUniqueOrThrow({ where: { id: rep.id } })).status).toBe('OPEN');
  expect(await db().penalty.count({ where: { userId: 'someone-else' } })).toBe(0);

  const body = { outcome: 'ACTION', note: 'The recording shows the door was left open for minutes', actions: [{ type: 'PENALTY', userId: seller.id, kind: 'ADMIN_ISSUED', amount: 25, reason: 'Locker door left open after the drop-off' }] };
  const [one, two] = await Promise.all([decide(body), decide(body)]);
  expect([one.status(), two.status()].sort()).toEqual([200, 409]);
  const ok = await (one.status() === 200 ? one : two).json();
  expect(ok.report).toMatchObject({ status: 'ACTIONED', decision: body.note });
  expect(ok.results[0]).toMatchObject({ type: 'PENALTY', ok: true, amount: 25 });

  const pens = await db().penalty.findMany({ where: { userId: seller.id, orderId: order.id } });
  expect(pens).toHaveLength(1);
  expect(Number(pens[0].amount)).toBe(25);
  expect((await db().problemReport.findUniqueOrThrow({ where: { id: rep.id } })).openKey).toBeNull();

  // The charged seller hears about the penalty; the reporter hears "acted on" and the admin's note, NEVER the amount or the person.
  expect(await feed(seller.id, 'PENALTY_ISSUED')).toHaveLength(1);
  const told = await feed(buyer.id, 'PROBLEM_REPORT_DECIDED');
  expect(told).toHaveLength(1);
  expect(told[0].body).toContain(body.note);
  expect(told[0].body).not.toContain('25');
  expect(told[0].title).toBe('Your report was acted on');

  // Decided once; the reporter sees the outcome; and may report again now that the slot is free.
  expect((await decide(body)).status()).toBe(409);
  const mine = (await (await api.get('/api/problem-reports/mine', { headers: buyer.headers })).json()).reports[0];
  expect(mine).toMatchObject({ status: 'ACTIONED', decision: body.note });
  expect(JSON.stringify(mine)).not.toContain('actions');
  expect((await api.post('/api/problem-reports', { headers: buyer.headers, data: { target: 'ORDER', orderId: order.id, reason: 'OTHER', text: 'A second, different problem with this order' } })).status()).toBe(201);
  expect((await api.post(`/api/problem-reports/${rep.id}/media`, { headers: buyer.headers, multipart: { files: photo } })).status()).toBe(409);
  expect(await db().auditLog.count({ where: { action: 'PROBLEM_REPORT_DECIDED', entity: order.id } })).toBe(1);
});

test('refund the buyer from a report: money held goes back once, the seller is not paid; a settled order refuses it and the report stays open', async ({ api, buyer, seller, world }) => {
  const admin = await world.asAdmin();
  const { order } = await held(world, buyer, seller, 'Report refund');
  const paid = Number(order.amount);
  const afterBuy = await world.balance(buyer);
  const sellerBefore = await world.balance(seller);
  const rep = (await (await api.post('/api/problem-reports', { headers: buyer.headers, data: { target: 'ORDER', orderId: order.id, reason: 'TOOK_MORE_THAN_PAID', text: 'The locker had two items and the second one was taken' } })).json()).report;

  const res = await api.post(`/api/problem-reports/${rep.id}/decide`, { headers: admin, data: { outcome: 'ACTION', note: 'Refunded in full while we look into the locker', actions: [{ type: 'REFUND_BUYER' }] } });
  expect(res.status(), await res.text()).toBe(200);
  expect(await world.balance(buyer)).toBeCloseTo(afterBuy + paid, 2);
  expect(await world.balance(seller)).toBeCloseTo(sellerBefore, 2);
  expect((await db().order.findUniqueOrThrow({ where: { id: order.id } })).status).toBe('REFUNDED');
  const rows = await db().walletTransaction.findMany({ where: { userId: buyer.id, referenceId: order.id, type: 'REFUND' } });
  expect(rows.map((r: any) => Number(r.amount))).toEqual([paid]);
  expect(await db().orderEvent.count({ where: { orderId: order.id, event: 'REFUNDED_AFTER_REPORT' } })).toBe(1);

  // The order is settled now: a second report that asks for a refund is refused whole, and stays open.
  const again = (await (await api.post('/api/problem-reports', { headers: buyer.headers, data: { target: 'ORDER', orderId: order.id, reason: 'OTHER', text: 'Asking for the refund a second time' } })).json()).report;
  const refused = await api.post(`/api/problem-reports/${again.id}/decide`, { headers: admin, data: { outcome: 'ACTION', note: 'Trying a second refund', actions: [{ type: 'REFUND_BUYER' }] } });
  expect(refused.status()).toBe(409);
  expect((await db().problemReport.findUniqueOrThrow({ where: { id: again.id } })).status).toBe('OPEN');
  expect(await db().walletTransaction.count({ where: { userId: buyer.id, referenceId: order.id, type: 'REFUND' } })).toBe(1);
  // It can be dismissed instead.
  expect((await api.post(`/api/problem-reports/${again.id}/decide`, { headers: admin, data: { outcome: 'DISMISS', note: 'Already refunded above' } })).status()).toBe(200);
  expect((await feed(buyer.id, 'PROBLEM_REPORT_DECIDED')).map((n: any) => n.title)).toEqual(['Your report was acted on', 'Your report was reviewed']);
});

test('report a listing and a user: take the listing down, deactivate the person reported; the reporter cannot be deactivated from their own report', async ({ api, buyer, seller, world }) => {
  const admin = await world.asAdmin();
  const item = await world.listItem(seller, { title: 'Report listing', price: 90 });

  const lr = (await (await api.post('/api/problem-reports', { headers: buyer.headers, data: { target: 'LISTING', itemId: item.id, reason: 'FAKE_LISTING', text: 'The photos are copied from a shop website' } })).json()).report;
  expect((await api.post('/api/problem-reports', { headers: buyer.headers, data: { target: 'LISTING', itemId: item.id, reason: 'PROHIBITED_LISTING', text: 'A second report from the same person' } })).status()).toBe(409);
  const hide = await api.post(`/api/problem-reports/${lr.id}/decide`, { headers: admin, data: { outcome: 'ACTION', note: 'Photos copied from another site, taken down', actions: [{ type: 'HIDE_LISTING' }] } });
  expect(hide.status(), await hide.text()).toBe(200);
  const removed = await db().item.findUniqueOrThrow({ where: { id: item.id } });
  expect(removed.status).toBe('REMOVED');
  expect(removed.removedReason).toContain('Photos copied');
  expect(await feed(seller.id, 'LISTING_REVIEWED')).toHaveLength(1);
  // Already removed: taking it down again is refused and the new report stays open.
  const l2 = (await (await api.post('/api/problem-reports', { headers: buyer.headers, data: { target: 'LISTING', itemId: item.id, reason: 'OTHER', text: 'Reporting the same listing once more' } })).json()).report;
  expect((await api.post(`/api/problem-reports/${l2.id}/decide`, { headers: admin, data: { outcome: 'ACTION', note: 'Take it down again', actions: [{ type: 'HIDE_LISTING' }] } })).status()).toBe(409);

  const ur = (await (await api.post('/api/problem-reports', { headers: buyer.headers, data: { target: 'USER', userId: seller.id, reason: 'ABUSE', text: 'Sent me abusive messages outside the chat' } })).json()).report;
  const own = await api.post(`/api/problem-reports/${ur.id}/decide`, { headers: admin, data: { outcome: 'ACTION', note: 'Deactivating the reporter by mistake', actions: [{ type: 'DEACTIVATE_USER', userId: buyer.id }] } });
  expect(own.status()).toBe(400);
  const off = await api.post(`/api/problem-reports/${ur.id}/decide`, { headers: admin, data: { outcome: 'ACTION', note: 'Abuse confirmed in the messages', actions: [{ type: 'DEACTIVATE_USER', userId: seller.id }] } });
  expect(off.status(), await off.text()).toBe(200);
  const sellerRow = await db().user.findUniqueOrThrow({ where: { id: seller.id } });
  expect(sellerRow.deactivatedAt).not.toBeNull();
  const login = await api.post('/api/auth/login', { data: { email: sellerRow.email, password: 'Demo1234!' } });
  expect(login.status()).toBe(403);
});
