import { test, expect } from '@playwright/test';
import { API_URL, authHeaders, registerThrowawayBuyer, registerThrowawaySeller, cheapestPlan, fundWallet } from './_helpers';
import { withPhotos } from '../_listing-media';

/**
 * Security fix, 2026-10-26 (server/src/utils/sellerCode.ts). An ACTIVE item's sellerCode
 * opens its locker: POST /api/items/verify-seller-code sends UNLOCK_SLOT for the item's
 * slot. The public browse list, the public item detail and a buyer's wishlist all returned
 * it, so anyone could read a code and open a locker with an item for sale in it.
 *
 * Pins: nobody but the item's own seller sees the code on those three reads, and the
 * seller still does (detail + my listings), which is how they deposit at the kiosk.
 */
test.describe('API audit — an ACTIVE item never exposes its sellerCode', () => {
  let itemId: string | undefined;

  test.afterEach(async ({ request }) => {
    if (!itemId) return;
    const admin = await authHeaders(request, 'admin');
    await request.delete(`${API_URL}/api/items/${itemId}`, { headers: admin, failOnStatusCode: false });
    itemId = undefined;
  });

  test('browse, detail and wishlist hide it; the seller still sees it', async ({ request }) => {
    const seller = await registerThrowawaySeller(request);
    const plan = await cheapestPlan(request);
    await fundWallet(request, seller, plan.price);

    const created = await request.post(`${API_URL}/api/items`, {
      headers: seller,
      multipart: withPhotos({
        data: JSON.stringify({
          title: `Seller code exposure check ${Date.now()}`,
          description: 'Created by seller-code-exposure.spec.ts.',
          price: 120,
          category: 'Tech',
          condition: 'GOOD',
          subscriptionPlanId: plan.id,
        }),
      }),
    });
    expect(created.status(), await created.text()).toBe(201);
    const { item } = await created.json();
    itemId = item.id;
    const code: string = item.sellerCode;
    expect(code).toMatch(/^[A-Z0-9]{6}$/);

    const activated = await request.patch(`${API_URL}/api/items/${itemId}/activate`, { headers: seller });
    expect(activated.status(), await activated.text()).toBe(200);

    // Anonymous: the browse list (searched by the unique title) and the detail.
    const browse = await request.get(`${API_URL}/api/items?limit=50&search=${encodeURIComponent(item.title)}`);
    const listed = (await browse.json()).items.find((i: { id: string }) => i.id === itemId);
    expect(listed, 'the activated item should be in the public browse list').toBeTruthy();
    expect(listed).not.toHaveProperty('sellerCode');
    expect(await browse.text()).not.toContain(code);

    const detail = await request.get(`${API_URL}/api/items/${itemId}`);
    expect(detail.status()).toBe(200);
    expect((await detail.json()).item).not.toHaveProperty('sellerCode');

    // A logged-in buyer: detail and their wishlist.
    const buyer = await registerThrowawayBuyer(request);
    const buyerDetail = await request.get(`${API_URL}/api/items/${itemId}`, { headers: buyer });
    expect(await buyerDetail.text()).not.toContain(code);
    expect((await request.post(`${API_URL}/api/wishlist/${itemId}`, { headers: buyer })).status()).toBe(200);
    const wishlist = await request.get(`${API_URL}/api/wishlist`, { headers: buyer });
    expect((await wishlist.json()).items.some((i: { id: string }) => i.id === itemId)).toBe(true);
    expect(await wishlist.text()).not.toContain(code);

    // Security fix, 2026-11-06: the public locker reads returned the slot's current item with its code, and the list
    // its seller's email. The item's slot must show it (so this is not vacuous), never with the code or the email.
    const sellerEmail: string = (await (await request.get(`${API_URL}/api/auth/me`, { headers: seller })).json()).user.email;
    const lockers = await request.get(`${API_URL}/api/lockers`);
    expect(lockers.status()).toBe(200);
    const lockersText = await lockers.text();
    expect(lockersText).not.toContain(code);
    expect(lockersText).not.toContain(sellerEmail);
    expect(lockersText).not.toContain('"sellerCode"');
    if (item.slotId) {
      const slot = await request.get(`${API_URL}/api/lockers/${item.slotId}`);
      expect(slot.status()).toBe(200);
      const slotText = await slot.text();
      expect(slotText).not.toContain(code);
      expect(slotText).not.toContain('"sellerCode"');
    }

    // The seller still gets it, on detail and on their own listings.
    const own = await request.get(`${API_URL}/api/items/${itemId}`, { headers: seller });
    expect((await own.json()).item.sellerCode).toBe(code);
    const listings = await request.get(`${API_URL}/api/items/my/listings`, { headers: seller });
    expect(await listings.text()).toContain(code);
  });
});
