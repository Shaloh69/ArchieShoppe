import { test, expect } from '@playwright/test';

/**
 * Real browser, real clicks, real API — the kiosk `/buy` flow this session built.
 * Written after this project repeatedly found real bugs (item creation, admin approve,
 * the /sell numeric-only keypad) only by driving a real submission rather than reading
 * the code or trusting a screenshot. Two paths through the exact same code, both proven:
 *
 * 1. Walk-up purchase: /buy/login (real credentials) → /buy/browse → /buy/item/[id] →
 *    /buy/confirm → /buy/success, ending with a real personalCode on screen and an
 *    honest "hardware unreachable" state (no ESP32 attached to this dev machine).
 * 2. Returning buyer: /buy's pickup-code entry, typed key-by-key on the on-screen
 *    AlphaKeypad, unlocking the exact order the first path just created.
 *
 * Self-cleaning: the order this test creates is refunded+approved in afterEach (which
 * also frees the item's slot) and the item deleted, so repeated runs never accumulate
 * demo items the way this test's own first two runs did before this existed.
 */

const API_URL = process.env.API_URL ?? 'http://localhost:3001';

async function apiJson(path: string, init?: RequestInit) {
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
  });
  return { status: res.status, json: await res.json().catch(() => ({})) };
}

let cleanup: { itemId: string; orderId: string; buyerAuth: Record<string, string> } | null = null;

test.afterEach(async () => {
  if (!cleanup) return;
  const adminLogin = await apiJson('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'admin@unithrift.edu.ph', password: 'AdminPassword123!' }),
  });
  const adminAuth = { Authorization: `Bearer ${adminLogin.json.accessToken}` };

  const refund = await apiJson('/api/refunds', {
    method: 'POST',
    headers: cleanup.buyerAuth,
    body: JSON.stringify({ orderId: cleanup.orderId, reason: 'kiosk-buy-flow.spec.ts cleanup' }),
  });
  if (refund.json.refund?.id) {
    await apiJson(`/api/refunds/${refund.json.refund.id}/process`, {
      method: 'POST',
      headers: adminAuth,
      body: JSON.stringify({ approved: true, adminNotes: 'kiosk-buy-flow.spec.ts cleanup' }),
    });
  }
  await fetch(`${API_URL}/api/items/${cleanup.itemId}`, { method: 'DELETE', headers: adminAuth });
  cleanup = null;
});

test('kiosk /buy: real login, real purchase, honest unlock state, and the pickup code re-unlocks it', async ({
  page,
}) => {
  const rnd = Math.random().toString(36).slice(2, 8);

  // ── Set up a real seller + ACTIVE item + funded buyer via the API, exactly like the
  // API audit's helpers, so this test doesn't depend on whatever demo data happens to
  // exist in the shared dev fleet right now. ──
  const sellerEmail = `kiosk-e2e-seller-${rnd}@demo.uclm.edu.ph`;
  const password = 'KioskE2e123!';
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

  const adminLogin = await apiJson('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'admin@unithrift.edu.ph', password: 'AdminPassword123!' }),
  });
  const adminAuth = { Authorization: `Bearer ${adminLogin.json.accessToken}` };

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
      title: `Kiosk E2E Lamp ${rnd}`,
      description: 'Created by kiosk-buy-flow.spec.ts.',
      price: 275,
      category: 'Tech',
      condition: 'GOOD',
      subscriptionPlanId: cheapest.id,
    }),
  );
  const itemRes = await fetch(`${API_URL}/api/items`, {
    method: 'POST',
    headers: sellerAuth,
    body: itemForm,
  });
  const { item } = await itemRes.json();
  await apiJson(`/api/items/${item.id}/activate`, { method: 'PATCH', headers: adminAuth });

  const buyerEmail = `kiosk-e2e-buyer-${rnd}@demo.uclm.edu.ph`;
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

  // ── Real browser from here: log in through the kiosk UI, buy the real item. ──
  await page.goto('/buy/login');
  await page.getByLabel('Email', { exact: true }).fill(buyerEmail);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();

  await expect(page).toHaveURL(/\/buy\/browse/, { timeout: 10_000 });
  // The item id from the API setup, not a fragile DOM-structure query — the "View" link's
  // real href, which is exactly what a buyer actually taps.
  await page.locator(`a[href="/buy/item/${item.id}"]`).waitFor({ timeout: 10_000 });
  await page.locator(`a[href="/buy/item/${item.id}"]`).click();

  // Generous timeouts on these two: Next dev compiles each route on first visit, and
  // these two routes had never been hit yet this dev-server session — the default 5s
  // expect timeout flaked on exactly that compile, not on anything this test is for.
  await expect(page).toHaveURL(/\/buy\/item\//, { timeout: 15_000 });
  await expect(page.getByText('Includes')).toBeVisible(); // honest service-fee breakdown
  await page.getByRole('button', { name: 'Confirm purchase' }).click();

  await expect(page).toHaveURL(/\/buy\/confirm/, { timeout: 15_000 });
  await page.getByRole('button', { name: 'Confirm' }).click();

  await expect(page).toHaveURL(/\/buy\/success/, { timeout: 15_000 });
  await expect(page.getByText(/^Slot: S-0/)).toBeVisible(); // a real slot id rendered
  // No physical ESP32 on this dev machine — the page must say so honestly, not claim
  // "Locker Unlocked" for a command that never reached any hardware.
  await expect(page.getByRole('heading', { name: 'Order Confirmed' })).toBeVisible();
  // Nothing opens until the buyer presses the button (2026-10-29); with no board attached
  // the press must say so, not claim the locker opened.
  await page.getByRole('button', { name: /Open locker/ }).click();
  await expect(page.getByText(/couldn't reach the locker hardware/)).toBeVisible();

  const url = new URL(page.url());
  const personalCode = url.searchParams.get('code')!;
  const orderId = url.searchParams.get('orderId')!;
  expect(personalCode).toMatch(/^[A-Z2-9]{6}$/);
  cleanup = { itemId: item.id, orderId, buyerAuth };

  await page.screenshot({ path: 'design/screenshots/kiosk-buy-success.png' });

  // ── Same code, entered on /buy's on-screen keypad — proves the pickup path a
  // returning buyer (who bought from their phone, not at this kiosk) actually uses. ──
  await page.goto('/buy');
  for (const ch of personalCode) {
    await page.getByRole('button', { name: ch, exact: true }).click();
  }
  await page.getByRole('button', { name: 'Check code' }).click();

  await expect(page).toHaveURL(/\/buy\/success/, { timeout: 10_000 });
  const url2 = new URL(page.url());
  expect(url2.searchParams.get('code')).toBe(personalCode);
  expect(url2.searchParams.get('status')).toBe('HELD');
});
