import { test, expect } from '@playwright/test';
import {
  API_URL,
  authHeaders,
  registerThrowawaySeller,
  registerThrowawayBuyer,
  cheapestPlan,
  fundWallet,
} from './_helpers';
import { withPhotos } from '../_listing-media';

/**
 * POST /api/orders/verify-personal-code — new endpoint (Phase 2, 2026-09-25), built for
 * the kiosk buyer pickup/return flow. Mirrors the seller's existing POST
 * /api/items/verify-seller-code exactly: the code IS the credential, no auth required,
 * because the buyer is standing at the physical kiosk. Needed because the ESP32 firmware
 * has no keypad yet (PERSONAL_CODE_ENTERED is marked "future: keypad" in
 * esp32/unithrift_kiosk/src/main.cpp) — the kiosk touchscreen is the code-entry surface
 * until real hardware exists. Documented: docs/decisions/kiosk-pickup-code-endpoint.md.
 *
 * Matches an order in HELD (first pickup) or REFUND_REQUESTED (bringing the item back
 * for a return) — same physical locker, same code, either moment. Never mutates order
 * status itself (that stays admin/cron-driven, same as verify-seller-code never touches
 * item.status) — it only reports whether the ESP actually got the unlock command, via the
 * real `sendCommandToEsp` return value, so the client never claims a physical door opened
 * when nothing sent it a command.
 */

const createdItemIds: string[] = [];

test.describe('API audit — orders/verify-personal-code (kiosk pickup/return unlock)', () => {
  test.afterEach(async ({ request }) => {
    if (createdItemIds.length === 0) return;
    const admin = await authHeaders(request, 'admin');
    while (createdItemIds.length) {
      const id = createdItemIds.pop()!;
      await request.delete(`${API_URL}/api/items/${id}`, { headers: admin, failOnStatusCode: false });
    }
  });

  test('a real order\'s code unlocks (HELD), reports unlocked:false with no ESP attached, and does not require auth', async ({
    request,
  }) => {
    const sellerHeaders = await registerThrowawaySeller(request);
    const plan = await cheapestPlan(request);
    await fundWallet(request, sellerHeaders, plan.price);

    const created = await request.post(`${API_URL}/api/items`, {
      headers: sellerHeaders,
      multipart: withPhotos({
        data: JSON.stringify({
          title: 'verify-personal-code audit item',
          description: 'Created by orders-verify-personal-code.spec.ts.',
          price: 300,
          category: 'Clothing',
          condition: 'GOOD',
          subscriptionPlanId: plan.id,
        }),
      }),
    });
    expect(created.status()).toBe(201);
    const { item } = await created.json();
    createdItemIds.push(item.id);

    const admin = await authHeaders(request, 'admin');
    const activated = await request.patch(`${API_URL}/api/items/${item.id}/activate`, { headers: admin });
    expect(activated.status()).toBe(200);

    const buyerHeaders = await registerThrowawayBuyer(request);
    await fundWallet(request, buyerHeaders, 400); // covers price + platform fee

    const order = await request.post(`${API_URL}/api/orders`, {
      headers: buyerHeaders,
      data: { itemId: item.id },
    });
    expect(order.status(), await order.text()).toBe(201);
    const { order: created_order } = await order.json();
    expect(created_order.status).toBe('HELD');
    expect(created_order.personalCode).toMatch(/^[A-Z2-9]{6}$/);

    // No Authorization header at all — this is the whole point, the kiosk touchscreen
    // is unauthenticated and the code is the only credential.
    const verify = await request.post(`${API_URL}/api/orders/verify-personal-code`, {
      data: { code: created_order.personalCode },
    });
    expect(verify.status(), await verify.text()).toBe(200);
    const verifyBody = await verify.json();
    expect(verifyBody.order.id).toBe(created_order.id);
    expect(verifyBody.order.slotId).toBe(created_order.slotId);
    // Dev/CI has no physical ESP32 attached — sendCommandToEsp() really returns false, and
    // the endpoint must report that honestly rather than always claiming success.
    expect(verifyBody.unlocked).toBe(false);
    // Unlocking is a side effect only — the order is not marked picked up / completed by it.
    expect(verifyBody.order.status).toBe('HELD');

    // Lowercase input is normalised, matching verify-seller-code's behaviour.
    const verifyLower = await request.post(`${API_URL}/api/orders/verify-personal-code`, {
      data: { code: created_order.personalCode.toLowerCase() },
    });
    expect(verifyLower.status()).toBe(200);

    // Now request a refund — this is the /return case, same code, different order status.
    const refund = await request.post(`${API_URL}/api/refunds`, {
      headers: buyerHeaders,
      data: { orderId: created_order.id, reason: 'Testing the kiosk return-code-entry flow' },
    });
    expect(refund.status(), await refund.text()).toBe(201);

    const verifyReturn = await request.post(`${API_URL}/api/orders/verify-personal-code`, {
      data: { code: created_order.personalCode },
    });
    expect(verifyReturn.status(), 'the same code must also unlock for a return').toBe(200);
    expect((await verifyReturn.json()).order.status).toBe('REFUND_REQUESTED');

    // Cleanup: approve the refund (< 12h old = FULL policy) so the item returns to ACTIVE
    // and can be deleted in afterEach, same pattern item-creation.spec.ts established.
    const { refund: refundRow } = await refund.json();
    const approve = await request.post(`${API_URL}/api/refunds/${refundRow.id}/process`, {
      headers: admin,
      data: { approved: true, adminNotes: 'orders-verify-personal-code.spec.ts cleanup' },
    });
    expect(approve.status()).toBe(200);
  });

  test('a bogus code is rejected 404, and a missing code is rejected 400', async ({ request }) => {
    const bogus = await request.post(`${API_URL}/api/orders/verify-personal-code`, {
      data: { code: 'ZZZZZZ' },
      failOnStatusCode: false,
    });
    expect(bogus.status()).toBe(404);

    const missing = await request.post(`${API_URL}/api/orders/verify-personal-code`, {
      data: {},
      failOnStatusCode: false,
    });
    expect(missing.status()).toBe(400);
  });
});
