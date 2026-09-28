import { test, expect } from '@playwright/test';

/**
 * shop /refunds/new — previously unbuilt (Phase 2 §2.1). Real browser: a real HELD order
 * (seeded via the API, same as this project's other specs), a real login through
 * /auth/login, a real click from /history's new "Request a refund" CTA, and a real
 * POST /api/refunds submission with a typed reason — not just a component render.
 */

const API_URL = process.env.API_URL ?? 'http://localhost:3001';

async function apiJson(path: string, init?: RequestInit) {
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
  });
  return { status: res.status, json: await res.json().catch(() => ({})) };
}

let cleanup: { itemId: string; refundId?: string } | null = null;

test.afterEach(async () => {
  if (!cleanup) return;
  const adminLogin = await apiJson('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'admin@unithrift.edu.ph', password: 'AdminPassword123!' }),
  });
  const adminAuth = { Authorization: `Bearer ${adminLogin.json.accessToken}` };

  if (cleanup.refundId) {
    await apiJson(`/api/refunds/${cleanup.refundId}/process`, {
      method: 'POST',
      headers: adminAuth,
      body: JSON.stringify({ approved: true, adminNotes: 'refunds-flow.spec.ts cleanup' }),
    });
  }
  await fetch(`${API_URL}/api/items/${cleanup.itemId}`, { method: 'DELETE', headers: adminAuth });
  cleanup = null;
});

test('shop /refunds/new: real HELD order, real policy preview, real submission', async ({ page }) => {
  const rnd = Math.random().toString(36).slice(2, 8);
  const password = 'ShopE2e123!';

  const sellerEmail = `refund-e2e-seller-${rnd}@demo.uclm.edu.ph`;
  await apiJson('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ email: sellerEmail, password, fullName: 'Refund E2E Seller', role: 'SELLER' }),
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

  const plansRes = await apiJson('/api/lockers/plans');
  const cheapest = [...plansRes.json.plans].sort(
    (a: { price: string }, b: { price: string }) => Number(a.price) - Number(b.price),
  )[0];
  await fund(sellerAuth, cheapest.price);

  const itemForm = new FormData();
  itemForm.append(
    'data',
    JSON.stringify({
      title: `Refund E2E Jacket ${rnd}`,
      description: 'Created by refunds-flow.spec.ts.',
      price: 400,
      category: 'Clothing',
      condition: 'GOOD',
      subscriptionPlanId: cheapest.id,
    }),
  );
  const itemRes = await fetch(`${API_URL}/api/items`, { method: 'POST', headers: sellerAuth, body: itemForm });
  const { item } = await itemRes.json();
  await apiJson(`/api/items/${item.id}/activate`, { method: 'PATCH', headers: adminAuth });
  cleanup = { itemId: item.id };

  const buyerEmail = `refund-e2e-buyer-${rnd}@demo.uclm.edu.ph`;
  await apiJson('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ email: buyerEmail, password, fullName: 'Refund E2E Buyer', role: 'BUYER' }),
  });
  const buyerLogin = await apiJson('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: buyerEmail, password }),
  });
  const buyerAuth = { Authorization: `Bearer ${buyerLogin.json.accessToken}` };
  await fund(buyerAuth, 500);

  const order = await apiJson('/api/orders', {
    method: 'POST',
    headers: buyerAuth,
    body: JSON.stringify({ itemId: item.id }),
  });
  expect(order.status, JSON.stringify(order.json)).toBe(201);
  const orderAmount = Number(order.json.order.amount);

  // ── Real browser from here ──
  await page.goto('/auth/login');
  await page.getByLabel('Email').fill(buyerEmail);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Log in' }).click();

  await expect(page).toHaveURL(/\/browse|\/$/, { timeout: 15_000 });

  await page.goto('/history');
  await page.getByText(`Refund E2E Jacket ${rnd}`).click(); // expand the card
  const refundCta = page.getByRole('link', { name: 'Request a refund' });
  await expect(refundCta).toBeVisible({ timeout: 10_000 });
  await refundCta.click();

  await expect(page).toHaveURL(new RegExp(`/refunds/new\\?orderId=${order.json.order.id}`), {
    timeout: 15_000,
  });
  // Order was just created (< 12h old) — the live preview must say FULL, not guess wrong.
  await expect(page.getByText('Full refund — within 12 hours')).toBeVisible();
  await expect(page.getByText(new RegExp(`₱${orderAmount} estimated`))).toBeVisible();

  await page.getByLabel('Reason for refund').fill('The item arrived with a broken zipper, not as described.');
  await page.getByRole('button', { name: 'Submit Request' }).click();

  // Generous timeout: seen this flake once at the tail of a long, fully-serial 250+ test
  // run (passed immediately on its own and every other time) — the same "Next dev
  // compiling a route it hasn't served yet, under load" class already documented for
  // kiosk-buy-flow.spec.ts, not a bug in the page itself.
  await expect(page.getByRole('heading', { name: 'Refund Requested' })).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText(new RegExp(`₱${orderAmount}`))).toBeVisible();
  await page.screenshot({ path: 'design/screenshots/shop-refunds-new-submitted.png' });

  // Fetch the real refund id for cleanup rather than guessing it from the UI.
  const refunds = await apiJson(`/api/refunds/admin/all?status=PENDING`, { headers: adminAuth });
  const refundRow = refunds.json.refunds.find((r: { orderId: string }) => r.orderId === order.json.order.id);
  expect(refundRow, 'the refund this test just submitted should be in the admin queue').toBeTruthy();
  cleanup = { itemId: item.id, refundId: refundRow.id };
});
