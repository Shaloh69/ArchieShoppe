import { releaseTestListing } from '../_fake-board';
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
 * POST /api/lockers/:slotId/kiosk-capture — new endpoint (Phase 2, 2026-09-25), built
 * for the kiosk /sell/place and /return camera capture UI (Phase 4 §4.3). The existing
 * POST /api/lockers/:slotId/capture requires `authenticate`, but the kiosk seller/buyer
 * at this exact screen never logged in — they typed a seller/personal code, same as
 * verify-seller-code / verify-personal-code. This route re-derives authorization from
 * that same code instead of a session. Full reasoning:
 * docs/decisions/kiosk-pickup-code-endpoint.md.
 */

// 1x1 red PNG — smallest possible valid file, same fixture item-creation.spec.ts uses.
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
);

const createdItemIds: string[] = [];

test.describe('API audit — lockers/:slotId/kiosk-capture (unauthenticated kiosk camera upload)', () => {
  test.afterEach(async ({ request }) => {
    if (createdItemIds.length === 0) return;
    const admin = await authHeaders(request, 'admin');
    while (createdItemIds.length) {
      const id = createdItemIds.pop()!;
      await request.delete(`${API_URL}/api/items/${id}`, { headers: admin, failOnStatusCode: false });
      await releaseTestListing(id); // E11.22: a photographed listing stays in its locker after DELETE
    }
  });

  test('a real seller code uploads a PLACEMENT capture with no Authorization header', async ({ request }) => {
    const sellerHeaders = await registerThrowawaySeller(request);
    const plan = await cheapestPlan(request);
    await fundWallet(request, sellerHeaders, plan.price);

    const created = await request.post(`${API_URL}/api/items`, {
      headers: sellerHeaders,
      multipart: withPhotos({
        data: JSON.stringify({
          title: 'kiosk-capture audit item',
          description: 'Created by lockers-kiosk-capture.spec.ts.',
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

    const admin = await authHeaders(request, 'admin');
    const activated = await request.patch(`${API_URL}/api/items/${item.id}/activate`, { headers: admin });
    expect(activated.status()).toBe(200);
    const activeItem = (await activated.json()).item;

    const capture = await request.post(`${API_URL}/api/lockers/${activeItem.slotId}/kiosk-capture`, {
      multipart: {
        code: activeItem.sellerCode,
        captureType: 'PLACEMENT',
        image: { name: 'placement.png', mimeType: 'image/png', buffer: PNG },
      },
    });
    expect(capture.status(), await capture.text()).toBe(201);
    const captureBody = await capture.json();
    expect(captureBody.capture.id).toBeTruthy();
    // PLACEMENT never runs classification inline — nothing to compare against yet.
    expect(captureBody.classificationResult).toBeUndefined();

    // Wrong slot for this code must be rejected, not silently recorded against it.
    const wrongSlot = await request.post(`${API_URL}/api/lockers/S-99/kiosk-capture`, {
      multipart: {
        code: activeItem.sellerCode,
        captureType: 'PLACEMENT',
        image: { name: 'placement.png', mimeType: 'image/png', buffer: PNG },
      },
      failOnStatusCode: false,
    });
    expect(wrongSlot.status()).toBe(404);
  });

  test('a real personal code uploads a RETURN capture; a bogus code and missing image are rejected', async ({
    request,
  }) => {
    const sellerHeaders = await registerThrowawaySeller(request);
    const plan = await cheapestPlan(request);
    await fundWallet(request, sellerHeaders, plan.price);

    const created = await request.post(`${API_URL}/api/items`, {
      headers: sellerHeaders,
      multipart: withPhotos({
        data: JSON.stringify({
          title: 'kiosk-capture return audit item',
          description: 'Created by lockers-kiosk-capture.spec.ts.',
          price: 220,
          category: 'Tech',
          condition: 'FAIR',
          subscriptionPlanId: plan.id,
        }),
      }),
    });
    const { item } = await created.json();
    createdItemIds.push(item.id);

    const admin = await authHeaders(request, 'admin');
    await request.patch(`${API_URL}/api/items/${item.id}/activate`, { headers: admin });

    const buyerHeaders = await registerThrowawayBuyer(request);
    await fundWallet(request, buyerHeaders, 300);
    const order = await request.post(`${API_URL}/api/orders`, {
      headers: buyerHeaders,
      data: { itemId: item.id },
    });
    expect(order.status(), await order.text()).toBe(201);
    const { order: createdOrder } = await order.json();

    const refund = await request.post(`${API_URL}/api/refunds`, {
      headers: buyerHeaders,
      data: { orderId: createdOrder.id, reason: 'Testing the kiosk return camera capture flow' },
    });
    expect(refund.status()).toBe(201);

    const capture = await request.post(`${API_URL}/api/lockers/${createdOrder.slotId}/kiosk-capture`, {
      multipart: {
        code: createdOrder.personalCode,
        captureType: 'RETURN',
        image: { name: 'return.png', mimeType: 'image/png', buffer: PNG },
      },
    });
    expect(capture.status(), await capture.text()).toBe(201);

    const bogus = await request.post(`${API_URL}/api/lockers/${createdOrder.slotId}/kiosk-capture`, {
      multipart: {
        code: 'ZZZZZZ',
        captureType: 'RETURN',
        image: { name: 'return.png', mimeType: 'image/png', buffer: PNG },
      },
      failOnStatusCode: false,
    });
    expect(bogus.status()).toBe(404);

    const missingImage = await request.post(`${API_URL}/api/lockers/${createdOrder.slotId}/kiosk-capture`, {
      multipart: { code: createdOrder.personalCode, captureType: 'RETURN' },
      failOnStatusCode: false,
    });
    expect(missingImage.status()).toBe(400);

    // Cleanup: approve the refund so the item returns to ACTIVE and can be deleted.
    const { refund: refundRow } = await refund.json();
    const approve = await request.post(`${API_URL}/api/refunds/${refundRow.id}/process`, {
      headers: admin,
      data: { approved: true, adminNotes: 'lockers-kiosk-capture.spec.ts cleanup' },
    });
    expect(approve.status()).toBe(200);
  });

  test('the original authenticated POST /:slotId/capture also actually persists (was 500ing on every real call)', async ({
    request,
  }) => {
    // multer keeps uploads in memory (`utils/upload.ts`); both capture routes used to pass
    // `req.file.path` (only set by disk storage) straight to Prisma's non-nullable
    // `imagePath` column. `documented: false, skipHappyPath: true` in _endpoints.ts is why
    // this was never caught — the generic audit only checked auth/validation, never a real
    // upload. Fixed by writing the buffer to disk first (classificationService.saveCaptureFile).
    const admin = await authHeaders(request, 'admin');
    const slots = await request.get(`${API_URL}/api/lockers`);
    const slotId = (await slots.json()).slots[0].slotId;

    const capture = await request.post(`${API_URL}/api/lockers/${slotId}/capture`, {
      headers: admin,
      multipart: {
        captureType: 'PLACEMENT',
        image: { name: 'auth-capture.png', mimeType: 'image/png', buffer: PNG },
      },
    });
    expect(capture.status(), await capture.text()).toBe(201);
    expect((await capture.json()).capture.id).toBeTruthy();
  });
});
