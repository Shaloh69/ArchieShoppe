import { test, expect, type APIRequestContext } from '@playwright/test';
import { API_URL, authHeaders, registerThrowawaySeller, cheapestPlan, fundWallet } from './_helpers';
import { withPhotos } from '../_listing-media';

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
      multipart: withPhotos({
        data: JSON.stringify({
          title: 'API audit test item',
          description: 'Created by item-creation.spec.ts to pin the real contract.',
          price: 250, // plain pesos, NOT centavos
          category: 'Clothing',
          condition: 'LIKE_NEW', // the real enum value, NOT a display label
          subscriptionPlanId: plan.id,
        }),
      }),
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

  test('a real photo upload is stored, returned as a relative /media URL, and served back intact', async ({ request }) => {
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
      multipart: withPhotos(
        {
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
        { photos: 2 }, // the legacy single `image` still counts as the first of the three photos
      ),
      failOnStatusCode: false,
    });

    // This used to skip when the environment had no Supabase project (the placeholder domain made
    // the upload 500). Storage is now local disk (server/src/utils/storage.ts, STORAGE_DRIVER=local),
    // so there is nothing left to skip for: it either works or it is broken.
    expect(res.status(), await res.text()).toBe(201);
    const { item } = await res.json();
    createdItemIds.push(item.id);

    // Relative, never absolute: the public hostname is a quick tunnel that changes on restart, so an
    // absolute URL stored in every row would go dead. Each app proxies /media/* to this API.
    expect(item.imageUrl, 'stored as a relative /media URL').toMatch(/^\/media\/items\/[0-9a-f]{24}\.png$/);

    // And it is really there: fetching it returns the exact bytes that were uploaded.
    const img = await request.get(`${API_URL}${item.imageUrl}`);
    expect(img.status()).toBe(200);
    expect(img.headers()['content-type']).toMatch(/^image\/png/);
    expect(img.headers()['x-content-type-options'], 'nosniff so a mislabelled file is never executed').toBe('nosniff');
    expect(Buffer.compare(await img.body(), png), 'served bytes must equal uploaded bytes').toBe(0);
  });

  test('the /media route cannot be walked out of, and serves no dotfiles or listings', async ({ request }) => {
    // A new public file-serving surface. Probe the classic escapes; every one must be a clean
    // 4xx/404 and never the contents of a real file outside the media directory.
    const probes = [
      '/media/../package.json',
      '/media/..%2f..%2fpackage.json',
      '/media/%2e%2e/%2e%2e/package.json',
      '/media/..%5c..%5cpackage.json',
      '/media/items/../../.env',
      '/media/.env',
      '/media/',
      '/media/items/',
    ];
    for (const probe of probes) {
      const res = await request.get(`${API_URL}${probe}`, { failOnStatusCode: false });
      expect(res.status(), `${probe} must not succeed`).toBeGreaterThanOrEqual(400);
      const body = await res.text();
      expect(body, `${probe} must not leak a real file`).not.toMatch(/"name":\s*"unithrift-server"|ACCESS_TOKEN_SECRET|DATABASE_URL/);
    }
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

  test('an admin can activate a DRAFT item through /listings\' Approve action', async ({ request }) => {
    /*
     * Found 2026-09-25 building admin /listings: activateItem(itemId, sellerId) checked
     * `item.sellerId !== sellerId`, so calling it as an admin (whose own userId is never
     * the item's sellerId) always 403'd — the "Approve" button was non-functional for
     * everyone but the seller re-activating their own item. Fixed by passing an isAdmin
     * flag through, mirroring removeItem's existing owner-or-admin pattern.
     */
    const sellerHeaders = await registerThrowawaySeller(request);
    const plan = await cheapestPlan(request);
    await fundWallet(request, sellerHeaders, plan.price);

    const created = await request.post(`${API_URL}/api/items`, {
      headers: sellerHeaders,
      multipart: withPhotos({
        data: JSON.stringify({
          title: 'Admin-approve regression item',
          description: 'Pins the admin /listings Approve action against the real API.',
          price: 200,
          category: 'Clothing',
          condition: 'GOOD',
          subscriptionPlanId: plan.id,
        }),
      }),
    });
    expect(created.status()).toBe(201);
    const { item } = await created.json();
    createdItemIds.push(item.id);
    expect(item.status).toBe('DRAFT');

    const admin = await authHeaders(request, 'admin');
    const res = await request.patch(`${API_URL}/api/items/${item.id}/activate`, { headers: admin });
    expect(res.status(), await res.text()).toBe(200);
    expect((await res.json()).item.status).toBe('ACTIVE');
  });
});
