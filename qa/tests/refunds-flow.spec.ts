import { test, expect } from '@playwright/test';
import { appendPhotos } from './_listing-media';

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

let cleanup: {
  itemId: string;
  refundId?: string;
  orderId?: string;
  buyerEmail?: string;
  buyerPassword?: string;
} | null = null;

/**
 * Self-healing cleanup — found while re-verifying this spec for Phase 5 (2026-10-11/12):
 * the old version only released the item's locker slot if the test had already reached
 * the UI submission far enough to capture a real refundId. Any EARLIER failure (seen
 * twice in one session: once from a disabled Submit button, once from an unrelated item-
 * creation race) left `cleanup.refundId` unset, so this just attempted a bare DELETE on
 * an item whose order was still HELD — which the API correctly refuses ("Cannot remove
 * item with pending order") — and the failed `fetch` was never checked, so the orphan
 * was silent. That orphan then permanently occupies the shared dev fleet's one normally-
 * free slot (S-05) until someone notices and cleans it up by hand, blocking every other
 * slot-dependent spec in the meantime — this happened for real, twice, in this session.
 * Now: if no refund was ever requested through the UI, request and approve one here
 * directly via the API before deleting, so a failure anywhere in the test still leaves
 * the fleet clean.
 */
test.afterEach(async () => {
  if (!cleanup) return;
  const adminLogin = await apiJson('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'admin@unithrift.edu.ph', password: 'AdminPassword123!' }),
  });
  const adminAuth = { Authorization: `Bearer ${adminLogin.json.accessToken}` };

  let refundId = cleanup.refundId;
  if (!refundId && cleanup.orderId && cleanup.buyerEmail && cleanup.buyerPassword) {
    const buyerLogin = await apiJson('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: cleanup.buyerEmail, password: cleanup.buyerPassword }),
    });
    const buyerAuth = { Authorization: `Bearer ${buyerLogin.json.accessToken}` };
    const refund = await apiJson('/api/refunds', {
      method: 'POST',
      headers: buyerAuth,
      body: JSON.stringify({ orderId: cleanup.orderId, reason: 'refunds-flow.spec.ts cleanup (test failed before submitting)' }),
    });
    refundId = refund.json.refund?.id;
  }

  if (refundId) {
    await apiJson(`/api/refunds/${refundId}/process`, {
      method: 'POST',
      headers: adminAuth,
      body: JSON.stringify({ approved: true, adminNotes: 'refunds-flow.spec.ts cleanup' }),
    });
  }
  const del = await fetch(`${API_URL}/api/items/${cleanup.itemId}`, { method: 'DELETE', headers: adminAuth });
  if (!del.ok) {
    console.error(`refunds-flow.spec.ts cleanup: DELETE /api/items/${cleanup.itemId} failed (${del.status}) — slot may still be occupied`);
  }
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
  appendPhotos(itemForm); // Phase 5E E11.3: a listing needs at least 3 photos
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
  cleanup = { itemId: item.id, orderId: order.json.order.id, buyerEmail, buyerPassword: password };

  // ── Real browser from here ──
  await page.goto('/auth/login');
  await page.getByLabel('Email').fill(buyerEmail);
  await page.getByLabel('Password', { exact: true }).fill(password);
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
  // The rebuilt page (Phase 5D, pages/shop-refunds-new) says the tier in words and the amount, from the same policy.
  await expect(page.locator('[data-refund-policy]')).toHaveAttribute('data-refund-policy', 'FULL');
  await expect(page.locator('[data-refund-policy]')).toContainText('A full refund');
  await expect(page.locator('[data-refund-policy]')).toContainText(orderAmount.toLocaleString('en-PH', { minimumFractionDigits: 2 }));

  // Real gap found 2026-10-12 re-verifying this spec: reaching this page via the real
  // client-side nav (click through from /history) left the Textarea's own React/HeroUI
  // mount still settling even after the policy-preview text above was already visible —
  // fill() landed before that, resolved without error, but the value never stuck (counter
  // read 0/500). An isolated page.goto() straight to this URL never reproduced it, only
  // this click-through path did, every single time. Settling past fonts.ready — the same
  // signal qa/scripts/screenshot.ts already uses for this exact class of mount-timing
  // issue — is what actually fixed it here.
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300);

  await page.getByLabel('Reason', { exact: true }).fill('The item arrived with a broken zipper, not as described.');
  await page.locator('[data-refund-submit]').click();

  // Generous timeout: seen this flake once at the tail of a long, fully-serial 250+ test
  // run (passed immediately on its own and every other time) — the same "Next dev
  // compiling a route it hasn't served yet, under load" class already documented for
  // kiosk-buy-flow.spec.ts, not a bug in the page itself.
  await expect(page.getByRole('heading', { name: 'Refund requested' })).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText(orderAmount.toLocaleString('en-PH', { minimumFractionDigits: 2 }), { exact: false }).first()).toBeVisible();
  await page.screenshot({ path: 'design/screenshots/shop-refunds-new-submitted.png' });

  // Fetch the real refund id for cleanup rather than guessing it from the UI.
  // RefundStatus's real initial value is REQUESTED (server/prisma/schema.prisma), not
  // PENDING — found while building Phase 5's visual suite: this filter's old `PENDING`
  // value never matched a real row, so `refundRow` below was always undefined, the
  // `expect` on it threw before `cleanup` ever got a `refundId`, and afterEach's
  // DELETE silently failed every single run (the order was still HELD) — permanently
  // orphaning this spec's item on the only free demo locker slot for every session
  // after it ran. Confirmed two such orphans left over from past runs, each blocking
  // every other slot-dependent spec until manually cleaned up.
  const refunds = await apiJson(`/api/refunds/admin/all?status=REQUESTED`, { headers: adminAuth });
  const refundRow = refunds.json.refunds.find((r: { orderId: string }) => r.orderId === order.json.order.id);
  expect(refundRow, 'the refund this test just submitted should be in the admin queue').toBeTruthy();
  cleanup = { itemId: item.id, refundId: refundRow.id };
});
