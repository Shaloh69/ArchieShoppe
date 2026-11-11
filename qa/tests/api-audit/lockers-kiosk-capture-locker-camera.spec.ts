import { releaseTestListing } from '../_fake-board';
import { test, expect, APIRequestContext } from '@playwright/test';
import WebSocket from 'ws';
import {
  API_URL,
  authHeaders,
  registerThrowawaySeller,
  registerThrowawayBuyer,
  cheapestPlan,
  fundWallet,
} from './_helpers';
import { withPhotos } from '../_listing-media';

/**
 * POST /api/lockers/:slotId/kiosk-capture/locker-camera (added 2026-11-08, additive). The kiosk's drop-off and return photo,
 * taken by the kiosk PC's camera_server instead of the kiosk browser (which cannot open a camera on the kiosk's plain-http
 * origin). Same code-based authorization as /kiosk-capture. These tests play the camera server: they open /ws/camera with the
 * dev secret and answer CAPTURE_SLOT the way camera_server/main.py does. Record: docs/decisions/kiosk-locker-camera-capture.md.
 *
 * Serial: only one camera server connection exists at a time on the API.
 */
test.describe.configure({ mode: 'serial' });

const WS_BASE = API_URL.replace(/^http/, 'ws');
const CAMERA_KEY = process.env.CAMERA_WS_SECRET ?? 'camera-dev-secret';
// 1x1 PNG; the API stores whatever bytes the camera server sends.
const IMAGE_B64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

type Answer = 'image' | 'error' | 'disconnect';

/** A fake camera_server. Records every CAPTURE_SLOT it is sent and answers it as told. */
async function fakeCameraServer(answer: Answer) {
  const ws = new WebSocket(`${WS_BASE}/ws/camera?key=${CAMERA_KEY}`);
  const requests: Array<{ requestId: string; slotId: string; cameraIndex: number }> = [];
  await new Promise<void>((resolve, reject) => {
    ws.once('open', () => resolve());
    ws.once('error', reject);
  });
  ws.send(JSON.stringify({ type: 'CAMERA_CONNECTED', cameras: [0, 1, 2, 3, 4, 5].map((index) => ({ index, name: `fake ${index}` })) }));
  ws.on('message', (raw) => {
    const msg = JSON.parse(raw.toString());
    if (msg.type !== 'CAPTURE_SLOT') return;
    requests.push({ requestId: msg.requestId, slotId: msg.slotId, cameraIndex: msg.cameraIndex });
    if (answer === 'image') {
      ws.send(JSON.stringify({ type: 'CAPTURE_RESULT', requestId: msg.requestId, slotId: msg.slotId, imageData: IMAGE_B64 }));
    } else if (answer === 'error') {
      ws.send(JSON.stringify({ type: 'CAPTURE_ERROR', requestId: msg.requestId, slotId: msg.slotId, error: 'Camera 0 not available or frame read failed' }));
    } else {
      ws.close();
    }
  });
  // Let the API register the connection before a test fires a capture at it.
  await new Promise((r) => setTimeout(r, 200));
  return {
    requests,
    close: async () => {
      if (ws.readyState === WebSocket.CLOSED) return;
      await new Promise<void>((resolve) => {
        ws.once('close', () => resolve());
        ws.close();
      });
      await new Promise((r) => setTimeout(r, 200));
    },
  };
}

const createdItemIds: string[] = [];

async function activeItem(request: APIRequestContext, title: string) {
  const sellerHeaders = await registerThrowawaySeller(request);
  const plan = await cheapestPlan(request);
  await fundWallet(request, sellerHeaders, plan.price);
  const created = await request.post(`${API_URL}/api/items`, {
    headers: sellerHeaders,
    multipart: withPhotos({
      data: JSON.stringify({
        title,
        description: 'Created by lockers-kiosk-capture-locker-camera.spec.ts.',
        price: 200,
        category: 'Clothing',
        condition: 'GOOD',
        subscriptionPlanId: plan.id,
      }),
    }),
  });
  expect(created.status(), await created.text()).toBe(201);
  const { item } = await created.json();
  createdItemIds.push(item.id);
  const admin = await authHeaders(request, 'admin');
  const activated = await request.patch(`${API_URL}/api/items/${item.id}/activate`, { headers: admin });
  expect(activated.status()).toBe(200);
  return (await activated.json()).item as { id: string; slotId: string; sellerCode: string };
}

function capture(request: APIRequestContext, slotId: string, data: Record<string, unknown>) {
  return request.post(`${API_URL}/api/lockers/${slotId}/kiosk-capture/locker-camera`, { data, failOnStatusCode: false });
}

test.describe('API audit — lockers/:slotId/kiosk-capture/locker-camera (kiosk photo from the camera server)', () => {
  test.afterEach(async ({ request }) => {
    const admin = await authHeaders(request, 'admin');
    while (createdItemIds.length) {
      const id = createdItemIds.pop()!;
      await request.delete(`${API_URL}/api/items/${id}`, { headers: admin, failOnStatusCode: false });
      await releaseTestListing(id); // E11.22: a photographed listing stays in its locker after DELETE
    }
  });

  test('validation and the code check run first: 400 without captureType or code, 404 for a wrong code or slot', async ({ request }) => {
    const item = await activeItem(request, 'locker-camera validation item');
    expect((await capture(request, item.slotId, { code: item.sellerCode })).status()).toBe(400);
    expect((await capture(request, item.slotId, { captureType: 'PLACEMENT' })).status()).toBe(400);
    expect((await capture(request, item.slotId, { captureType: 'SELFIE', code: item.sellerCode })).status()).toBe(400);
    expect((await capture(request, item.slotId, { captureType: 'PLACEMENT', code: 'ZZZZZZ' })).status()).toBe(404);
    expect((await capture(request, 'S-99', { captureType: 'PLACEMENT', code: item.sellerCode })).status()).toBe(404);
  });

  test('camera server offline: 503 reason offline, and no capture row is written', async ({ request }) => {
    const item = await activeItem(request, 'locker-camera offline item');
    const admin = await authHeaders(request, 'admin');
    const before = (await (await request.get(`${API_URL}/api/lockers/${item.slotId}/captures`, { headers: admin })).json()).captures.length;

    const res = await capture(request, item.slotId, { captureType: 'PLACEMENT', code: item.sellerCode });
    expect(res.status(), await res.text()).toBe(503);
    expect((await res.json()).reason).toBe('offline');

    const after = (await (await request.get(`${API_URL}/api/lockers/${item.slotId}/captures`, { headers: admin })).json()).captures.length;
    expect(after).toBe(before);
  });

  test('a seller code makes the camera server photograph the slot; the PLACEMENT capture is recorded on the item', async ({ request }) => {
    const item = await activeItem(request, 'locker-camera placement item');
    const camera = await fakeCameraServer('image');
    try {
      const res = await capture(request, item.slotId, { captureType: 'PLACEMENT', code: item.sellerCode.toLowerCase() });
      expect(res.status(), await res.text()).toBe(201);
      const body = await res.json();
      expect(body.capture.id).toBeTruthy();
      expect(body.capture.captureType).toBe('PLACEMENT');
      expect(body.capture.itemId).toBe(item.id);
      expect(body.classificationResult).toBeUndefined();

      // The camera server was asked for exactly this slot, with the slot's camera (admin-assigned, else S-0N -> N-1).
      expect(camera.requests).toHaveLength(1);
      expect(camera.requests[0].slotId).toBe(item.slotId);
      const slot = (await (await request.get(`${API_URL}/api/lockers/${item.slotId}`)).json()).slot;
      const expectedIndex = slot.cameraIndex ?? Number(item.slotId.replace(/\D/g, '')) - 1;
      expect(camera.requests[0].cameraIndex).toBe(expectedIndex);

      const admin = await authHeaders(request, 'admin');
      const captures = (await (await request.get(`${API_URL}/api/lockers/${item.slotId}/captures`, { headers: admin })).json()).captures;
      expect(captures.find((c: { id: string }) => c.id === body.capture.id)?.item?.id).toBe(item.id);
    } finally {
      await camera.close();
    }
  });

  test('the camera fails or the camera server drops mid-capture: 503 with the reason, nothing recorded', async ({ request }) => {
    const item = await activeItem(request, 'locker-camera failure item');

    const failing = await fakeCameraServer('error');
    try {
      const res = await capture(request, item.slotId, { captureType: 'PLACEMENT', code: item.sellerCode });
      expect(res.status()).toBe(503);
      const body = await res.json();
      expect(body.reason).toBe('camera');
      expect(body.message).toContain('not available');
    } finally {
      await failing.close();
    }

    const dropping = await fakeCameraServer('disconnect');
    try {
      const res = await capture(request, item.slotId, { captureType: 'PLACEMENT', code: item.sellerCode });
      expect(res.status()).toBe(503);
      expect((await res.json()).reason).toBe('disconnected');
    } finally {
      await dropping.close();
    }

    const admin = await authHeaders(request, 'admin');
    const captures = (await (await request.get(`${API_URL}/api/lockers/${item.slotId}/captures`, { headers: admin })).json()).captures;
    expect(captures.filter((c: { item?: { id: string } }) => c.item?.id === item.id)).toHaveLength(0);
  });

  test('a pickup code on a refund-requested order records a RETURN capture from the camera server', async ({ request }) => {
    const item = await activeItem(request, 'locker-camera return item');
    const buyerHeaders = await registerThrowawayBuyer(request);
    await fundWallet(request, buyerHeaders, 300);
    const orderRes = await request.post(`${API_URL}/api/orders`, { headers: buyerHeaders, data: { itemId: item.id } });
    expect(orderRes.status(), await orderRes.text()).toBe(201);
    const { order } = await orderRes.json();
    const refundRes = await request.post(`${API_URL}/api/refunds`, {
      headers: buyerHeaders,
      data: { orderId: order.id, reason: 'Testing the locker-camera return capture' },
    });
    expect(refundRes.status()).toBe(201);

    const camera = await fakeCameraServer('image');
    try {
      const res = await capture(request, order.slotId, { captureType: 'RETURN', code: order.personalCode });
      expect(res.status(), await res.text()).toBe(201);
      const body = await res.json();
      expect(body.capture.captureType).toBe('RETURN');
      expect(body.capture.itemId).toBe(item.id);
    } finally {
      await camera.close();
    }

    // Cleanup: approve the refund so the item is ACTIVE again and can be deleted.
    const admin = await authHeaders(request, 'admin');
    const { refund } = await refundRes.json();
    const approve = await request.post(`${API_URL}/api/refunds/${refund.id}/process`, {
      headers: admin,
      data: { approved: true, adminNotes: 'lockers-kiosk-capture-locker-camera.spec.ts cleanup' },
    });
    expect(approve.status()).toBe(200);
  });
});
