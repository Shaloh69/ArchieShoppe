import WebSocket from 'ws';
import { API_URL, db, expect, test } from '../works/_works';

/**
 * Phase 5E E8.2 (owner 2026-11-10: "add a button to test the Cameras"): POST /api/lockers/:slotId/camera-test and
 * GET /api/lockers/camera-status, against the real API and DB. The test frame comes from the kiosk PC's camera_server
 * (these tests play it, as lockers-kiosk-capture-locker-camera.spec.ts does), is returned to the admin as a data URL, is
 * NOT stored as a capture, and every attempt leaves a LOCKER / CAMERA_TEST audit row that camera-status reads back as the
 * locker's last test. docs/decisions/admin-lockers-revamp.md. Serial: one camera server connection exists at a time.
 */

test.describe.configure({ mode: 'serial' });

const WS_BASE = API_URL.replace(/^http/, 'ws');
const CAMERA_KEY = process.env.CAMERA_WS_SECRET ?? 'camera-dev-secret';
// A real (tiny) JPEG would do the same; the API passes the bytes through untouched.
const IMAGE_B64 = '/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=';

type Answer = 'image' | 'error';

async function fakeCamera(answer: Answer) {
  const ws = new WebSocket(`${WS_BASE}/ws/camera?key=${CAMERA_KEY}`);
  const requests: { requestId: string; slotId: string; cameraIndex: number }[] = [];
  await new Promise<void>((resolve, reject) => {
    ws.once('open', () => resolve());
    ws.once('error', reject);
  });
  ws.send(JSON.stringify({ type: 'CAMERA_CONNECTED', cameras: [0, 1, 2, 3, 4, 5].map((index) => ({ index, name: `fake ${index}` })) }));
  ws.on('message', (raw) => {
    const msg = JSON.parse(raw.toString());
    if (msg.type !== 'CAPTURE_SLOT') return;
    requests.push({ requestId: msg.requestId, slotId: msg.slotId, cameraIndex: msg.cameraIndex });
    if (answer === 'image') ws.send(JSON.stringify({ type: 'CAPTURE_RESULT', requestId: msg.requestId, slotId: msg.slotId, imageData: IMAGE_B64 }));
    if (answer === 'error') ws.send(JSON.stringify({ type: 'CAPTURE_ERROR', requestId: msg.requestId, slotId: msg.slotId, error: `Camera ${msg.cameraIndex} not available or frame read failed` }));
  });
  await new Promise((r) => setTimeout(r, 200));
  return {
    requests,
    close: async () => {
      if (ws.readyState === WebSocket.CLOSED) return;
      await new Promise<void>((r) => { ws.once('close', () => r()); ws.close(); });
      await new Promise((r) => setTimeout(r, 200));
    },
  };
}

const auditRows = (slotId: string, since: Date) =>
  db().auditLog.findMany({ where: { type: 'LOCKER', action: 'CAMERA_TEST', entity: slotId, createdAt: { gte: since } }, orderBy: { createdAt: 'asc' } });

test('auth and validation: 401 / 403 for non-admins, 404 for an unknown locker, 400 for a bad camera index', async ({ api, buyer, world }) => {
  const admin = await world.asAdmin();
  expect((await api.post('/api/lockers/S-01/camera-test')).status()).toBe(401);
  expect((await api.post('/api/lockers/S-01/camera-test', { headers: buyer.headers })).status()).toBe(403);
  expect((await api.get('/api/lockers/camera-status')).status()).toBe(401);
  expect((await api.get('/api/lockers/camera-status', { headers: buyer.headers })).status()).toBe(403);
  expect((await api.post('/api/lockers/S-99/camera-test', { headers: admin })).status()).toBe(404);
  for (const cameraIndex of [-1, 10, 1.5, 'left']) {
    const res = await api.post('/api/lockers/S-01/camera-test', { headers: admin, data: { cameraIndex } });
    expect(res.status(), `cameraIndex ${cameraIndex}`).toBe(400);
  }
});

test('camera server offline: 503 reason offline, the failed attempt is audited, nothing else written', async ({ api, world }) => {
  const admin = await world.asAdmin();
  const since = new Date(Date.now() - 1000);
  const capturesBefore = await db().cameraCapture.count({ where: { slotId: 'S-03' } });
  const res = await api.post('/api/lockers/S-03/camera-test', { headers: admin });
  expect(res.status()).toBe(503);
  expect(await res.json()).toMatchObject({ reason: 'offline', cameraIndex: expect.any(Number) });
  const rows = await auditRows('S-03', since);
  expect(rows).toHaveLength(1);
  expect(rows[0].metadata).toMatchObject({ ok: false, reason: 'offline' });
  expect(await db().cameraCapture.count({ where: { slotId: 'S-03' } })).toBe(capturesBefore);

  const status = await (await api.get('/api/lockers/camera-status', { headers: admin })).json();
  expect(status.online).toBe(false);
  expect(status.slots.find((s: any) => s.slotId === 'S-03').lastTest).toMatchObject({ ok: false, reason: 'offline' });
});

test('with the camera: the frame comes back as a JPEG data URL from the default camera (S-0n -> n-1), no capture row, audited', async ({ api, world }) => {
  const admin = await world.asAdmin();
  const slot = await db().lockerSlot.findUniqueOrThrow({ where: { slotId: 'S-04' } });
  await db().lockerSlot.update({ where: { slotId: 'S-04' }, data: { cameraIndex: null } });
  const cam = await fakeCamera('image');
  try {
    const since = new Date(Date.now() - 1000);
    const capturesBefore = await db().cameraCapture.count({ where: { slotId: 'S-04' } });
    const res = await api.post('/api/lockers/S-04/camera-test', { headers: admin });
    expect(res.status(), await res.text()).toBe(200);
    const body = await res.json();
    expect(body).toMatchObject({ slotId: 'S-04', cameraIndex: 3, assigned: false, bytes: Buffer.from(IMAGE_B64, 'base64').length });
    expect(body.image).toBe(`data:image/jpeg;base64,${IMAGE_B64}`);
    expect(body.ms).toBeGreaterThanOrEqual(0);
    expect(cam.requests).toEqual([expect.objectContaining({ slotId: 'S-04', cameraIndex: 3 })]);
    expect(await db().cameraCapture.count({ where: { slotId: 'S-04' } })).toBe(capturesBefore);
    const rows = await auditRows('S-04', since);
    expect(rows).toHaveLength(1);
    expect(rows[0].metadata).toMatchObject({ ok: true, cameraIndex: 3 });

    // Another camera on purpose (finding which camera watches a locker), and the assigned one when set.
    const other = await (await api.post('/api/lockers/S-04/camera-test', { headers: admin, data: { cameraIndex: 5 } })).json();
    expect(other).toMatchObject({ cameraIndex: 5, assigned: false });
    await db().lockerSlot.update({ where: { slotId: 'S-04' }, data: { cameraIndex: 1 } });
    expect(await (await api.post('/api/lockers/S-04/camera-test', { headers: admin })).json()).toMatchObject({ cameraIndex: 1, assigned: true });

    const status = await (await api.get('/api/lockers/camera-status', { headers: admin })).json();
    expect(status).toMatchObject({ online: true, cameras: expect.arrayContaining([{ index: 0, name: 'fake 0' }]) });
    expect(status.slots).toHaveLength(6);
    expect(status.slots.find((s: any) => s.slotId === 'S-04')).toMatchObject({ cameraIndex: 1, assigned: true, lastTest: { ok: true, cameraIndex: 1 } });
    const s6 = await db().lockerSlot.findUniqueOrThrow({ where: { slotId: 'S-06' } });
    expect(status.slots.find((s: any) => s.slotId === 'S-06')).toMatchObject({ cameraIndex: s6.cameraIndex ?? 5, assigned: s6.cameraIndex !== null });
  } finally {
    await cam.close();
    await db().lockerSlot.update({ where: { slotId: 'S-04' }, data: { cameraIndex: slot.cameraIndex } });
  }
});

test('assigning a camera (the Lockers page Settings): admin only, validated, audited both ways, and every capture path uses it', async ({ api, buyer, world }) => {
  const admin = await world.asAdmin();
  const slot = await db().lockerSlot.findUniqueOrThrow({ where: { slotId: 'S-05' } });
  const patch = (slotId: string, data: unknown, headers?: Record<string, string>) => api.patch(`/api/lockers/camera-assignments/${slotId}`, { headers, data });
  expect((await patch('S-05', { cameraIndex: 2 })).status()).toBe(401);
  expect((await patch('S-05', { cameraIndex: 2 }, buyer.headers)).status()).toBe(403);
  for (const cameraIndex of [-1, 1.5, 'left']) expect((await patch('S-05', { cameraIndex }, admin)).status(), `cameraIndex ${cameraIndex}`).toBe(400);
  expect((await patch('S-99', { cameraIndex: 2 }, admin)).status()).toBe(404);

  const since = new Date(Date.now() - 1000);
  const cam = await fakeCamera('image');
  try {
    await db().lockerSlot.update({ where: { slotId: 'S-05' }, data: { cameraIndex: null } });
    const set = await patch('S-05', { cameraIndex: 2 }, admin);
    expect(set.status(), await set.text()).toBe(200);
    expect((await set.json()).slot).toEqual({ slotId: 'S-05', cameraIndex: 2 });
    expect(await (await api.post('/api/lockers/S-05/camera-test', { headers: admin })).json()).toMatchObject({ cameraIndex: 2, assigned: true });

    // Back to the default: null, and the test goes to camera 4 again.
    expect((await (await patch('S-05', { cameraIndex: null }, admin)).json()).slot).toEqual({ slotId: 'S-05', cameraIndex: null });
    expect(await (await api.post('/api/lockers/S-05/camera-test', { headers: admin })).json()).toMatchObject({ cameraIndex: 4, assigned: false });

    const rows = await db().auditLog.findMany({ where: { type: 'LOCKER', action: 'CAMERA_ASSIGNED', entity: 'S-05', createdAt: { gte: since } }, orderBy: { createdAt: 'asc' } });
    expect(rows.map((r: any) => r.metadata)).toEqual([{ from: null, to: 2 }, { from: 2, to: null }]);
    expect(rows.every((r: any) => r.actor !== 'SYSTEM')).toBe(true);
  } finally {
    await cam.close();
    await db().lockerSlot.update({ where: { slotId: 'S-05' }, data: { cameraIndex: slot.cameraIndex } });
  }
});

test('the camera fails or does not answer: 503 with reason camera, audited with the message', async ({ api, world }) => {
  const admin = await world.asAdmin();
  const cam = await fakeCamera('error');
  try {
    const since = new Date(Date.now() - 1000);
    const res = await api.post('/api/lockers/S-02/camera-test', { headers: admin });
    expect(res.status()).toBe(503);
    expect(await res.json()).toMatchObject({ reason: 'camera', message: expect.stringContaining('not available') });
    const rows = await auditRows('S-02', since);
    expect(rows.at(-1)!.metadata).toMatchObject({ ok: false, reason: 'camera' });
  } finally {
    await cam.close();
  }
});
