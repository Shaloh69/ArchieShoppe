import { test, expect, type APIRequestContext } from '@playwright/test';
import { API_URL, authHeaders, registerThrowawaySeller, cheapestPlan, fundWallet } from './_helpers';
import { withPhotos } from '../_listing-media';

/**
 * Two sellers listing at the same moment.
 *
 * createItem used to choose a free locker slot, DEBIT the seller's wallet in its own transaction,
 * and only then create the item. Nothing reserved the slot in between, and Item.slotId is unique,
 * so concurrent requests could be handed the same slot: the loser's insert failed with a 409
 * AFTER their wallet had been debited — a seller charged for a slot they never got, with no
 * listing and no refund. It stayed hidden because the only test that really created listings
 * skipped itself on an unrelated storage error, so listings were never created in parallel until
 * storage was fixed and that test started running.
 *
 * The fix runs the debit and the insert in one transaction and retries with the next free slot on
 * a lost race. These tests pin the INVARIANTS, not the mechanism, so they hold however it is done:
 *   1. no two listings ever share a slot;
 *   2. the API never answers a concurrent listing with a 409/500 — it succeeds or says "no slots";
 *   3. money moves if and only if a listing exists: charged exactly the plan price on a 201, and
 *      not charged at all on a refusal. (3) is the one the old code broke.
 */

const CONCURRENT_SELLERS = 4;
const createdItemIds: string[] = [];

async function balanceOf(request: APIRequestContext, headers: Record<string, string>): Promise<number> {
  const res = await request.get(`${API_URL}/api/wallet/balance`, { headers });
  expect(res.status()).toBe(200);
  return Number((await res.json()).balance);
}

test.describe('API audit — concurrent listings never charge a seller without giving them a slot', () => {
  test.afterEach(async ({ request }) => {
    const admin = await authHeaders(request, 'admin');
    while (createdItemIds.length) {
      const id = createdItemIds.pop()!;
      await request.delete(`${API_URL}/api/items/${id}`, { headers: admin, failOnStatusCode: false });
    }
  });

  test(`${CONCURRENT_SELLERS} simultaneous listings: distinct slots, no 409/500, and money moves only with a listing`, async ({ request }) => {
    const plan = await cheapestPlan(request);

    // Set up every seller (funded with exactly one plan's price) BEFORE any listing is sent, so the
    // requests below hit the API as close to simultaneously as possible.
    const sellers: { headers: Record<string, string>; before: number }[] = [];
    for (let i = 0; i < CONCURRENT_SELLERS; i++) {
      const headers = await registerThrowawaySeller(request);
      await fundWallet(request, headers, plan.price);
      sellers.push({ headers, before: await balanceOf(request, headers) });
    }
    for (const s of sellers) expect(s.before, 'each seller starts with exactly the plan price').toBe(plan.price);

    const results = await Promise.all(
      sellers.map((s, i) =>
        request.post(`${API_URL}/api/items`, {
          headers: s.headers,
          multipart: withPhotos({
            data: JSON.stringify({
              title: `Concurrent listing ${i}`,
              description: 'Created by item-creation-race.spec.ts to check concurrent slot assignment.',
              price: 100,
              category: 'Tech',
              condition: 'GOOD',
              subscriptionPlanId: plan.id,
            }),
          }),
          failOnStatusCode: false,
        }),
      ),
    );

    const outcomes: { status: number; slotId?: string }[] = [];
    for (const res of results) {
      const status = res.status();
      if (status === 201) {
        const { item } = await res.json();
        createdItemIds.push(item.id);
        outcomes.push({ status, slotId: item.slot?.slotId ?? item.slotId });
      } else {
        outcomes.push({ status });
      }
    }

    // (2) Never a conflict or a crash. With every slot taken the honest answer is 503.
    for (const o of outcomes) {
      expect([201, 503], `concurrent listing answered ${o.status}: only 201 (listed) or 503 (no slots left) are acceptable`).toContain(o.status);
    }

    // If not a single listing succeeded, the fleet was full and the race was never exercised.
    const listed = outcomes.filter((o) => o.status === 201);
    test.skip(listed.length === 0, 'no locker slots were free, so the race could not be exercised');

    // (1) No two listings share a slot.
    const slots = listed.map((o) => o.slotId);
    expect(new Set(slots).size, `every listing must get its own slot, got ${JSON.stringify(slots)}`).toBe(slots.length);

    // (3) Money moves if and only if a listing exists.
    for (let i = 0; i < sellers.length; i++) {
      const after = await balanceOf(request, sellers[i].headers);
      if (outcomes[i].status === 201) {
        expect(after, `seller ${i} got a listing and must be charged exactly once`).toBe(sellers[i].before - plan.price);
      } else {
        expect(after, `seller ${i} got NO listing and must not have been charged`).toBe(sellers[i].before);
      }
    }
  });
});
