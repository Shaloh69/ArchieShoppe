import type { Page } from '@playwright/test';
import { loginAs } from '../../_visual-helpers';
import { shot, test } from '../_redesign';

/**
 * pages/admin-problem-reports (Phase 5E E11.16/E11.18, NEW admin page from the template): reports to decide (order, listing, user;
 * with photos), decided, empty, loading, failed, and the decide dialog (dismiss, and acting with the penalty form) at 390/768/1440
 * with the reduced-motion twin, on frozen API responses. Reference: design/references/pages/admin-problem-reports/
 */

test.describe.configure({ timeout: 90_000 });

const buyer = { id: 'u-ana', fullName: 'Ana V.', email: 'anav@demo.uclm.edu.ph' };
const seller = { id: 'u-nico', fullName: 'Nico L.', email: 'nicol@demo.uclm.edu.ph' };
const row = (id: string, extra: object = {}) => ({
  id,
  target: 'ORDER',
  side: 'BUYER',
  reason: 'WRONG_OR_DAMAGED_ITEM',
  text: 'The strap on the bag was torn when I opened the locker, it was not like the photos.',
  status: 'OPEN',
  orderId: 'o-1',
  itemId: null,
  targetUserId: null,
  reporter: buyer,
  mediaCount: 2,
  decision: null,
  decidedAt: null,
  createdAt: '2026-11-10T03:00:00.000Z',
  ...extra,
});
const OPEN = [
  row('r-1'),
  row('r-2', { target: 'LISTING', side: null, reason: 'FAKE_LISTING', text: 'The photos are copied from another shop online.', orderId: null, itemId: 'i-9', mediaCount: 0 }),
  row('r-3', { target: 'ORDER', side: 'SELLER', reason: 'DID_NOT_SHOW', text: 'The buyer never came for it and the locker is blocked.', reporter: seller, mediaCount: 1 }),
];
const DONE = [row('r-4', { status: 'ACTIONED', decision: 'The clip matches the report: refunded and charged', decidedAt: '2026-11-11T07:00:00.000Z' })];
const DETAIL = {
  report: { ...row('r-1'), actions: null, media: [{ id: 'm-1', kind: 'PHOTO', url: '/media/none.jpg', mimeType: 'image/jpeg' }] },
  order: {
    id: 'o-1', status: 'HELD', amount: '150.00', quantity: 1, slotId: 'S-03', pickedUpAt: '2026-11-10T02:00:00.000Z', holdEndsAt: '2026-11-11T02:00:00.000Z',
    buyer, seller, item: { id: 'i-1', title: 'Canvas tote bag', status: 'SOLD', imageUrl: null },
  },
  item: null,
  target: null,
  openings: [
    { id: 'o-a', slotId: 'S-03', role: 'SELLER', userId: seller.id, unlockedAt: '2026-11-09T09:30:00.000Z', recordingStatus: 'DONE', recordingUrl: '/media/recordings/x.webm' },
    { id: 'o-b', slotId: 'S-03', role: 'BUYER', userId: buyer.id, unlockedAt: '2026-11-10T02:00:00.000Z', recordingStatus: 'UNAVAILABLE', recordingUrl: null },
  ],
  otherReports: 1,
  penaltiesOnTarget: 0,
};

async function openWith(page: Page, query: string, respond: 'loading' | 'error' | object[], state: string) {
  await page.route((u) => u.pathname === '/api/problem-reports', async (r) => {
    if (respond === 'loading') return;
    if (respond === 'error') return r.fulfill({ status: 500, json: { message: 'Internal server error' } });
    return r.fulfill({ json: { total: respond.length, open: 3, reports: respond } });
  });
  await page.route((u) => u.pathname === '/api/problem-reports/r-1', (r) => r.fulfill({ json: DETAIL }));
  await page.route((u) => u.pathname === '/media/none.jpg', (r) => r.fulfill({ status: 200, contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96"><rect width="96" height="96" fill="#d9c9b0"/></svg>' }));
  await loginAs(page, 'admin');
  await page.goto(`/problem-reports${query}`, { waitUntil: 'load', timeout: 60_000 });
  await page.locator(`[data-problem-reports="${state}"]`).waitFor({ timeout: 30_000 });
}

for (const [name, query, respond, state] of [
  ['open', '', OPEN, 'ready'],
  ['decided', '?status=done', DONE, 'ready'],
  ['empty', '', [], 'ready'],
  ['loading', '', 'loading', 'loading'],
  ['error', '', 'error', 'failed'],
] as const) {
  test(`problem-reports: ${name}`, { tag: '@pages/admin-problem-reports' }, async ({ page }) => {
    await openWith(page, query, respond as never, state);
    await shot(page, `admin-problem-reports-${name}`);
  });
}

test('problem-reports: decide dialog', { tag: '@pages/admin-problem-reports' }, async ({ page }) => {
  await openWith(page, '', OPEN, 'ready');
  await page.locator('[data-report="r-1"] [data-report-decide]').click();
  const dialog = page.locator('[data-problem-decide-dialog]');
  await dialog.locator('[data-detail-order]').waitFor();
  await dialog.getByRole('button', { name: 'Decide' }).click();
  await dialog.getByText('Say how you decided').waitFor();
  await shot(page, 'admin-problem-reports-dialog', { fullPage: false });
});

test('problem-reports: decide dialog acting with a penalty', { tag: '@pages/admin-problem-reports' }, async ({ page }) => {
  await openWith(page, '', OPEN, 'ready');
  await page.locator('[data-report="r-1"] [data-report-decide]').click();
  const dialog = page.locator('[data-problem-decide-dialog]');
  await dialog.locator('[data-detail-order]').waitFor();
  await dialog.locator('[data-problem-outcome]').getByText('Act on it').click();
  await dialog.locator('[data-action="refund"]').check();
  await dialog.locator('[data-action="penalty"]').check();
  await dialog.locator('[data-problem-penalty]').waitFor();
  await shot(page, 'admin-problem-reports-dialog-act', { fullPage: false });
});
