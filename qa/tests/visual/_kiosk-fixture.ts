/**
 * Real, disposable fixtures for the kiosk's deep multi-step screens
 * (/buy/browse, /buy/item/[id], /buy/confirm, /buy/success, /sell/slot, /sell/place) —
 * these can't be reached by a bare `page.goto`, the kiosk only gets there via a real
 * verify-seller-code / verify-personal-code round trip (no account login on the kiosk
 * itself). Mirrors, field for field, the exact API setup qa/tests/kiosk-buy-flow.spec.ts
 * and qa/tests/kiosk-sell-flow.spec.ts already proved works end to end against the real
 * server — reused rather than re-invented so this suite stays "real data over invented
 * data" (CLAUDE.md §1.7) instead of faking a mid-flow screen that was never actually
 * produced by the real flow. Plain `fetch`, not Playwright's APIRequestContext, same
 * choice those two specs made (a real FormData body for the one multipart endpoint).
 */
import { appendPhotos } from '../_listing-media';

const API_URL = process.env.API_URL ?? 'http://localhost:3001';
const ADMIN = { email: 'admin@unithrift.edu.ph', password: process.env.ADMIN_PASSWORD ?? 'AdminPassword123!' };

async function apiJson(path: string, init?: RequestInit) {
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
  });
  return { status: res.status, json: await res.json().catch(() => ({})) };
}

async function loginHeaders(email: string, password: string): Promise<Record<string, string>> {
  const res = await apiJson('/api/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
  if (res.status !== 200) throw new Error(`kiosk visual fixture: login failed for ${email} (${res.status})`);
  return { Authorization: `Bearer ${res.json.accessToken}` };
}

async function adminHeaders(): Promise<Record<string, string>> {
  return loginHeaders(ADMIN.email, ADMIN.password);
}

async function cheapestPlan(): Promise<{ id: string; price: number }> {
  const res = await apiJson('/api/lockers/plans');
  const list = Array.isArray(res.json) ? res.json : res.json.plans;
  if (!list?.length) throw new Error('kiosk visual fixture: no real locker plans exist');
  return [...list].sort((a, b) => Number(a.price) - Number(b.price)).map((p) => ({ id: p.id, price: Number(p.price) }))[0];
}

async function fund(auth: Record<string, string>, pesos: number) {
  const created = await apiJson('/api/wallet/top-up', {
    method: 'POST',
    headers: auth,
    body: JSON.stringify({ amount: Math.ceil(pesos) * 100 }),
  });
  if (created.status !== 201) throw new Error(`kiosk visual fixture: top-up failed (${created.status})`);
  const admin = await adminHeaders();
  const approved = await apiJson(`/api/wallet/admin/top-ups/${created.json.id}/approve`, {
    method: 'POST',
    headers: admin,
    body: JSON.stringify({}),
  });
  if (approved.status !== 200) throw new Error(`kiosk visual fixture: top-up approval failed (${approved.status})`);
}

async function registerSeller(label: string) {
  const rnd = Math.random().toString(36).slice(2, 8);
  const email = `visual-qa-${label}-${rnd}@demo.uclm.edu.ph`;
  const password = 'VisualQa123!';
  await apiJson('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ email, password, fullName: 'Visual QA Seller', role: 'SELLER' }),
  });
  return { email, password, auth: await loginHeaders(email, password), rnd };
}

export interface KioskBuyFixture {
  itemId: string;
  buyerEmail: string;
  buyerPassword: string;
}

/**
 * The real browser flow this fixture feeds (/buy/login → /buy/confirm) creates a real
 * Order along the way — cleanup needs that order's id too, which only exists once the
 * test has actually driven the UI that far. Call this once, in the test's own `finally`,
 * after reading `orderId` off the real /buy/success URL — mirrors
 * kiosk-buy-flow.spec.ts's own afterEach exactly (refund as the buyer, admin-approve the
 * refund to free the slot, then delete the item).
 */
export async function cleanupKioskBuyOrder(opts: {
  itemId: string;
  orderId: string;
  buyerEmail: string;
  buyerPassword: string;
}) {
  const buyerAuth = await loginHeaders(opts.buyerEmail, opts.buyerPassword);
  const refund = await apiJson('/api/refunds', {
    method: 'POST',
    headers: buyerAuth,
    body: JSON.stringify({ orderId: opts.orderId, reason: 'qa/tests/visual/kiosk-visual.spec.ts cleanup' }),
  });
  const admin = await adminHeaders();
  if (refund.json.refund?.id) {
    await apiJson(`/api/refunds/${refund.json.refund.id}/process`, {
      method: 'POST',
      headers: admin,
      body: JSON.stringify({ approved: true, adminNotes: 'kiosk-visual.spec.ts cleanup' }),
    });
  }
  await fetch(`${API_URL}/api/items/${opts.itemId}`, { method: 'DELETE', headers: admin }).catch(() => {});
}

/**
 * Real leak, found and fixed in the Phase 5B §5B.1a session: the /buy deep-flow test below
 * only called cleanupKioskBuyOrder() when a real orderId existed, so a test failure BEFORE
 * /buy/success (e.g. the kiosk-buy-browse step, which can fail on unrelated dev-DB content
 * drift) left createKioskBuyFixture()'s own item behind permanently -- no order ever formed
 * to refund-and-delete through. That leaked item then broke an unrelated test too
 * (shop-visual.spec.ts's item-detail test then picked the newest ACTIVE item; it serves a frozen one now). Call this in the
 * no-order path instead -- same admin delete cleanupKioskBuyOrder already does at the end,
 * just without the refund step an order-less item was never going to need.
 */
export async function cleanupKioskBuyItem(itemId: string) {
  const admin = await adminHeaders();
  await fetch(`${API_URL}/api/items/${itemId}`, { method: 'DELETE', headers: admin }).catch(() => {});
}

/** A real ACTIVE item plus a funded buyer account, ready to drive /buy/login onward. */
export async function createKioskBuyFixture(): Promise<KioskBuyFixture> {
  const seller = await registerSeller('buyer-flow-seller');
  const plan = await cheapestPlan();
  await fund(seller.auth, plan.price);

  const form = new FormData();
  form.append(
    'data',
    JSON.stringify({
      // Fixed, not suffixed: the title is drawn on four baselines, and every lookup is by id.
      title: 'Visual QA Lamp',
      description: 'Created by qa/tests/visual/kiosk-visual.spec.ts.',
      price: 275,
      category: 'Tech',
      condition: 'GOOD',
      subscriptionPlanId: plan.id,
    }),
  );
  appendPhotos(form); // Phase 5E E11.3: a listing needs at least 3 photos
  const itemRes = await fetch(`${API_URL}/api/items`, { method: 'POST', headers: seller.auth, body: form });
  const itemBody = await itemRes.json();
  if (!itemBody.item) {
    throw new Error(`kiosk visual fixture: item create failed (${itemRes.status}) ${JSON.stringify(itemBody)}`);
  }
  const { item } = itemBody;

  const admin = await adminHeaders();
  await apiJson(`/api/items/${item.id}/activate`, { method: 'PATCH', headers: admin });

  const buyerEmail = `visual-qa-buyer-${seller.rnd}@demo.uclm.edu.ph`;
  const buyerPassword = 'VisualQa123!';
  await apiJson('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ email: buyerEmail, password: buyerPassword, fullName: 'Visual QA Buyer', role: 'BUYER' }),
  });
  const buyerAuth = await loginHeaders(buyerEmail, buyerPassword);
  await fund(buyerAuth, 400);

  return { itemId: item.id, buyerEmail, buyerPassword };
}

export interface KioskSellFixture {
  itemId: string;
  itemTitle: string;
  sellerCode: string;
  slotId: string;
  cleanup: () => Promise<void>;
}

/** A real DRAFT->activated item with a genuine sellerCode + assigned slot. */
export async function createKioskSellFixture(): Promise<KioskSellFixture> {
  const seller = await registerSeller('sell-flow-seller');
  const plan = await cheapestPlan();
  await fund(seller.auth, plan.price);

  const title = 'Visual QA Chair'; // fixed: drawn on the baselines, never used to look the item up
  const form = new FormData();
  form.append(
    'data',
    JSON.stringify({
      title,
      description: 'Created by qa/tests/visual/kiosk-visual.spec.ts.',
      price: 199,
      category: 'Tech',
      condition: 'NEW',
      subscriptionPlanId: plan.id,
    }),
  );
  appendPhotos(form); // Phase 5E E11.3: a listing needs at least 3 photos
  const itemRes = await fetch(`${API_URL}/api/items`, { method: 'POST', headers: seller.auth, body: form });
  const itemBody = await itemRes.json();
  if (!itemBody.item) {
    throw new Error(`kiosk visual fixture: item create failed (${itemRes.status}) ${JSON.stringify(itemBody)}`);
  }
  const { item } = itemBody;

  const admin = await adminHeaders();
  const activated = await apiJson(`/api/items/${item.id}/activate`, { method: 'PATCH', headers: admin });

  return {
    itemId: item.id,
    itemTitle: title,
    sellerCode: activated.json.item.sellerCode,
    slotId: activated.json.item.slotId,
    cleanup: async () => {
      const admin2 = await adminHeaders();
      await fetch(`${API_URL}/api/items/${item.id}`, { method: 'DELETE', headers: admin2 }).catch(() => {});
    },
  };
}
