import { test, expect } from '@playwright/test';
import { appendPhotos } from './_listing-media';

/**
 * Real browser, real clicks, real API — the kiosk `/sell/*` flow, including the camera
 * capture this session wired up for real (Phase 4 §4.3; previously a fabricated
 * auto-incrementing progress bar with no camera and no API call at all).
 *
 * Chromium's fake video device stands in for a real USB webcam — there is no camera on
 * this dev machine, same as there is no ESP32, so this proves the UI/API contract works
 * end to end without claiming to test real hardware capture quality (that needs the
 * physical kiosk PC, per Phase 0 §0.6).
 */

test.use({
  permissions: ['camera'],
  launchOptions: {
    args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'],
  },
});

const API_URL = process.env.API_URL ?? 'http://localhost:3001';

async function apiJson(path: string, init?: RequestInit) {
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
  });
  return { status: res.status, json: await res.json().catch(() => ({})) };
}

let cleanupItemId: string | null = null;

test.afterEach(async () => {
  if (!cleanupItemId) return;
  const adminLogin = await apiJson('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'admin@unithrift.edu.ph', password: 'AdminPassword123!' }),
  });
  await fetch(`${API_URL}/api/items/${cleanupItemId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${adminLogin.json.accessToken}` },
  });
  cleanupItemId = null;
});

test('kiosk /sell: real seller code on the alphanumeric keypad, real unlock, real camera capture', async ({
  page,
}) => {
  const rnd = Math.random().toString(36).slice(2, 8);
  const password = 'KioskSellE2e123!';

  const sellerEmail = `kiosk-sell-e2e-${rnd}@demo.uclm.edu.ph`;
  await apiJson('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ email: sellerEmail, password, fullName: 'E2E Sell Seller', role: 'SELLER' }),
  });
  const sellerLogin = await apiJson('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: sellerEmail, password }),
  });
  const sellerAuth = { Authorization: `Bearer ${sellerLogin.json.accessToken}` };

  const adminLogin = await apiJson('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'admin@unithrift.edu.ph', password: 'AdminPassword123!' }),
  });
  const adminAuth = { Authorization: `Bearer ${adminLogin.json.accessToken}` };

  const plansRes = await apiJson('/api/lockers/plans');
  const cheapest = [...plansRes.json.plans].sort(
    (a: { price: string }, b: { price: string }) => Number(a.price) - Number(b.price),
  )[0];

  const created = await apiJson('/api/wallet/top-up', {
    method: 'POST',
    headers: sellerAuth,
    body: JSON.stringify({ amount: Math.ceil(cheapest.price) * 100 }),
  });
  await apiJson(`/api/wallet/admin/top-ups/${created.json.id}/approve`, {
    method: 'POST',
    headers: adminAuth,
    body: JSON.stringify({}),
  });

  const itemForm = new FormData();
  itemForm.append(
    'data',
    JSON.stringify({
      title: `Kiosk Sell E2E Chair ${rnd}`,
      description: 'Created by kiosk-sell-flow.spec.ts.',
      price: 199,
      category: 'Tech',
      condition: 'NEW',
      subscriptionPlanId: cheapest.id,
    }),
  );
  appendPhotos(itemForm); // Phase 5E E11.3: a listing needs at least 3 photos
  const itemRes = await fetch(`${API_URL}/api/items`, { method: 'POST', headers: sellerAuth, body: itemForm });
  const { item } = await itemRes.json();
  cleanupItemId = item.id;

  const activated = await apiJson(`/api/items/${item.id}/activate`, { method: 'PATCH', headers: adminAuth });
  const sellerCode: string = activated.json.item.sellerCode;
  const slotId: string = activated.json.item.slotId;
  expect(sellerCode).toMatch(/^[A-Z2-9]{6}$/);

  // ── Real browser: type the real alphanumeric code on the on-screen keypad ──
  await page.goto('/sell/code');
  for (const ch of sellerCode) {
    await page.getByRole('button', { name: ch, exact: true }).click();
  }
  await page.getByRole('button', { name: 'Check code' }).click();

  // No ESP32 attached to this dev machine (same as kiosk-buy-flow.spec.ts) — the honest
  // outcome is a reported unlock failure with a retry path, not a fabricated success.
  await expect(page).toHaveURL(/\/sell\/slot/, { timeout: 15_000 });
  // Nothing opens until the seller presses the button (2026-10-29).
  await page.getByRole('button', { name: /Open locker/ }).click();
  await expect(page.getByText("couldn't reach the locker hardware")).toBeVisible();
  const retryBtn = page.getByRole('button', { name: 'Try unlocking again' });
  await expect(retryBtn).toBeVisible();
  await retryBtn.click();
  await expect(page.getByText("couldn't reach the locker hardware")).toBeVisible({ timeout: 10_000 });
  await expect(page.getByRole('button', { name: 'Continue' })).toBeDisabled();

  // Camera capture (this session's real feature) doesn't depend on how this screen was
  // reached — go straight there with the same real code, same as a seller who already
  // had an attendant open the slot by hand would.
  await page.goto(`/sell/place?slot=${slotId}&item=${encodeURIComponent(item.title)}&code=${sellerCode}`);
  await expect(page.getByRole('heading', { name: new RegExp(`Photograph`) })).toBeVisible();

  // Fake device needs a moment to start streaming before the Capture button enables.
  const captureBtn = page.getByRole('button', { name: 'Capture' });
  await expect(captureBtn).toBeEnabled({ timeout: 15_000 });
  await captureBtn.click();

  await expect(page.getByRole('heading', { name: /Listing Live/ })).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText(/Photographed on drop-off/)).toBeVisible();
  await page.screenshot({ path: 'design/screenshots/kiosk-sell-place-done.png' });

  // Prove the capture really reached the server, not just that the UI moved on.
  const captures = await apiJson(`/api/lockers/${slotId}/captures`, { headers: adminAuth });
  const capture = captures.json.captures.find((c: { itemId: string }) => c.itemId === item.id);
  expect(capture, 'a real CameraCapture row for this item').toBeTruthy();
  expect(capture.captureType).toBe('PLACEMENT');
});
