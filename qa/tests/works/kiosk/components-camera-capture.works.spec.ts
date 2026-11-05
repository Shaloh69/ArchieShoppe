import { db, expect, test } from '../_works';

/**
 * components/camera-capture works check (kiosk), with Chromium's fake camera against the real local API and DB: the feed
 * starts, Take photo counts down and uploads one frame to POST /api/lockers/:slot/kiosk-capture with the listing's seller code,
 * and a CameraCapture row for that slot exists afterwards; a wrong code is refused by the API and said under the feed (no
 * row); with no camera the unavailable state offers "Continue without a photo", which finishes without an upload.
 * The kiosk PC's real USB cameras are checked when the kiosk pages are switched (NOTES.md).
 */

// Chromium's fake camera for the file (the no-camera test replaces navigator.mediaDevices itself).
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

test.describe('camera capture without a camera', () => {
  test('the unavailable state finishes without a photo', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'mediaDevices', { value: { enumerateDevices: async () => [], getUserMedia: async () => { throw new DOMException('no camera', 'NotFoundError'); } } });
    });
    await page.goto('/harness/components/camera-capture?view=real&slot=S-02&code=K7Q2MX', { waitUntil: 'load', timeout: 60_000 });
    await expect(page.locator('[data-capture]')).toHaveAttribute('data-capture', 'unavailable', { timeout: 30_000 });
    await page.locator('[data-cam-skip]').click();
    await expect(page.locator('[data-cam-result]')).toHaveAttribute('data-cam-result', 'skipped');
  });
});
