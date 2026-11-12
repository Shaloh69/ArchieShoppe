import type { Page } from '@playwright/test';
import { loginAs } from '../../_visual-helpers';
import { shot, test } from '../_redesign';

/**
 * pages/admin-order-id (Phase 5E E11.7b, NEW admin page from the template): ready (refund, problem report, events), ready without
 * a refund, loading, failed and not found, at 390/768/1440 with the reduced-motion twin, on frozen API responses.
 * Reference: design/references/pages/admin-order-id/
 */

test.describe.configure({ timeout: 90_000 });

const buyer = { id: 'u-ana', fullName: 'Ana V.', email: 'anav@demo.uclm.edu.ph' };
const seller = { id: 'u-nico', fullName: 'Nico L.', email: 'nicol@demo.uclm.edu.ph' };
const DETAIL = (withRefund: boolean) => ({
  order: {
    id: 'o-1', status: withRefund ? 'REFUND_REQUESTED' : 'HELD', amount: '150.00', quantity: 1, slotId: 'S-03',
    holdEndsAt: '2026-11-11T02:00:00.000Z', pickedUpAt: '2026-11-10T02:00:00.000Z', createdAt: '2026-11-09T05:00:00.000Z', updatedAt: '2026-11-10T02:00:00.000Z',
    buyer, seller, item: { id: 'i-1', title: 'Canvas tote bag', price: '135.00', imageUrl: null, status: 'SOLD' },
    events: [
      { id: 'e1', event: 'ORDER_CREATED', actor: 'BUYER', metadata: null, createdAt: '2026-11-09T05:00:00.000Z' },
      { id: 'e2', event: 'PICKED_UP', actor: 'BUYER', metadata: null, createdAt: '2026-11-10T02:00:00.000Z' },
      ...(withRefund ? [{ id: 'e3', event: 'REFUND_REQUESTED', actor: 'BUYER', metadata: null, createdAt: '2026-11-10T03:00:00.000Z' }] : []),
    ],
    refund: withRefund ? { id: 'rf-1', status: 'REQUESTED', policy: 'FULL', buyerRefundAmount: '150.00', sellerFeeAmount: '0.00', reason: 'The strap was torn, not as photographed', requestedAt: '2026-11-10T03:00:00.000Z', processedAt: null } : null,
    review: null,
  },
  problemReports: withRefund ? [{ id: 'r-1', side: 'SELLER', reason: 'DID_NOT_SHOW', status: 'OPEN', createdAt: '2026-11-10T04:00:00.000Z' }] : [],
  openings: 3,
});

async function openWith(page: Page, respond: 'loading' | 'error' | 'notfound' | object, state: string) {
  await page.route((u) => u.pathname === '/api/orders/admin/o-1/detail', async (r) => {
    if (respond === 'loading') return;
    if (respond === 'error') return r.fulfill({ status: 500, json: { message: 'Internal server error' } });
    if (respond === 'notfound') return r.fulfill({ status: 404, json: { message: 'Order not found' } });
    return r.fulfill({ json: respond });
  });
  await loginAs(page, 'admin');
  await page.goto('/orders/o-1', { waitUntil: 'load', timeout: 60_000 });
  await page.locator(`[data-order-detail="${state}"]`).waitFor({ timeout: 30_000 });
}

for (const [name, respond, state] of [
  ['refund', DETAIL(true), 'ready'],
  ['held', DETAIL(false), 'ready'],
  ['loading', 'loading', 'loading'],
  ['error', 'error', 'failed'],
  ['notfound', 'notfound', 'failed'],
] as const) {
  test(`order-id: ${name}`, { tag: '@pages/admin-order-id' }, async ({ page }) => {
    await openWith(page, respond as never, state);
    await shot(page, `admin-order-id-${name}`);
  });
}
