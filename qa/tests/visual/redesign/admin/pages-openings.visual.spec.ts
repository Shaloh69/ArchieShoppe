import type { Page } from '@playwright/test';
import { loginAs } from '../../_visual-helpers';
import { shot, test } from '../_redesign';

/**
 * pages/admin-openings (Phase 5E E4.4, NEW admin page from the template): to review (a recorded opening with its clip, recording
 * now, not recorded, a failed recording), reviewed (closed properly / left open with the penalty), a locker filter, empty,
 * loading, failed, and the left-open dialog with its error, at 390/768/1440 with the reduced-motion twin, on frozen API
 * responses. The clip is a real WebM (the harness fixture), shown at its first frame. Reference: design/references/pages/admin-openings/
 */

test.describe.configure({ timeout: 90_000 });

const seller = { id: 'u-nico', fullName: 'Nico L.', email: 'nicol@demo.uclm.edu.ph' };
const buyer = { id: 'u-ana', fullName: 'Ana V.', email: 'anav@demo.uclm.edu.ph' };
const o = (id: string, slotId: string, role: string, extra: object = {}) => ({
  id,
  slotId,
  role,
  userId: seller.id,
  orderId: null,
  itemId: 'i-1',
  delivered: true,
  unlockedAt: '2026-11-05T03:00:00.000Z',
  recordingStatus: 'UNAVAILABLE',
  recordingStartedAt: null,
  recordingEndedAt: null,
  recordingUrl: null,
  recordingSeconds: null,
  recordingError: 'No camera is assigned to this locker',
  closedConfirmed: null,
  reviewedAt: null,
  reviewNote: null,
  penaltyId: null,
  user: seller,
  item: { id: 'i-1', title: 'Casio fx-991ES Plus calculator' },
  order: null,
  ...extra,
});
const PENDING = [
  o('o-1', 'S-03', 'SELLER', { recordingStatus: 'DONE', recordingUrl: '/harness/openings/locker-clip.webm', recordingSeconds: 194, recordingError: null }),
  o('o-2', 'S-03', 'BUYER', { user: buyer, recordingStatus: 'RECORDING', recordingError: null, unlockedAt: '2026-11-05T05:10:00.000Z' }),
  o('o-3', 'S-05', 'RETURN', { user: buyer }),
  o('o-4', 'S-02', 'ADMIN', { user: null, userId: null, item: null, recordingStatus: 'FAILED', recordingError: 'Camera 2 stopped sending frames' }),
];
const DONE = [
  o('o-5', 'S-03', 'SELLER', { closedConfirmed: true, reviewedAt: '2026-11-05T06:00:00.000Z' }),
  o('o-6', 'S-05', 'BUYER', { user: buyer, closedConfirmed: false, reviewedAt: '2026-11-05T06:05:00.000Z', reviewNote: 'Door stayed open after pickup', penaltyId: 'p-1' }),
];

async function openWith(page: Page, query: string, respond: 'loading' | 'error' | object[], state: string) {
  await page.route((u) => u.pathname === '/api/openings/admin', async (r) => {
    if (respond === 'loading') return;
    if (respond === 'error') return r.fulfill({ status: 500, json: { message: 'Internal server error' } });
    return r.fulfill({ json: { total: respond.length, openings: respond } });
  });
  await loginAs(page, 'admin');
  await page.goto(`/openings${query}`, { waitUntil: 'load', timeout: 60_000 });
  await page.locator(`[data-openings="${state}"]`).waitFor({ timeout: 30_000 });
  // Every clip decoded and parked on its first frame.
  await page.waitForFunction(() => Array.from(document.querySelectorAll('video')).every((v) => v.readyState >= 2));
}

for (const [name, query, respond, state] of [
  ['to-review', '', PENDING, 'ready'],
  ['reviewed', '?review=done', DONE, 'ready'],
  ['locker', '?review=all&slotId=S-03', [...PENDING, ...DONE].filter((x) => x.slotId === 'S-03'), 'ready'],
  ['empty', '', [], 'ready'],
  ['loading', '', 'loading', 'loading'],
  ['error', '', 'error', 'failed'],
] as const) {
  test(`openings: ${name}`, { tag: '@pages/admin-openings' }, async ({ page }) => {
    await openWith(page, query, respond as never, state);
    await shot(page, `admin-openings-${name}`);
  });
}

test('openings: left-open dialog', { tag: '@pages/admin-openings' }, async ({ page }) => {
  await openWith(page, '', PENDING, 'ready');
  await page.locator('[data-opening="o-3"] [data-opening-left-open]').click();
  await page.locator('[data-opening-left-open-dialog]').getByRole('button', { name: 'Mark left open' }).click();
  await page.locator('[data-opening-left-open-dialog]').getByText('Say what the recording shows').waitFor();
  await shot(page, 'admin-openings-left-open-dialog', { fullPage: false });
});
