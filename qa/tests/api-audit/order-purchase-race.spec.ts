import { test, expect, type APIRequestContext } from '@playwright/test';
import { API_URL, authHeaders, registerThrowawaySeller, registerThrowawayBuyer, cheapestPlan, fundWallet } from './_helpers';
import { withPhotos } from '../_listing-media';

/**
 * Several buyers tapping "Confirm" on the same item at the same moment.
 *
 * createOrder used to check the item was ACTIVE, then DEBIT the buyer in its own transaction,
 * then mark the item and create the order in a second one. Order.itemId is not unique, so
 * concurrent buyers could all pass the check and all be charged for one item; and any failure
 * after the debit left a buyer charged with no order. Found 2026-10-29 during a physical test.
 *
 * Invariants, not mechanism:
 *   1. exactly one order exists for the item;
 *   2. every other buyer gets a clean refusal (4xx), never a 500;
 *   3. money moves if and only if an order exists: the winner is charged exactly the order
 *      amount, every loser is charged nothing.
 */

const BUYERS = 5;

async function balanceOf(request: APIRequestContext, headers: Record<string, string>): Promise<number> {
  const res = await request.get(`${API_URL}/api/wallet/balance`, { headers });
  expect(res.status()).toBe(200);
  return Number((await res.json()).balance);
}

test.describe('API audit — concurrent purchases of one item', () => {
  let itemId: string | undefined;
  let winner: { headers: Record<string, string>; orderId: string } | undefined;

  test.afterEach(async ({ request }) => {
    const admin = await authHeaders(request, 'admin');
    if (winner) {
      const refund = await request.post(`${API_URL}/api/refunds`, {
        headers: winner.headers,
        data: { orderId: winner.orderId, reason: 'order-purchase-race.spec.ts cleanup' },
        failOnStatusCode: false,
      });
      const refundId = (await refund.json().catch(() => ({}))).refund?.id;
      if (refundId) {
        await request.post(`${API_URL}/api/refunds/${refundId}/process`, {
          headers: admin,
          data: { approved: true, adminNotes: 'order-purchase-race.spec.ts cleanup' },
          failOnStatusCode: false,
        });
      }
    }
    if (itemId) await request.delete(`${API_URL}/api/items/${itemId}`, { headers: admin, failOnStatusCode: false });
  });

  test(`${BUYERS} simultaneous purchases: one order, clean refusals, money only with the order`, async ({ request }) => {
    // A real ACTIVE listing.
    const plan = await cheapestPlan(request);
    const seller = await registerThrowawaySeller(request);
    await fundWallet(request, seller, plan.price);
    const created = await request.post(`${API_URL}/api/items`, {
      headers: seller,
      multipart: withPhotos({
        data: JSON.stringify({
          title: 'Race item',
          description: 'Created by order-purchase-race.spec.ts.',
          price: 100,
          category: 'Tech',
          condition: 'GOOD',
          subscriptionPlanId: plan.id,
        }),
      }),
    });
    expect(created.status(), 'listing created (needs a free locker slot)').toBe(201);
    itemId = (await created.json()).item.id;
    const admin = await authHeaders(request, 'admin');
    expect((await request.patch(`${API_URL}/api/items/${itemId}/activate`, { headers: admin })).status()).toBe(200);

    // Buyers funded well above the price, set up before any purchase is sent.
    const buyers: { headers: Record<string, string>; before: number }[] = [];
    for (let i = 0; i < BUYERS; i++) {
      const headers = await registerThrowawayBuyer(request);
      await fundWallet(request, headers, 500);
      buyers.push({ headers, before: await balanceOf(request, headers) });
    }

    const results = await Promise.all(
      buyers.map((b) =>
        request.post(`${API_URL}/api/orders`, { headers: b.headers, data: { itemId }, failOnStatusCode: false }),
      ),
    );

    const statuses = results.map((r) => r.status());
    expect(statuses.filter((s) => s >= 500), `no 500s (got ${statuses.join(', ')})`).toEqual([]);
    const wins = statuses.filter((s) => s === 201).length;
    expect(wins, `exactly one purchase succeeds (got ${statuses.join(', ')})`).toBe(1);

    for (let i = 0; i < BUYERS; i++) {
      const after = await balanceOf(request, buyers[i].headers);
      if (statuses[i] === 201) {
        const { order } = await results[i].json();
        winner = { headers: buyers[i].headers, orderId: order.id };
        expect(after, 'the winner is charged exactly the order amount').toBeCloseTo(buyers[i].before - Number(order.amount), 2);
      } else {
        expect(after, `buyer ${i} (${statuses[i]}) is not charged`).toBe(buyers[i].before);
      }
    }
  });
});
