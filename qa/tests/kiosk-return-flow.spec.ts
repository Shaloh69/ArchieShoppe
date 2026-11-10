import { test, expect } from '@playwright/test';
import { appendPhotos } from './_listing-media';

/**
 * Real browser, real API — kiosk `/return`'s direct code-entry path, written after this
 * session found and fixed a real bug: the page used to jump straight to the camera-capture
 * stage even when `verifyPersonalCode` returned `unlocked: false`, sending the buyer to
 * "place the item back in the slot" for a locker that was never actually opened. It now
 * routes through the same unlock-confirmation stage /sell/slot and /buy/success use
 * (Phase 3 §3.4, `<LockerUnlockAnimation />` + `useLockerUnlock`).
 *
 * No ESP32 is attached to this dev machine, so the honest, expected outcome here is the
 * "couldn't reach the locker hardware" state — this test pins that the page says so
 * instead of silently proceeding, not that hardware unlocking itself works (that's
 * verified against the real board in `phases/PHASE-4-kiosk-experience.md` §4.5).
 *
 * Self-cleaning: the refund this test requests is approved in afterEach (frees the slot)
 * and the item is deleted.
 */

const API_URL = process.env.API_URL ?? 'http://localhost:3001';

async function apiJson(path: string, init?: RequestInit) {
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
  });
  return { status: res.status, json: await res.json().catch(() => ({})) };
}

let cleanup: { itemId: string; refundId: string } | null = null;

test.afterEach(async () => {
  if (!cleanup) return;
  const adminLogin = await apiJson('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'admin@unithrift.edu.ph', password: 'AdminPassword123!' }),
  });
  const adminAuth = { Authorization: `Bearer ${adminLogin.json.accessToken}` };

  await apiJson(`/api/refunds/${cleanup.refundId}/process`, {
    method: 'POST',
    headers: adminAuth,
    body: JSON.stringify({ approved: true, adminNotes: 'kiosk-return-flow.spec.ts cleanup' }),
  });
  await fetch(`${API_URL}/api/items/${cleanup.itemId}`, { method: 'DELETE', headers: adminAuth });
  cleanup = null;
});

test('kiosk /return: a refund-pending code routes through the real unlock state, honestly, not straight to the camera', async ({
  page,
}) => {
  const rnd = Math.random().toString(36).slice(2, 8);
  const password = 'KioskE2e123!';

  const adminLogin = await apiJson('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'admin@unithrift.edu.ph', password: 'AdminPassword123!' }),
  });
  const adminAuth = { Authorization: `Bearer ${adminLogin.json.accessToken}` };

  const sellerEmail = `kiosk-return-seller-${rnd}@demo.uclm.edu.ph`;
  await apiJson('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ email: sellerEmail, password, fullName: 'E2E Seller', role: 'SELLER' }),
  });
  const sellerLogin = await apiJson('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: sellerEmail, password }),
  });
  const sellerAuth = { Authorization: `Bearer ${sellerLogin.json.accessToken}` };

  const plansRes = await apiJson('/api/lockers/plans');
  const cheapest = [...plansRes.json.plans].sort(
    (a: { price: string }, b: { price: string }) => Number(a.price) - Number(b.price),
  )[0];

  async function fund(auth: Record<string, string>, pesos: number) {
    const created = await apiJson('/api/wallet/top-up', {
      method: 'POST',
      headers: auth,
      body: JSON.stringify({ amount: Math.ceil(pesos) * 100 }),
    });
    await apiJson(`/api/wallet/admin/top-ups/${created.json.id}/approve`, {
      method: 'POST',
      headers: adminAuth,
      body: JSON.stringify({}),
    });
  }
  await fund(sellerAuth, cheapest.price);

  const itemForm = new FormData();
  itemForm.append(
    'data',
    JSON.stringify({
      title: `Kiosk Return E2E ${rnd}`,
      description: 'Created by kiosk-return-flow.spec.ts.',
      price: 275,
      category: 'Tech',
      condition: 'GOOD',
      subscriptionPlanId: cheapest.id,
    }),
  );
  appendPhotos(itemForm); // Phase 5E E11.3: a listing needs at least 3 photos
  const itemRes = await fetch(`${API_URL}/api/items`, { method: 'POST', headers: sellerAuth, body: itemForm });
  const { item } = await itemRes.json();
  await apiJson(`/api/items/${item.id}/activate`, { method: 'PATCH', headers: adminAuth });

  const buyerEmail = `kiosk-return-buyer-${rnd}@demo.uclm.edu.ph`;
  await apiJson('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ email: buyerEmail, password, fullName: 'E2E Buyer', role: 'BUYER' }),
  });
  const buyerLogin = await apiJson('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: buyerEmail, password }),
  });
  const buyerAuth = { Authorization: `Bearer ${buyerLogin.json.accessToken}` };
  await fund(buyerAuth, 400);

  const order = await apiJson('/api/orders', {
    method: 'POST',
    headers: buyerAuth,
    body: JSON.stringify({ itemId: item.id }),
  });
  const personalCode: string = order.json.order.personalCode;
  const orderId: string = order.json.order.id;
  const slotId: string = order.json.order.slotId;

  const refund = await apiJson('/api/refunds', {
    method: 'POST',
    headers: buyerAuth,
    body: JSON.stringify({ orderId, reason: 'kiosk-return-flow.spec.ts' }),
  });
  cleanup = { itemId: item.id, refundId: refund.json.refund.id };

  // ── Real browser from here: the direct code-entry path, not the preUnlocked URL shortcut. ──
  await page.goto('/return');
  for (const ch of personalCode) {
    await page.getByRole('button', { name: ch, exact: true }).click();
  }
  await page.getByRole('button', { name: 'Check code' }).click();

  // The fix: this must land on the unlock stage and say so honestly, not silently jump to
  // "Photograph the Return" with a locker that was never opened. Since 2026-10-29 nothing
  // opens until the buyer presses "Open locker"; with no board attached, the press says so.
  await expect(page.getByText(`Slot ${slotId} is where your item goes back.`)).toBeVisible({ timeout: 10_000 });
  await page.getByRole('button', { name: /Open locker/ }).click();
  await expect(page.getByText(/couldn't reach the locker hardware/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Continue' })).toBeDisabled();
  await expect(page.getByRole('heading', { name: 'Photograph the Return' })).not.toBeVisible();
});
