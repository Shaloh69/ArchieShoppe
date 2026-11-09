import type { Page } from '@playwright/test';
import { loginAs } from '../../_visual-helpers';
import { shot, test } from '../_redesign';

/**
 * pages/admin-refund-id (Phase 5E E1.3, NEW admin page from the template): the Return review in every state, on frozen review
 * responses (the photos are the harness's local files): returned with a photo and a comparison, waiting for the return,
 * returned without a photo, denied with a reason, closed automatically, loading, failed, not found. Admin's shell around it
 * is its existing look.
 * Reference: design/references/pages/admin-refund-id/
 */

const PATH = '/api/refunds/frame-refund/review';

const base = {
  refund: {
    id: 'frame-refund',
    status: 'PROCESSING',
    policy: 'FULL',
    amount: '472.50',
    buyerRefundAmount: '472.50',
    sellerFeeAmount: '0.00',
    adminNotes: null as string | null,
    requestedAt: '2026-11-04T08:00:00.000Z',
    processedAt: null as string | null,
    returnDeadline: '2026-11-05T08:00:00.000Z',
    windowHours: 24,
    // Phase 5E E11.1: the buyer's claim.
    reason: 'The calculator in the box is an fx-82, not the fx-991ES in the photos, and the cover is cracked.' as string | null,
    reasonKind: 'WRONG_ITEM' as string | null,
  },
  evidence: [
    { id: 'ev-1', kind: 'PHOTO', url: '/harness/photo-compare/other-4x3.jpg', mimeType: 'image/jpeg', createdAt: '2026-11-04T08:02:00.000Z' },
    { id: 'ev-2', kind: 'VIDEO', url: '/harness/openings/locker-clip.webm', mimeType: 'video/webm', createdAt: '2026-11-04T08:03:00.000Z' },
  ] as { id: string; kind: string; url: string; mimeType: string; createdAt: string }[],
  order: { id: 'frame-order', status: 'REFUND_REQUESTED', slotId: 'S-03', amount: '472.50', createdAt: '2026-11-04T06:00:00.000Z' },
  item: { id: 'frame-item', title: 'Casio fx-991ES Plus calculator', imageUrl: null, price: '450.00', condition: 'GOOD' },
  buyer: { id: 'frame-buyer', fullName: 'Maria Santos', email: 'maria@demo.uclm.edu.ph' },
  seller: { id: 'frame-seller', fullName: 'Juan Dela Cruz', email: 'juan@demo.uclm.edu.ph' },
  dropOffPhoto: { id: 'cap-drop', url: '/harness/photo-compare/dropoff-4x3.jpg', createdAt: '2026-11-04T02:10:00.000Z' },
  returnPhotos: [
    {
      id: 'cap-ret',
      url: '/harness/photo-compare/other-4x3.jpg',
      createdAt: '2026-11-04T15:20:00.000Z',
      comparison: { decision: 'REJECTED', confidence: 23.8, message: 'Items do not match' },
    },
  ],
  comparison: { decision: 'REJECTED', confidence: 23.8, message: 'Items do not match' },
  returned: { at: '2026-11-04T15:20:00.000Z', actor: 'KIOSK', photo: true, captureId: 'cap-ret' } as null | Record<string, unknown>,
  events: [
    { event: 'ORDER_CREATED', actor: 'frame-buyer', at: '2026-11-04T06:00:00.000Z' },
    { event: 'ITEM_RETURNED', actor: 'KIOSK', at: '2026-11-04T15:20:00.000Z' },
  ],
  opening: null,
};

type Review = typeof base;
const STATES: Record<string, () => Review> = {
  returned: () => base,
  waiting: () => ({
    ...base,
    refund: { ...base.refund, status: 'REQUESTED' },
    returnPhotos: [],
    comparison: null as unknown as Review['comparison'],
    returned: null,
    events: [base.events[0]],
  }),
  'no-photo': () => ({
    ...base,
    returnPhotos: [],
    comparison: null as unknown as Review['comparison'],
    returned: { ...base.returned, photo: false, captureId: null },
  }),
  denied: () => ({
    ...base,
    refund: { ...base.refund, status: 'DENIED', adminNotes: 'A different calculator came back', processedAt: '2026-11-04T17:05:00.000Z' },
    order: { ...base.order, status: 'COMPLETED' },
    events: [...base.events, { event: 'ORDER_COMPLETED', actor: 'frame-admin', at: '2026-11-04T17:05:01.000Z' }],
  }),
  // A refund asked before reasons were kept (no audit row to backfill from), with nothing sent.
  'no-claim': () => ({ ...base, refund: { ...base.refund, reason: null, reasonKind: null }, evidence: [] }),
  expired: () => ({
    ...base,
    refund: { ...base.refund, status: 'DENIED', adminNotes: 'Not returned in time', processedAt: '2026-11-05T08:05:00.000Z' },
    order: { ...base.order, status: 'COMPLETED' },
    returnPhotos: [],
    comparison: null as unknown as Review['comparison'],
    returned: null,
    events: [
      base.events[0],
      { event: 'RETURN_EXPIRED', actor: 'SYSTEM', at: '2026-11-05T08:05:00.000Z' },
      { event: 'ORDER_COMPLETED', actor: 'SYSTEM', at: '2026-11-05T08:05:01.000Z' },
    ],
  }),
};

async function openWith(page: Page, respond: 'loading' | 'error' | 'not-found' | Review) {
  await page.route((u) => u.pathname === PATH, async (route) => {
    if (respond === 'loading') return; // held: the skeleton stays up
    if (respond === 'error') return route.fulfill({ status: 500, json: { message: 'Internal server error' } });
    if (respond === 'not-found') return route.fulfill({ status: 404, json: { message: 'Refund not found' } });
    return route.fulfill({ json: respond });
  });
  await loginAs(page, 'admin');
  await page.goto('/refunds/frame-refund', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-refund-review]').waitFor();
  await page.waitForFunction(() => Array.from(document.images).every((i) => i.complete));
  // Every clip (the buyer's video) decoded and parked on its first frame.
  await page.waitForFunction(() => Array.from(document.querySelectorAll('video')).every((v) => v.readyState >= 2));
}

for (const [name, make] of Object.entries(STATES)) {
  test(`refund review: ${name}`, { tag: '@pages/admin-refund-id' }, async ({ page }) => {
    await openWith(page, make());
    await page.locator(`[data-refund-review="${make().refund.status}"]`).waitFor();
    await shot(page, `admin-refund-id-${name}`);
  });
}

for (const name of ['loading', 'error', 'not-found'] as const) {
  test(`refund review: ${name}`, { tag: '@pages/admin-refund-id' }, async ({ page }) => {
    await openWith(page, name);
    await page.locator(`[data-refund-review="${name === 'error' ? 'failed' : name}"]`).waitFor();
    await shot(page, `admin-refund-id-${name}`);
  });
}

test('refund review: the deny dialog', { tag: '@pages/admin-refund-id' }, async ({ page }) => {
  await openWith(page, base);
  await page.locator('[data-deny]').click();
  await page.locator('[data-deny-dialog]').getByRole('button', { name: 'Deny refund' }).click();
  await page.locator('[data-deny-dialog]').getByText('Say why in a few words').waitFor();
  await shot(page, 'admin-refund-id-deny-dialog', { fullPage: false });
});
