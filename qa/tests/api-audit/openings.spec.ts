import WebSocket from 'ws';
import { API_URL, db, expect, test } from '../works/_works';

/**
 * Phase 5E E4.1 locker openings and recordings (docs/decisions/locker-openings-and-recordings.md), against the real API and DB.
 * Every kiosk unlock writes a locker_openings row; with a camera server connected the API asks it to RECORD_SLOT (10 minutes
 * max), the camera server reports RECORDING_STARTED and uploads the clip over HTTP with the camera key; an admin reviews the
 * opening once, and "left open" issues the LOCKER_LEFT_OPEN penalty to whoever opened it; clips older than the retention are
 * deleted. These tests play the camera server (only one connection exists at a time): serial.
 */

test.describe.configure({ mode: 'serial' });

const WS_BASE = API_URL.replace(/^http/, 'ws');
const CAMERA_KEY = process.env.CAMERA_WS_SECRET ?? 'camera-dev-secret';
const CLIP = Buffer.from('RIFF0000AVI LIST fake mjpeg clip for the openings test');

async function fakeCamera() {
  const ws = new WebSocket(`${WS_BASE}/ws/camera?key=${CAMERA_KEY}`);
  const records: { openingId: string; slotId: string; cameraIndex: number; maxSeconds: number }[] = [];
  await new Promise<void>((resolve, reject) => {
    ws.once('open', () => resolve());
    ws.once('error', reject);
  });
  ws.send(JSON.stringify({ type: 'CAMERA_CONNECTED', cameras: [0, 1, 2, 3, 4, 5].map((index) => ({ index, name: `fake ${index}` })) }));
  ws.on('message', (raw) => {
    const msg = JSON.parse(raw.toString());
    if (msg.type === 'RECORD_SLOT') records.push(msg);
  });
  await new Promise((r) => setTimeout(r, 200));
  return { ws, records, close: () => new Promise<void>((r) => { ws.once('close', () => r()); ws.close(); }) };
}

const openings = (where: object) => db().lockerOpening.findMany({ where, orderBy: { unlockedAt: 'asc' } });

test('kiosk codes write an opening only when the locker is opened (SELLER, BUYER, RETURN); no camera server: UNAVAILABLE', async ({ api, buyer, seller, world }) => {
  const item = await world.listItem(seller, { title: 'Openings seller code', price: 90 });
  expect((await api.post('/api/items/verify-seller-code', { data: { code: item.sellerCode, open: false } })).status()).toBe(200);
  expect(await openings({ itemId: item.id })).toHaveLength(0);
  expect((await api.post('/api/items/verify-seller-code', { data: { code: item.sellerCode, open: true } })).status()).toBe(200);
  const [sellerOpen] = await openings({ itemId: item.id });
  expect(sellerOpen).toMatchObject({
    role: 'SELLER', slotId: item.slotId, userId: seller.id, recordingStatus: 'UNAVAILABLE', recordingError: 'The camera server is not connected',
  });

  await world.fund(buyer, 300);
  const order = await world.buy(buyer, item.id);
  const row = await db().order.findUniqueOrThrow({ where: { id: order.id } });
  expect((await api.post('/api/orders/verify-personal-code', { data: { code: row.personalCode, open: true } })).status()).toBe(200);
  await world.requestRefund(buyer, order.id);
  expect((await api.post('/api/orders/verify-personal-code', { data: { code: row.personalCode, open: true } })).status()).toBe(200);
  const byOrder = await openings({ orderId: order.id });
  expect(byOrder.map((o: any) => o.role)).toEqual(['BUYER', 'RETURN']);
  expect(byOrder.every((o: any) => o.userId === buyer.id && o.slotId === row.slotId)).toBe(true);
});

test('with a camera server: RECORD_SLOT (600 s), RECORDING_STARTED, the clip uploaded with the camera key and served', async ({ api, seller, world }) => {
  const item = await world.listItem(seller, { title: 'Openings recorded', price: 90 });
  const slot = await db().lockerSlot.findUniqueOrThrow({ where: { slotId: item.slotId } });
  await db().lockerSlot.update({ where: { slotId: item.slotId }, data: { cameraIndex: 2 } });
  const cam = await fakeCamera();
  try {
    expect((await api.post('/api/items/verify-seller-code', { data: { code: item.sellerCode, open: true } })).status()).toBe(200);
    await expect.poll(() => cam.records.length).toBe(1);
    const [opening] = await openings({ itemId: item.id });
    expect(cam.records[0]).toMatchObject({ openingId: opening.id, slotId: item.slotId, cameraIndex: 2, maxSeconds: 600 });
    expect(opening.recordingStatus).toBe('REQUESTED');

    cam.ws.send(JSON.stringify({ type: 'RECORDING_STARTED', openingId: opening.id }));
    await expect.poll(async () => (await db().lockerOpening.findUniqueOrThrow({ where: { id: opening.id } })).recordingStatus).toBe('RECORDING');

    // The upload: refused without the key, with a wrong id, or without a file.
    const upload = (headers: Record<string, string>, id = opening.id, withFile = true) =>
      api.post(`/api/openings/${id}/recording`, {
        headers,
        multipart: withFile ? { seconds: '42', video: { name: 'clip.avi', mimeType: 'video/x-msvideo', buffer: CLIP } } : { seconds: '42' },
      });
    expect((await upload({})).status()).toBe(401);
    expect((await upload({ 'x-camera-key': 'wrong' })).status()).toBe(401);
    expect((await upload({ 'x-camera-key': CAMERA_KEY }, 'does-not-exist')).status()).toBe(404);
    expect((await upload({ 'x-camera-key': CAMERA_KEY }, opening.id, false)).status()).toBe(400);
    const ok = await upload({ 'x-camera-key': CAMERA_KEY });
    expect(ok.status(), await ok.text()).toBe(200);
    const done = await db().lockerOpening.findUniqueOrThrow({ where: { id: opening.id } });
    expect(done).toMatchObject({ recordingStatus: 'DONE', recordingSeconds: 42 });
    expect(done.recordingUrl).toMatch(/^\/media\/recordings\/rec-.+\.avi$/);
    const served = await api.get(done.recordingUrl);
    expect(served.status()).toBe(200);
    expect(Buffer.compare(await served.body(), CLIP)).toBe(0);
  } finally {
    await cam.close();
    await db().lockerSlot.update({ where: { slotId: item.slotId }, data: { cameraIndex: slot.cameraIndex } });
  }
});

test('a locker with no assigned camera records on its default camera (S-0n -> n-1), as every capture does', async ({ api, seller, world }) => {
  // The live DB has no cameraIndex on any slot (2026-11-10): before this rule no live opening was ever recorded.
  const item = await world.listItem(seller, { title: 'Openings default camera', price: 90 });
  const slot = await db().lockerSlot.findUniqueOrThrow({ where: { slotId: item.slotId } });
  await db().lockerSlot.update({ where: { slotId: item.slotId }, data: { cameraIndex: null } });
  const cam = await fakeCamera();
  try {
    expect((await api.post('/api/items/verify-seller-code', { data: { code: item.sellerCode, open: true } })).status()).toBe(200);
    await expect.poll(() => cam.records.length).toBe(1);
    const [opening] = await openings({ itemId: item.id });
    expect(cam.records[0]).toMatchObject({ openingId: opening.id, slotId: item.slotId, cameraIndex: Number(item.slotId.replace(/\D/g, '')) - 1 });
    expect(opening).toMatchObject({ recordingStatus: 'REQUESTED', recordingError: null });
  } finally {
    await cam.close();
    await db().lockerSlot.update({ where: { slotId: item.slotId }, data: { cameraIndex: slot.cameraIndex } });
  }
});

test('admin: list and review once; "left open" issues the LOCKER_LEFT_OPEN penalty to whoever opened it', async ({ api, buyer, seller, world }) => {
  const admin = await world.asAdmin();
  const item = await world.listItem(seller, { title: 'Openings reviewed', price: 90 });
  await api.post('/api/items/verify-seller-code', { data: { code: item.sellerCode, open: true } });
  const [opening] = await openings({ itemId: item.id });

  expect((await api.get('/api/openings/admin')).status()).toBe(401);
  expect((await api.get('/api/openings/admin', { headers: buyer.headers })).status()).toBe(403);
  const list = await (await api.get(`/api/openings/admin?slotId=${item.slotId}`, { headers: admin })).json();
  const listed = list.openings.find((o: any) => o.id === opening.id);
  expect(listed).toMatchObject({ role: 'SELLER', slotId: item.slotId });
  expect(listed.user.id).toBe(seller.id);
  expect(listed.item.id).toBe(item.id);

  expect((await api.post(`/api/openings/admin/${opening.id}/review`, { headers: admin, data: {} })).status()).toBe(400);
  const review = await api.post(`/api/openings/admin/${opening.id}/review`, { headers: admin, data: { closed: false, note: 'Door left ajar for the whole clip' } });
  expect(review.status(), await review.text()).toBe(200);
  const reviewed = await db().lockerOpening.findUniqueOrThrow({ where: { id: opening.id } });
  expect(reviewed.closedConfirmed).toBe(false);
  const penalty = await db().penalty.findUniqueOrThrow({ where: { id: reviewed.penaltyId } });
  expect(penalty).toMatchObject({ userId: seller.id, kind: 'LOCKER_LEFT_OPEN', status: 'OPEN', itemId: item.id });
  expect(Number(penalty.amount)).toBe(30);
  // Once only.
  expect((await api.post(`/api/openings/admin/${opening.id}/review`, { headers: admin, data: { closed: true } })).status()).toBe(409);
});

test('retention: a clip older than 30 days is deleted; the opening stays as DELETED', async ({ api, seller, world }) => {
  const admin = await world.asAdmin();
  const item = await world.listItem(seller, { title: 'Openings retention', price: 90 });
  const slot = await db().lockerSlot.findUniqueOrThrow({ where: { slotId: item.slotId } });
  await db().lockerSlot.update({ where: { slotId: item.slotId }, data: { cameraIndex: 1 } });
  const cam = await fakeCamera();
  try {
    await api.post('/api/items/verify-seller-code', { data: { code: item.sellerCode, open: true } });
    await expect.poll(() => cam.records.length).toBe(1);
  } finally {
    await cam.close();
    await db().lockerSlot.update({ where: { slotId: item.slotId }, data: { cameraIndex: slot.cameraIndex } });
  }
  const [opening] = await openings({ itemId: item.id });
  expect((await api.post(`/api/openings/${opening.id}/recording`, { headers: { 'x-camera-key': CAMERA_KEY }, multipart: { seconds: '5', video: { name: 'clip.avi', mimeType: 'video/x-msvideo', buffer: CLIP } } })).status()).toBe(200);
  const url = (await db().lockerOpening.findUniqueOrThrow({ where: { id: opening.id } })).recordingUrl;
  await db().lockerOpening.update({ where: { id: opening.id }, data: { recordingEndedAt: new Date(Date.now() - 31 * 86_400_000) } });

  const res = await api.post('/api/openings/admin/expire-recordings', { headers: admin });
  expect(res.status()).toBe(200);
  expect((await res.json()).openingIds).toContain(opening.id);
  const after = await db().lockerOpening.findUniqueOrThrow({ where: { id: opening.id } });
  expect(after).toMatchObject({ recordingStatus: 'DELETED', recordingUrl: null });
  expect((await api.get(url)).status()).toBe(404);
});
