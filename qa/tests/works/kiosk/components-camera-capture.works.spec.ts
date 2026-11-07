import WebSocket from 'ws';

import { db, expect, test } from '../_works';

/**
 * components/camera-capture works check (kiosk), with Chromium's fake camera against the real local API and DB: the feed
 * starts, Take photo counts down and uploads one frame to POST /api/lockers/:slot/kiosk-capture with the listing's seller code,
 * and a CameraCapture row for that slot exists afterwards; a wrong code is refused by the API and said under the feed (no
 * row); with no browser camera (the kiosk's plain-http origin) the locker camera takes it (camera_server, faked here over
 * /ws/camera), and when that is offline too the unavailable state offers "Continue without a photo".
 * The kiosk PC's real USB cameras are checked when the kiosk pages are switched (NOTES.md).
 */

// Chromium's fake camera for the file (the no-camera test replaces navigator.mediaDevices itself).
// Serial: the API has one camera-server connection, so a test's fake camera server and the "offline" test must not overlap
// (in parallel workers they did, and the gate failed while a --workers=1 run passed).
test.describe.configure({ mode: 'serial' });

test.use({ launchOptions: { args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] }, permissions: ['camera'] });

test.describe('camera capture with a fake camera', () => {
  test("Take photo uploads one frame for the slot's listing", async ({ page, seller, world }) => {
    test.slow();
    const item = await world.listItem(seller, { title: 'Works camera item', price: 90 });
    const before = await db().cameraCapture.count({ where: { slotId: item.slotId } });
    await page.goto(`/harness/components/camera-capture?view=real&slot=${item.slotId}&code=${item.sellerCode}&type=PLACEMENT`, { waitUntil: 'load', timeout: 60_000 });
    await expect(page.locator('[data-capture]')).toHaveAttribute('data-capture', 'live', { timeout: 30_000 });
    await page.locator('[data-cam-shoot]').click();
    await expect(page.locator('[data-cam-result]')).toHaveAttribute('data-cam-result', 'captured', { timeout: 45_000 });
    await expect.poll(() => db().cameraCapture.count({ where: { slotId: item.slotId } }), { timeout: 15_000 }).toBe(before + 1);
  });

  test('a code that is not this locker is refused and nothing is saved', async ({ page, seller, world }) => {
    test.slow();
    const item = await world.listItem(seller, { title: 'Works camera wrong', price: 90 });
    const before = await db().cameraCapture.count({ where: { slotId: item.slotId } });
    await page.goto(`/harness/components/camera-capture?view=real&slot=${item.slotId}&code=ZZZZZZ&type=PLACEMENT`, { waitUntil: 'load', timeout: 60_000 });
    await expect(page.locator('[data-capture]')).toHaveAttribute('data-capture', 'live', { timeout: 30_000 });
    await page.locator('[data-cam-shoot]').click();
    await expect(page.locator('[data-capture]')).toHaveAttribute('data-capture', 'failed', { timeout: 45_000 });
    await expect(page.locator('[data-cam-error]')).toContainText(/seller code/i);
    expect(await db().cameraCapture.count({ where: { slotId: item.slotId } })).toBe(before);
  });
});

// The kiosk display's real condition (2026-11-08): plain http from the server's Tailscale address, so the browser exposes no
// navigator.mediaDevices at all. The component then takes the photo with the locker camera (camera_server over /ws/camera).
const API_URL = process.env.API_URL ?? 'http://localhost:3001';
const CAMERA_KEY = process.env.CAMERA_WS_SECRET ?? 'camera-dev-secret';
const PNG_B64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

async function fakeCameraServer() {
  const ws = new WebSocket(`${API_URL.replace(/^http/, 'ws')}/ws/camera?key=${CAMERA_KEY}`);
  await new Promise<void>((resolve, reject) => {
    ws.once('open', () => resolve());
    ws.once('error', reject);
  });
  ws.send(JSON.stringify({ type: 'CAMERA_CONNECTED', cameras: [{ index: 0, name: 'fake' }] }));
  const asked: string[] = [];
  ws.on('message', (raw) => {
    const msg = JSON.parse(raw.toString());
    if (msg.type !== 'CAPTURE_SLOT') return;
    asked.push(msg.slotId);
    ws.send(JSON.stringify({ type: 'CAPTURE_RESULT', requestId: msg.requestId, slotId: msg.slotId, imageData: PNG_B64 }));
  });
  await new Promise((r) => setTimeout(r, 200));
  return {
    asked,
    close: () =>
      new Promise<void>((resolve) => {
        ws.once('close', () => setTimeout(resolve, 200));
        ws.close();
      }),
  };
}

test.describe('camera capture without a browser camera (insecure origin)', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'mediaDevices', { value: undefined });
    });
  });

  test('the locker camera takes the photo: Take photo records a capture for the listing', async ({ page, seller, world }) => {
    test.slow();
    const item = await world.listItem(seller, { title: 'Works locker camera item', price: 90 });
    const before = await db().cameraCapture.count({ where: { slotId: item.slotId, itemId: item.id } });
    const camera = await fakeCameraServer();
    try {
      await page.goto(`/harness/components/camera-capture?view=real&slot=${item.slotId}&code=${item.sellerCode}&type=PLACEMENT`, { waitUntil: 'load', timeout: 60_000 });
      await expect(page.locator('[data-capture]')).toHaveAttribute('data-capture', 'locker', { timeout: 30_000 });
      await expect(page.locator('[data-cam-locker]')).toBeVisible();
      await page.locator('[data-cam-shoot]').click();
      await expect(page.locator('[data-cam-result]')).toHaveAttribute('data-cam-result', 'captured', { timeout: 45_000 });
      expect(camera.asked).toEqual([item.slotId]);
      await expect.poll(() => db().cameraCapture.count({ where: { slotId: item.slotId, itemId: item.id } }), { timeout: 15_000 }).toBe(before + 1);
    } finally {
      await camera.close();
    }
  });

  test('locker camera offline too: unavailable, and "Continue without a photo" finishes without one', async ({ page, seller, world }) => {
    test.slow();
    const item = await world.listItem(seller, { title: 'Works locker camera offline', price: 90 });
    const before = await db().cameraCapture.count({ where: { slotId: item.slotId } });
    await page.goto(`/harness/components/camera-capture?view=real&slot=${item.slotId}&code=${item.sellerCode}&type=PLACEMENT`, { waitUntil: 'load', timeout: 60_000 });
    await expect(page.locator('[data-capture]')).toHaveAttribute('data-capture', 'locker', { timeout: 30_000 });
    await page.locator('[data-cam-shoot]').click();
    await expect(page.locator('[data-capture]')).toHaveAttribute('data-capture', 'unavailable', { timeout: 30_000 });
    await page.locator('[data-cam-skip]').click();
    await expect(page.locator('[data-cam-result]')).toHaveAttribute('data-cam-result', 'skipped');
    expect(await db().cameraCapture.count({ where: { slotId: item.slotId } })).toBe(before);
  });
});
