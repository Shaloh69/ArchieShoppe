import WebSocket from 'ws';
import { API_URL, db, expect, expectFocusOrder, loginUI, test } from '../_works';
import { withBoard } from '../../_fake-board';

/**
 * pages/admin-lockers works check (design/references/pages/admin-lockers/NOTES.md), Phase 5E E8.2, against the real API and DB
 * with a fake camera server (as the API spec plays it): pick a locker from its card; Test camera shows the frame from the locker's
 * camera and the card's last test updates; with the camera service offline the reason shows; a camera assigned in Settings and
 * set back to Auto is written to the DB both ways with its audit rows; the emergency unlock does nothing until confirmed, then the
 * locker is EMPTY and an ADMIN opening exists; Out of service / Back in service write the DB; the events list real rows; keyboard
 * order; no admin session, no page. docs/decisions/admin-lockers-revamp.md.
 */

test.describe.configure({ mode: 'serial', timeout: 180_000 });

const ADMIN = { email: process.env.ADMIN_EMAIL ?? 'admin@unithrift.edu.ph', password: process.env.ADMIN_PASSWORD ?? 'AdminPassword123!' };
const CAMERA_KEY = process.env.CAMERA_WS_SECRET ?? 'camera-dev-secret';
const WS_BASE = API_URL.replace(/^http/, 'ws');
// A real 1x1 JPEG.
const JPEG = '/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AKp//2Q==';

async function fakeCamera() {
  const ws = new WebSocket(`${WS_BASE}/ws/camera?key=${CAMERA_KEY}`);
  const requests: { slotId: string; cameraIndex: number }[] = [];
  await new Promise<void>((resolve, reject) => {
    ws.once('open', () => resolve());
    ws.once('error', reject);
  });
  ws.send(JSON.stringify({ type: 'CAMERA_CONNECTED', cameras: [0, 1, 2, 3, 4, 5].map((index) => ({ index, name: `fake ${index}` })) }));
  ws.on('message', (raw) => {
    const msg = JSON.parse(raw.toString());
    if (msg.type !== 'CAPTURE_SLOT') return;
    requests.push({ slotId: msg.slotId, cameraIndex: msg.cameraIndex });
    ws.send(JSON.stringify({ type: 'CAPTURE_RESULT', requestId: msg.requestId, slotId: msg.slotId, imageData: JPEG }));
  });
  await new Promise((r) => setTimeout(r, 200));
  return {
    requests,
    close: async () => {
      if (ws.readyState === WebSocket.CLOSED) return;
      await new Promise<void>((r) => { ws.once('close', () => r()); ws.close(); });
      await new Promise((r) => setTimeout(r, 300));
    },
  };
}

async function openLockers(page: import('@playwright/test').Page, query = '') {
  await loginUI(page, ADMIN);
  await page.goto(`/lockers${query}`, { waitUntil: 'load', timeout: 60_000 });
  await expect(page.locator('[data-lockers="ready"]')).toBeVisible({ timeout: 30_000 });
}

test('pick a locker, test its camera (frame + last test), assign a camera and set it back to Auto', async ({ page }) => {
  const slotId = 'S-05';
  const before = await db().lockerSlot.findUniqueOrThrow({ where: { slotId } });
  await db().lockerSlot.update({ where: { slotId }, data: { cameraIndex: null } });
  const cam = await fakeCamera();
  const since = new Date(Date.now() - 1000);
  try {
    await openLockers(page);
    await expect(page.locator('[data-health="cameras"]')).toHaveAttribute('data-online', 'true');
    await expect(page.locator('[data-locker-panel="none"]')).toBeVisible();

    await page.locator(`[data-locker-card="${slotId}"]`).click();
    await expect(page).toHaveURL(/[?&]slot=S-05/);
    const panel = page.locator(`[data-locker-panel="${slotId}"]`);
    await expect(panel).toBeVisible();
    await expect(page.locator(`[data-locker-card="${slotId}"]`)).toHaveAttribute('aria-pressed', 'true');

    // Test camera: the default camera for S-05 is 4.
    await panel.locator('[data-locker-test]').click();
    const img = panel.locator('[data-locker-test-image]');
    await expect(img).toBeVisible();
    await expect(img).toHaveAttribute('src', `data:image/jpeg;base64,${JPEG}`);
    await expect.poll(() => img.evaluate((i) => (i as HTMLImageElement).naturalWidth)).toBe(1);
    expect(cam.requests.at(-1)).toEqual({ slotId, cameraIndex: 4 });
    await expect(page.locator(`[data-locker-card="${slotId}"] [data-locker-last-test]`)).toHaveAttribute('data-locker-last-test', 'ok');
    await expect(page.locator(`[data-locker-card="${slotId}"] [data-locker-thumb]`)).toBeVisible();

    // Settings: try camera 2, then save it.
    const save = panel.locator('[data-locker-camera-save]');
    await expect(save).toBeDisabled();
    await panel.locator('[data-locker-camera-choice] [data-segment="2"]').click();
    await panel.locator('[data-locker-test-choice]').click();
    await expect.poll(() => cam.requests.at(-1)).toEqual({ slotId, cameraIndex: 2 });
    await save.click();
    await expect.poll(async () => (await db().lockerSlot.findUniqueOrThrow({ where: { slotId } })).cameraIndex).toBe(2);
    await expect(page.locator(`[data-locker-card="${slotId}"]`)).toContainText('Camera 2');
    await expect(page.locator(`[data-locker-card="${slotId}"]`)).not.toContainText('(default)');

    // Back to Auto.
    await panel.locator('[data-locker-camera-choice] [data-segment="default"]').click();
    await save.click();
    await expect.poll(async () => (await db().lockerSlot.findUniqueOrThrow({ where: { slotId } })).cameraIndex).toBeNull();
    await expect(page.locator(`[data-locker-card="${slotId}"]`)).toContainText('Camera 4 (default)');

    const audits = await db().auditLog.findMany({ where: { type: 'LOCKER', entity: slotId, createdAt: { gte: since } }, orderBy: { createdAt: 'asc' } });
    expect(audits.filter((a: any) => a.action === 'CAMERA_ASSIGNED').map((a: any) => a.metadata)).toEqual([{ from: null, to: 2 }, { from: 2, to: null }]);
    expect(audits.filter((a: any) => a.action === 'CAMERA_TEST').length).toBe(2);
  } finally {
    await cam.close();
    await db().lockerSlot.update({ where: { slotId }, data: { cameraIndex: before.cameraIndex } });
  }
});

test('camera service offline: the health row says so and a test shows the reason', async ({ page }) => {
  await openLockers(page, '?slot=S-03');
  await expect(page.locator('[data-health="cameras"]')).toHaveAttribute('data-online', 'false');
  await expect(page.locator('[data-lockers-test-all]')).toBeDisabled();
  await page.locator('[data-locker-panel="S-03"] [data-locker-test]').click();
  await expect(page.locator('[data-locker-test-error]')).toContainText('offline');
});

test('emergency unlock waits for the confirm, then the locker is EMPTY with an ADMIN opening; out of service and back', async ({ page }) => {
  // A locker with nothing in it, so the test never frees a real listing's slot.
  const slot = await db().lockerSlot.findFirstOrThrow({ where: { status: 'EMPTY', currentItem: null }, orderBy: { slotId: 'asc' } });
  const slotId = slot.slotId;
  const since = new Date(Date.now() - 1000);
  try {
    await openLockers(page, `?slot=${slotId}`);
    const panel = page.locator(`[data-locker-panel="${slotId}"]`);

    // Out of service, then back.
    await panel.locator('[data-locker-out-of-service]').click();
    await expect.poll(async () => (await db().lockerSlot.findUniqueOrThrow({ where: { slotId } })).status).toBe('OUT_OF_SERVICE');
    await expect(page.locator(`[data-locker-card="${slotId}"]`)).toContainText('Out of service');
    await panel.locator('[data-locker-in-service]').click();
    await expect.poll(async () => (await db().lockerSlot.findUniqueOrThrow({ where: { slotId } })).status).toBe('EMPTY');

    // Lock writes LOCKED.
    await panel.locator('[data-locker-lock]').click();
    await expect.poll(async () => (await db().lockerSlot.findUniqueOrThrow({ where: { slotId } })).status).toBe('LOCKED');

    // Emergency unlock: Cancel changes nothing.
    await panel.locator('[data-locker-unlock]').click();
    const dialog = page.locator('[data-locker-unlock-dialog]');
    await dialog.getByRole('button', { name: 'Cancel' }).click();
    await expect(dialog.getByRole('button', { name: 'Unlock it' })).toBeHidden();
    expect((await db().lockerSlot.findUniqueOrThrow({ where: { slotId } })).status).toBe('LOCKED');
    expect(await db().lockerOpening.count({ where: { slotId, role: 'ADMIN', unlockedAt: { gte: since } } })).toBe(0);

    // Confirmed: EMPTY in the record and an ADMIN opening (the admin socket's UNLOCK_SLOT).
    await panel.locator('[data-locker-unlock]').click();
    await dialog.getByRole('button', { name: 'Unlock it' }).click();
    await expect.poll(async () => (await db().lockerSlot.findUniqueOrThrow({ where: { slotId } })).status).toBe('EMPTY');
    await expect.poll(() => db().lockerOpening.count({ where: { slotId, role: 'ADMIN', unlockedAt: { gte: since } } })).toBe(1);

    // Recent events lists the real rows for this locker.
    await page.reload({ waitUntil: 'load' });
    const events = page.locator(`[data-locker-panel="${slotId}"] [data-locker-events]`);
    await expect(events).not.toHaveAttribute('data-locker-events', 'loading');
    const rows = await db().lockerEvent.findMany({ where: { slotId }, orderBy: { createdAt: 'desc' }, take: 8 });
    await expect(events.locator('[data-locker-event]')).toHaveCount(rows.length);
  } finally {
    await db().lockerSlot.update({ where: { slotId }, data: { status: slot.status } });
  }
});

test('keyboard: the cards, then the panel controls in reading order', async ({ page }) => {
  await openLockers(page, '?slot=S-01');
  await page.locator('[data-locker-card="S-06"]').focus();
  await expectFocusOrder(page, [/^Test camera$/, /^Test camera \d$/, /^Lock$/, /^Out of service$/, /^Emergency unlock$/]);
});

test('without an admin session the page is not reachable', async ({ page }) => {
  await page.goto('/lockers', { waitUntil: 'load', timeout: 60_000 });
  await page.waitForURL((u) => u.pathname.startsWith('/auth/login'), { timeout: 30_000 });
});

// Phase 5E E11.22 (docs/decisions/pickup-clock-and-collection.md): a rental that ended with the item inside, from the admin's side.
test('E11.22: a locker waiting to be collected: Clear is disabled while the seller has days, then clears to the counter with a reason', async ({ page, api, seller, world }) => {
  const item = await world.listItem(seller, { title: 'Admin works: left in the locker', price: 80 });
  const row = await db().item.findUniqueOrThrow({ where: { id: item.id } });
  const slotId = row.slotId!;
  await withBoard(slotId, async () => {
    expect((await api.post('/api/items/verify-seller-code', { data: { code: row.sellerCode, open: true } })).status()).toBe(200);
  });
  await db().lockerSubscription.update({ where: { id: row.lockerSubscriptionId! }, data: { endsAt: new Date(Date.now() - 60_000) } });
  expect((await (await api.post('/api/subscriptions/admin/expire-overdue', { headers: await world.asAdmin() })).json()).awaitingItemIds).toContain(item.id);

  // The seller still has days: the section says until when, and Clear is disabled.
  await openLockers(page, `?slot=${slotId}`);
  const panel = page.locator(`[data-locker-panel="${slotId}"]`);
  await expect(panel.locator('[data-locker-collect]')).toHaveAttribute('data-locker-collect', 'waiting');
  await expect(panel.locator('[data-locker-collect-note]')).toContainText("Works Seller can collect it with their seller code until");
  await expect(panel.locator('[data-locker-clear]')).toBeDisabled();

  // Past the 7 days: clearable.
  await db().item.update({ where: { id: item.id }, data: { awaitingCollectionSince: new Date(Date.now() - 8 * 86_400_000) } });
  await page.reload({ waitUntil: 'load' });
  await expect(panel.locator('[data-locker-collect]')).toHaveAttribute('data-locker-collect', 'clearable');
  const since = new Date(Date.now() - 1000);

  // Cancel changes nothing; an empty reason is refused in the dialog; a reason clears it.
  await panel.locator('[data-locker-clear]').click();
  const dialog = page.locator('[data-locker-clear-dialog]');
  await dialog.getByRole('button', { name: 'Cancel' }).click();
  await expect(dialog.getByRole('button', { name: 'Open and clear' })).toBeHidden();
  expect((await db().item.findUniqueOrThrow({ where: { id: item.id } })).slotId).toBe(slotId);

  await panel.locator('[data-locker-clear]').click();
  await dialog.locator('textarea[name="reason"]').fill('');
  await dialog.getByRole('button', { name: 'Open and clear' }).click();
  await expect(dialog).toContainText('Say why');
  expect((await db().item.findUniqueOrThrow({ where: { id: item.id } })).slotId).toBe(slotId);

  await dialog.locator('textarea[name="reason"]').fill('Not collected within 7 days, taken to the counter');
  await dialog.getByRole('button', { name: 'Open and clear' }).click();
  await expect(dialog.getByRole('button', { name: 'Open and clear' })).toBeHidden({ timeout: 30_000 });
  await expect(panel.locator('[data-locker-collect]')).toHaveCount(0);
  expect(await db().item.findUniqueOrThrow({ where: { id: item.id } })).toMatchObject({ slotId: null, awaitingCollectionSince: null });
  expect((await db().lockerSlot.findUniqueOrThrow({ where: { slotId } })).status).toBe('EMPTY');
  expect(await db().lockerOpening.count({ where: { itemId: item.id, role: 'ADMIN', unlockedAt: { gte: since } } })).toBe(1);
  const audit = await db().auditLog.findFirstOrThrow({ where: { entity: slotId, action: 'COLLECTION_CLEARED' }, orderBy: { createdAt: 'desc' } });
  expect((audit.metadata as { reason?: string }).reason).toBe('Not collected within 7 days, taken to the counter');
  expect(await db().notification.count({ where: { userId: seller.id, kind: 'RENTAL_ENDING', title: 'Your item was taken to the counter' } })).toBe(1);
});
