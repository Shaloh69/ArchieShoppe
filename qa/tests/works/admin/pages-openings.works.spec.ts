import { db, expect, loginUI, test } from '../_works';

/**
 * pages/admin-openings works check (design/references/pages/admin-openings/NOTES.md), Phase 5E E4.4, against the real local API
 * and DB: a kiosk seller-code opening is listed with who and why; with a recording uploaded the page plays it (a real WebM,
 * decoded by the browser); "Closed properly" records the review; "Left open" needs a note, then issues the LOCKER_LEFT_OPEN
 * penalty to the opener; the locker filter scopes the list; non-admins never reach the page.
 */

test.describe.configure({ mode: 'serial', timeout: 180_000 });

const ADMIN = { email: process.env.ADMIN_EMAIL ?? 'admin@unithrift.edu.ph', password: process.env.ADMIN_PASSWORD ?? 'AdminPassword123!' };
const CAMERA_KEY = process.env.CAMERA_WS_SECRET ?? 'camera-dev-secret';

test('list, play the recording, review closed or left open (with the penalty)', async ({ page, api, seller, world }) => {
  const item = await world.listItem(seller, { title: 'Openings works listing', price: 70 });
  for (let i = 0; i < 2; i++) expect((await api.post('/api/items/verify-seller-code', { data: { code: item.sellerCode, open: true } })).status()).toBe(200);
  const [first, second] = await db().lockerOpening.findMany({ where: { itemId: item.id }, orderBy: { unlockedAt: 'asc' } });

  // A real clip for the first opening (the harness fixture the camera server's writer produced).
  const clip = await (await page.request.get('/harness/openings/locker-clip.webm')).body();
  const up = await api.post(`/api/openings/${first.id}/recording`, {
    headers: { 'x-camera-key': CAMERA_KEY },
    multipart: { seconds: '3', video: { name: 'clip.webm', mimeType: 'video/webm', buffer: clip } },
  });
  expect(up.status(), await up.text()).toBe(200);

  await loginUI(page, ADMIN);
  await page.goto(`/openings?slotId=${item.slotId}`, { waitUntil: 'load', timeout: 60_000 });
  await expect(page.locator('[data-openings="ready"]')).toBeVisible({ timeout: 30_000 });
  const row1 = page.locator(`[data-opening="${first.id}"]`);
  await expect(row1).toContainText('Seller drop-off or restock');
  await expect(row1).toContainText('Openings works listing');
  const video = row1.locator('[data-opening-video]');
  await expect(video).toHaveAttribute('src', /\/media\/recordings\/rec-.+\.webm$/);
  await expect.poll(() => video.evaluate((v) => (v as HTMLVideoElement).videoWidth), { timeout: 15_000 }).toBe(640);

  // Closed properly: recorded, no penalty.
  await row1.locator('[data-opening-closed]').click();
  await expect(row1).toBeHidden(); // leaves "To review"
  const r1 = await db().lockerOpening.findUniqueOrThrow({ where: { id: first.id } });
  expect(r1.closedConfirmed).toBe(true);
  expect(r1.penaltyId).toBeNull();

  // Left open: a note is required, then the penalty goes to the seller who opened it.
  const row2 = page.locator(`[data-opening="${second.id}"]`);
  await expect(row2.locator('[data-opening-recording]')).toHaveAttribute('data-opening-recording', 'UNAVAILABLE');
  await row2.locator('[data-opening-left-open]').click();
  const dialog = page.locator('[data-opening-left-open-dialog]');
  await dialog.getByRole('button', { name: 'Mark left open' }).click();
  await expect(dialog.getByText('Say what the recording shows')).toBeVisible();
  await dialog.locator('textarea[name="note"]').fill('Door stayed open after the seller left');
  await dialog.getByRole('button', { name: 'Mark left open' }).click();
  await expect(row2).toBeHidden();
  const r2 = await db().lockerOpening.findUniqueOrThrow({ where: { id: second.id } });
  expect(r2.closedConfirmed).toBe(false);
  const penalty = await db().penalty.findUniqueOrThrow({ where: { id: r2.penaltyId } });
  expect(penalty).toMatchObject({ userId: seller.id, kind: 'LOCKER_LEFT_OPEN', reason: 'Door stayed open after the seller left', status: 'OPEN' });

  // Reviewed: both listed with their outcome.
  await page.locator('[data-openings-filter] [data-segment="done"]').click();
  await expect(page.locator(`[data-opening="${first.id}"]`)).toHaveAttribute('data-review', 'CLOSED');
  await expect(page.locator(`[data-opening="${second.id}"]`)).toHaveAttribute('data-review', 'LEFT_OPEN');
});

test('without an admin session the page is not reachable', async ({ page }) => {
  await page.goto('/openings', { waitUntil: 'load', timeout: 60_000 });
  await page.waitForURL((u) => u.pathname.startsWith('/auth/login'), { timeout: 30_000 });
});
