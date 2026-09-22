import { test, expect, type APIRequestContext } from '@playwright/test';
import { API_URL, authHeaders } from './_helpers';

/**
 * POST /items happy path — deliberately not covered by the generic table-driven audit
 * (`_endpoints.ts` marks it `skipHappyPath: true`, "creates a real listing"), which is
 * exactly how this stayed broken. Found 2026-09-22 by driving a real submission from
 * `client/shop`'s /sell page: it 400'd, for two independent reasons at once.
 *
 * 1. The route parses ONE JSON-encoded `data` field, plus `image` as its own file field
 *    (`server/src/routes/items.ts`: `JSON.parse(req.body.data)`), specifically so real
 *    numbers and enum strings survive multipart. The client had been sending flat
 *    FormData fields instead — multipart/form-data always stringifies those, so every
 *    field arrived as text and req.body.data was never set.
 * 2. `condition` sent human display labels ("Like New") against the server's strict enum
 *    (NEW | LIKE_NEW | GOOD | FAIR), and `price` was separately multiplied by 100 — the
 *    wallet/PayMongo centavos convention, applied here by mistake (Item.price is
 *    Decimal(10,2), plain pesos, no conversion).
 *
 * This spec pins the real contract directly against the API, independent of the client,
 * so a future change to either side that breaks the other is caught here rather than by
 * a seller discovering it live.
 */

async function registerThrowawaySeller(request: APIRequestContext) {
  const email = `sell-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@demo.uclm.edu.ph`;
  const password = 'Demo1234!';
  const reg = await request.post(`${API_URL}/api/auth/register`, {
    data: { email, password, fullName: 'Item Creation Audit', role: 'SELLER' },
    failOnStatusCode: false,
  });
  expect(reg.status(), 'registering a throwaway seller should succeed').toBeLessThan(300);
  const login = await request.post(`${API_URL}/api/auth/login`, { data: { email, password } });
  expect(login.status()).toBe(200);
  const { accessToken } = await login.json();
  return { Authorization: `Bearer ${accessToken}` };
}

/** The cheapest real plan, and its price — creating an item charges this to the wallet. */
async function cheapestPlan(request: APIRequestContext): Promise<{ id: string; price: number }> {
  const res = await request.get(`${API_URL}/api/lockers/plans`);
  expect(res.status()).toBe(200);
  const plans = await res.json();
  const list = Array.isArray(plans) ? plans : plans.plans;
  expect(list?.length, 'at least one real locker plan should exist').toBeGreaterThan(0);
  const cheapest = [...list].sort((a, b) => Number(a.price) - Number(b.price))[0];
  return { id: cheapest.id, price: Number(cheapest.price) };
}

/**
 * A fresh throwaway seller starts at ₱0, and creating an item charges the chosen plan's
 * fee to the wallet — confirmed by measurement, not assumed: the first version of this
 * spec failed with "Insufficient wallet balance" before this existed. Funds it through the
 * same manual top-up + admin-approve path built and proven this session
 * (manual-topup.spec.ts), not a direct DB write, so this spec exercises only real API calls
 * like the rest of the suite.
 */
async function fundWallet(request: APIRequestContext, sellerHeaders: Record<string, string>, pesos: number) {
  const created = await request.post(`${API_URL}/api/wallet/top-up`, {
    headers: sellerHeaders,
    data: { amount: Math.ceil(pesos) * 100 },
  });
  expect(created.status(), 'funding the throwaway seller via manual top-up').toBe(201);
  const { id } = await created.json();

  const admin = await authHeaders(request, 'admin');
  const approved = await request.post(`${API_URL}/api/wallet/admin/top-ups/${id}/approve`, {
    headers: admin,
    data: { adminNotes: 'item-creation.spec.ts funding a throwaway seller' },
  });
  expect(approved.status(), 'approving the funding top-up').toBe(200);
}

/**
 * Ids this worker created, deleted after every test regardless of pass/fail. The demo
 * fleet is six PHYSICAL slots, and a DRAFT item reserves one via the LockerSlot.currentItem
 * relation — confirmed by reading and then by measurement: LockerSlot.status itself never
 * flips away from 'EMPTY' on this path, so the relation alone is doing the exclusion — with
 * no cleanup anywhere else. Left uncleaned this session, four real runs alone exhausted
 * every free slot and started 503'ing everyone else's /sell attempts. DELETE /items/:id
 * nulls the item's slotId, which frees the relation for reassignment — confirmed
 * empirically, not assumed, by creating, deleting, and re-querying the fleet directly.
 */
const createdItemIds: string[] = [];

test.describe('API audit — item creation (the real contract, not the client)', () => {
  test.afterEach(async ({ request }) => {
    if (createdItemIds.length === 0) return;
    const admin = await authHeaders(request, 'admin');
    while (createdItemIds.length) {
      const id = createdItemIds.pop()!;
      await request.delete(`${API_URL}/api/items/${id}`, { headers: admin, failOnStatusCode: false });
    }
  });

  test('the correct multipart shape (JSON data field, no flat fields) succeeds and returns a seller code', async ({
    request,
  }) => {
    const headers = await registerThrowawaySeller(request);
    const plan = await cheapestPlan(request);
    await fundWallet(request, headers, plan.price);

    const res = await request.post(`${API_URL}/api/items`, {
      headers,
      multipart: {
        data: JSON.stringify({
          title: 'API audit test item',
          description: 'Created by item-creation.spec.ts to pin the real contract.',
          price: 250, // plain pesos, NOT centavos
          category: 'Clothing',
          condition: 'LIKE_NEW', // the real enum value, NOT a display label
          subscriptionPlanId: plan.id,
        }),
      },
      failOnStatusCode: false,
    });

    expect(res.status(), await res.text()).toBe(201);
    const { item } = await res.json();
    createdItemIds.push(item.id);

    // Price round-trips as pesos, not ×100 centavos.
    expect(Number(item.price)).toBe(250);
    expect(item.condition).toBe('LIKE_NEW');
    expect(item.status).toBe('DRAFT');
    // The field this session found missing from the client's type entirely — a distinct
    // value from slotId, and the one the kiosk's own unlock endpoint actually checks.
    expect(item.sellerCode).toMatch(/^[A-Z0-9]{6}$/);
    expect(item.slotId).toBeTruthy();
    expect(item.slotId).not.toBe(item.sellerCode);
  });

  test('the old, broken client shape (flat fields, price ×100, display-label condition) is rejected', async ({
    request,
  }) => {
    // Pins the exact failure this session found, so a regression back to the old shape
    // fails loudly here instead of silently in production. No wallet funding needed —
    // Zod validation runs before the wallet is ever touched.
    const headers = await registerThrowawaySeller(request);
    const plan = await cheapestPlan(request);

    const res = await request.post(`${API_URL}/api/items`, {
      headers,
      multipart: {
        title: 'Should be rejected',
        description: 'This is the old, broken flat-field shape.',
        price: String(250 * 100),
        category: 'Clothing',
        condition: 'Like New',
        subscriptionPlanId: plan.id,
      },
      failOnStatusCode: false,
    });

    expect(res.status()).toBe(400);
    const body = await res.json();
    expect(body.errors?.condition ?? body.errors?.price, JSON.stringify(body)).toBeTruthy();
  });

  test('a real photo upload is stored and returned as imageUrl', async ({ request }) => {
    const headers = await registerThrowawaySeller(request);
    const plan = await cheapestPlan(request);
    await fundWallet(request, headers, plan.price);

    // Smallest possible valid PNG (1x1, red) — real bytes, real multipart file upload,
    // not a placeholder string.
    const png = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
      'base64',
    );

    const res = await request.post(`${API_URL}/api/items`, {
      headers,
      multipart: {
        data: JSON.stringify({
          title: 'API audit test item with photo',
          description: 'Created by item-creation.spec.ts to check image upload.',
          price: 300,
          category: 'Tech',
          condition: 'GOOD',
          subscriptionPlanId: plan.id,
        }),
        image: { name: 'test.png', mimeType: 'image/png', buffer: png },
      },
      failOnStatusCode: false,
    });

    // Local/dev environments run with SUPABASE_URL/SERVICE_KEY defaulted to a placeholder
    // (server/src/config/env.ts) since nobody has a real Supabase project configured here —
    // the request correctly reaches the upload step and then 500s on the placeholder domain
    // itself. Same shape as the PayMongo tests skipping without a real secret: this confirms
    // the item WOULD be created (a real seller code and slot are what's actually under test
    // elsewhere in this file), not that photo upload is broken.
    if (res.status() === 500) {
      const body = await res.json().catch(() => ({}));
      test.skip(
        /supabase/i.test(body?.message ?? ''),
        `No real Supabase project configured in this environment: ${body?.message}`,
      );
    }

    expect(res.status(), await res.text()).toBe(201);
    const { item } = await res.json();
    createdItemIds.push(item.id);
    expect(item.imageUrl, 'a real uploaded photo should produce a real imageUrl').toBeTruthy();
  });

  test('condition rejects anything outside the real enum', async ({ request }) => {
    const headers = await registerThrowawaySeller(request);
    const plan = await cheapestPlan(request);

    const res = await request.post(`${API_URL}/api/items`, {
      headers,
      multipart: {
        data: JSON.stringify({
          title: 'Bad condition',
          description: 'Should be rejected for an invalid condition value.',
          price: 100,
          category: 'Clothing',
          condition: 'BRAND_NEW', // close to real, but not one of the four values
          subscriptionPlanId: plan.id,
        }),
      },
      failOnStatusCode: false,
    });

    expect(res.status()).toBe(400);
  });
});
