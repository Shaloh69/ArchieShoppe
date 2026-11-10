import type { Page } from '@playwright/test';
import { loginAs } from '../../_visual-helpers';
import { shot, test } from '../_redesign';

/**
 * pages/admin-listing-id (Phase 5E E11.4, NEW admin page from the template): the listing review in every state, on frozen review
 * responses (the photos and the video are the harness's local files): a draft with photos, a video and its drop-off photo; a draft
 * not dropped off yet; an older listing with one photo; for sale; not approved (with the reason); with an open order; loading,
 * failed, not found; and the reject dialog refusing an empty reason. Admin's shell around it is its existing look.
 * Reference: design/references/pages/admin-listing-id/
 */

const PATH = '/api/items/admin/frame-listing/review';

const base = {
  item: {
    id: 'frame-listing',
    title: 'Casio fx-991ES Plus calculator',
    category: 'Tech',
    condition: 'GOOD',
    price: '450.00',
    description: 'Used for one semester of Engineering Math. All keys work; the solar panel still charges in a dim room. Comes with its slide cover.',
    imageUrl: '/harness/imagery/calculator-9x16.jpg',
    imageUrls: ['/harness/imagery/calculator-9x16.jpg', '/harness/imagery/jacket-3x4.jpg', '/harness/imagery/mug-white-1x1.jpg'],
    videoUrl: '/harness/imagery/turning-item.webm' as string | null,
    sellerId: 'frame-seller',
    status: 'DRAFT',
    slotId: 'S-03' as string | null,
    slot: { slotId: 'S-03', status: 'EMPTY' } as { slotId: string; status: string } | null,
    subscriptionPlan: { name: 'Two weeks', durationDays: 14, price: '60.00' },
    subscriptionEndsAt: '2026-11-18T02:00:00.000Z',
    stock: null as number | null,
    savedCount: 4,
    removedReason: null as string | null,
    removedAt: null as string | null,
    orders: [] as { id: string; status: string; quantity: number | null; createdAt: string }[],
    createdAt: '2026-11-04T02:00:00.000Z',
    updatedAt: '2026-11-04T02:00:00.000Z',
  },
  seller: {
    id: 'frame-seller',
    fullName: 'Juan Dela Cruz',
    email: 'juan@demo.uclm.edu.ph',
    createdAt: '2026-09-01T02:00:00.000Z',
    isVerified: true,
    deactivatedAt: null,
    rating: 4.7 as number | null,
    reviewCount: 6,
    listings: { DRAFT: 1, ACTIVE: 2, SOLD: 5 } as Record<string, number>,
    openPenalties: 0,
  },
  dropOff: { id: 'cap-drop', url: '/harness/photo-compare/dropoff-4x3.jpg', createdAt: '2026-11-04T03:10:00.000Z', classification: null } as null | Record<string, unknown>,
  history: [
    { action: 'ITEM_CREATED', at: '2026-11-04T02:00:00.000Z', actorId: 'frame-seller', metadata: { slotId: 'S-03' } },
    { action: 'ITEM_EDITED', at: '2026-11-04T02:30:00.000Z', actorId: 'frame-seller', metadata: { price: { from: 500, to: 450 } } },
  ] as { action: string; at: string; actorId: string; metadata: unknown }[],
};

type Review = typeof base;
const STATES: Record<string, () => Review> = {
  draft: () => base,
  'not-placed': () => ({ ...base, dropOff: null, item: { ...base.item, videoUrl: null } }),
  'one-photo': () => ({
    ...base,
    item: { ...base.item, imageUrls: ['/harness/imagery/calculator-9x16.jpg'], videoUrl: null },
    seller: { ...base.seller, rating: null, reviewCount: 0, listings: { DRAFT: 1 }, isVerified: false },
  }),
  active: () => ({
    ...base,
    item: { ...base.item, status: 'ACTIVE' },
    history: [...base.history, { action: 'ITEM_ACTIVATED', at: '2026-11-04T04:00:00.000Z', actorId: 'frame-admin', metadata: null }],
  }),
  removed: () => ({
    ...base,
    item: { ...base.item, status: 'REMOVED', slotId: null, slot: null, removedReason: 'The photos show a different calculator model.', removedAt: '2026-11-04T04:00:00.000Z' },
    history: [...base.history, { action: 'ITEM_REJECTED', at: '2026-11-04T04:00:00.000Z', actorId: 'frame-admin', metadata: { reason: 'The photos show a different calculator model.', from: 'DRAFT' } }],
  }),
  pending: () => ({
    ...base,
    item: { ...base.item, status: 'PENDING', orders: [{ id: 'frame-order', status: 'PENDING', quantity: 1, createdAt: '2026-11-04T06:00:00.000Z' }] },
  }),
};

async function openWith(page: Page, respond: 'loading' | 'error' | 'not-found' | Review) {
  await page.route((u) => u.pathname === PATH, async (route) => {
    if (respond === 'loading') return; // held: the skeleton stays up
    if (respond === 'error') return route.fulfill({ status: 500, json: { message: 'Internal server error' } });
    if (respond === 'not-found') return route.fulfill({ status: 404, json: { message: 'Item not found' } });
    return route.fulfill({ json: respond });
  });
  await loginAs(page, 'admin');
  await page.goto('/listings/frame-listing', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-listing-review]').waitFor();
  await page.waitForFunction(() => Array.from(document.images).every((i) => i.complete));
  await page.waitForFunction(() => Array.from(document.querySelectorAll('video')).every((v) => v.readyState >= 2));
}

for (const [name, make] of Object.entries(STATES)) {
  test(`listing review: ${name}`, { tag: '@pages/admin-listing-id' }, async ({ page }) => {
    await openWith(page, make());
    await page.locator(`[data-listing-review="${make().item.status}"]`).waitFor();
    await shot(page, `admin-listing-id-${name}`);
  });
}

for (const name of ['loading', 'error', 'not-found'] as const) {
  test(`listing review: ${name}`, { tag: '@pages/admin-listing-id' }, async ({ page }) => {
    await openWith(page, name);
    await page.locator(`[data-listing-review="${name === 'error' ? 'failed' : name}"]`).waitFor();
    await shot(page, `admin-listing-id-${name}`);
  });
}

test('listing review: the reject dialog', { tag: '@pages/admin-listing-id' }, async ({ page }) => {
  await openWith(page, base);
  await page.locator('[data-reject]').click();
  await page.locator('[data-reject-dialog]').getByRole('button', { name: 'Reject listing' }).click();
  await page.locator('[data-reject-dialog]').getByText('Tell the seller why in a sentence').waitFor();
  await shot(page, 'admin-listing-id-reject-dialog', { fullPage: false });
});
