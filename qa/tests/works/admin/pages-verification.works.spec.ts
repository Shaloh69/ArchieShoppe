import { db, expect, loginUI, test } from '../_works';

/**
 * pages/admin-verification works check (design/references/pages/admin-verification/NOTES.md), Phase 5E E11.5, against the real
 * API and DB: a student's ID photo is listed with the account and its real photo (fetched privately, drawn); refuse needs a reason,
 * then the request is REFUSED with it and the student is told; the student sends again; Approve verifies the account once and the
 * row moves to Approved. A non-admin never reaches the queue's data.
 */

test.describe.configure({ mode: 'serial', timeout: 180_000 });


// Test accounts start verified (2026-11-15, _works.ts register); these tests are about an account that is not yet.
test.beforeEach(async ({ buyer, seller }) => {
  await db().user.update({ where: { id: buyer.id }, data: { isVerified: false } });
  await db().user.update({ where: { id: seller.id }, data: { isVerified: false } });
});

const ADMIN = { email: process.env.ADMIN_EMAIL ?? 'admin@unithrift.edu.ph', password: process.env.ADMIN_PASSWORD ?? 'AdminPassword123!' };
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==', 'base64');
const photo = { photo: { name: 'id.png', mimeType: 'image/png', buffer: PNG } };

test('a student ID: listed with its photo; refuse with a reason; sent again; approve verifies once', async ({ page, api, buyer }) => {
  const first = (await (await api.post('/api/verification', { headers: buyer.headers, multipart: photo })).json()).request;

  await loginUI(page, ADMIN);
  await page.goto(`/verification?id=${first.id}`, { waitUntil: 'load', timeout: 60_000 });
  await expect(page.locator('[data-verification="ready"]')).toBeVisible({ timeout: 30_000 });
  const row = page.locator(`[data-verify="${first.id}"]`);
  await expect(row).toContainText(buyer.email);
  await expect(row.locator('[data-verify-counts]')).toHaveText('0 listings · 0 orders');
  await expect(row.locator('[data-verify-check-name]')).toHaveText('Works Buyer');
  // The private photo is fetched with the token and drawn (an object URL, never /media).
  await expect(row.locator('[data-verify-photo="ready"] img')).toBeVisible({ timeout: 20_000 });
  const src = await row.locator('[data-verify-photo] img').getAttribute('src');
  expect(src).toMatch(/^blob:/);
  expect(await row.locator('[data-verify-photo] img').evaluate((i: HTMLImageElement) => i.naturalWidth)).toBe(1);
  await expect(row.locator('[data-verify-open]')).toHaveAttribute('href', src!);

  // Refuse: the reason is required before anything is sent.
  await row.locator('[data-verify-refuse]').click();
  const refuse = page.locator('[data-verify-refuse-dialog]');
  await refuse.getByRole('button', { name: 'Refuse' }).click();
  await expect(refuse.getByText('Say what to fix, in at least 10 characters.')).toBeVisible();
  expect((await db().verificationRequest.findUniqueOrThrow({ where: { id: first.id } })).status).toBe('PENDING');
  const reason = 'The card is cut off: send the whole front.';
  await refuse.locator('textarea[name="reason"]').fill(reason);
  await refuse.getByRole('button', { name: 'Refuse' }).click();
  await expect(refuse).toBeHidden();
  await expect(row).toBeHidden();
  expect(await db().verificationRequest.findUniqueOrThrow({ where: { id: first.id } })).toMatchObject({ status: 'REFUSED', reason });
  expect((await db().notification.findFirst({ where: { userId: buyer.id, kind: 'VERIFICATION_DECIDED' } }))?.body).toContain(reason);

  // The refused list shows it with the reason.
  await page.goto(`/verification?status=REFUSED&id=${first.id}`, { waitUntil: 'load', timeout: 60_000 });
  await expect(page.locator(`[data-verify="${first.id}"] [data-verify-decided]`)).toContainText(reason, { timeout: 30_000 });

  // Sent again, approved: the account is verified, once.
  const second = (await (await api.post('/api/verification', { headers: buyer.headers, multipart: photo })).json()).request;
  await page.goto(`/verification?id=${second.id}`, { waitUntil: 'load', timeout: 60_000 });
  const again = page.locator(`[data-verify="${second.id}"]`);
  await again.locator('[data-verify-approve]').click({ timeout: 30_000 });
  const approve = page.locator('[data-verify-approve-dialog]');
  await approve.getByRole('button', { name: 'Approve' }).click();
  await expect(approve).toBeHidden();
  await expect(again).toBeHidden();
  expect((await db().user.findUniqueOrThrow({ where: { id: buyer.id } })).isVerified).toBe(true);
  expect(await db().verificationRequest.findUniqueOrThrow({ where: { id: second.id } })).toMatchObject({ status: 'APPROVED' });
  await page.goto(`/verification?status=APPROVED&id=${second.id}`, { waitUntil: 'load', timeout: 60_000 });
  await expect(page.locator(`[data-verify="${second.id}"] [data-verify-decided]`)).toContainText('Approved', { timeout: 30_000 });
});

// 2026-11-18 rebuild: the page is in the sidebar, the queue opens a student, the photo tools work, and after a decision the
// next student in line opens by itself.
test('the desk: sidebar link, open from the queue, zoom and rotate, the next student opens after a decision', async ({ page, api, buyer, seller }) => {
  const a = (await (await api.post('/api/verification', { headers: buyer.headers, multipart: photo })).json()).request;
  const b = (await (await api.post('/api/verification', { headers: seller.headers, multipart: photo })).json()).request;

  await loginUI(page, ADMIN);
  await page.goto('/overview', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-nav-group="marketplace"]').getByRole('link', { name: 'Student IDs' }).click();
  await page.waitForURL(/\/verification$/, { timeout: 30_000 });
  await expect(page.locator('[data-verification="ready"]')).toBeVisible({ timeout: 30_000 });

  // Both are in the queue; clicking one opens it (and only its photo is fetched).
  const itemA = page.locator(`[data-verify-item="${a.id}"]`);
  await expect(page.locator(`[data-verify-item="${b.id}"]`)).toBeVisible();
  await itemA.click();
  await page.waitForURL(new RegExp(`id=${a.id}`));
  await expect(itemA).toHaveAttribute('aria-current', 'true');
  const open = page.locator(`[data-verify="${a.id}"]`);
  await expect(open.locator('[data-verify-photo="ready"] img')).toBeVisible({ timeout: 20_000 });

  // Zoom in and back; a quarter turn.
  await open.locator('[data-verify-zoom]').click();
  await expect(open.locator('[data-verify-photo]')).toHaveAttribute('data-zoom', 'in');
  await expect(open.locator('[data-verify-zoom]')).toHaveText('Fit the card');
  await open.locator('[data-verify-zoom]').click();
  await expect(open.locator('[data-verify-photo]')).toHaveAttribute('data-zoom', 'fit');
  await open.locator('[data-verify-rotate]').click();
  expect(await open.locator('[data-verify-photo] img').evaluate((i: HTMLImageElement) => i.style.transform)).toContain('rotate(90deg)');

  // Approve a: the list reloads and the student now at a's place opens by itself, without a's request.
  const before = await page.locator('[data-verify-item]').evaluateAll((els) => els.map((e) => e.getAttribute('data-verify-item')));
  const at = before.indexOf(a.id);
  await open.locator('[data-verify-approve]').click();
  await page.locator('[data-verify-approve-dialog]').getByRole('button', { name: 'Approve' }).click();
  await expect(page.locator(`[data-verify-item="${a.id}"]`)).toHaveCount(0, { timeout: 30_000 });
  const after = before.filter((id) => id !== a.id);
  const expected = after[Math.min(at, after.length - 1)];
  await expect(page.locator(`[data-verify="${expected}"]`)).toBeVisible({ timeout: 30_000 });
  await expect(page).toHaveURL(new RegExp(`id=${expected}`));
  expect((await db().user.findUniqueOrThrow({ where: { id: buyer.id } })).isVerified).toBe(true);
  expect((await db().verificationRequest.findUniqueOrThrow({ where: { id: b.id } })).status).toBe('PENDING');
});

test('a student is refused the queue and someone else\'s photo', async ({ api, buyer, seller }) => {
  const mine = (await (await api.post('/api/verification', { headers: buyer.headers, multipart: photo })).json()).request;
  expect((await api.get('/api/verification/admin', { headers: buyer.headers })).status()).toBe(403);
  expect((await api.get(mine.photoUrl, { headers: seller.headers })).status()).toBe(403);
});
