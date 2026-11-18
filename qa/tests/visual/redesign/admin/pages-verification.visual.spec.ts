import type { Page } from '@playwright/test';
import { loginAs } from '../../_visual-helpers';
import { shot, test } from '../_redesign';

/**
 * pages/admin-verification (Phase 5E E11.5, NEW admin page from the template; rebuilt 2026-11-18 as a review desk): the queue
 * with the first student open, the second (deactivated) student open, the card zoomed in and turned a quarter, approved,
 * refused, empty, loading, failed, a photo that is no longer stored, and the approve and refuse (with its error) dialogs, at 390/768/1440 with the reduced-motion twin, on frozen API responses. The photo is a synthetic card
 * (client/admin/public/harness/verification/student-id.png), never a real ID.
 * Reference: design/references/pages/admin-verification/
 */

test.describe.configure({ timeout: 90_000 });

const CARD = '/harness/verification/student-id.png';
const user = (id: string, fullName: string, email: string, extra: object = {}) => ({
  id, fullName, email, role: 'BUYER', isVerified: false, createdAt: '2026-09-02T01:00:00.000Z', deactivated: false, listings: 0, orders: 2, ...extra,
});
const row = (id: string, u: object, extra: object = {}) => ({
  id, status: 'PENDING', reason: null, createdAt: '2026-11-08T05:52:00.000Z', decidedAt: null, decidedBy: null,
  photoUrl: `/api/verification/${id}/photo`, user: u, ...extra,
});
const ANA = user('u-ana', 'Ana V.', 'anav@demo.uclm.edu.ph');
const NICO = user('u-nico', 'Nico L.', 'nicol@demo.uclm.edu.ph', { role: 'SELLER', listings: 3, orders: 1, deactivated: true });
const TO_CHECK = [row('vr-1', ANA), row('vr-2', NICO, { createdAt: '2026-11-08T07:15:00.000Z' })];
const APPROVED = [row('vr-3', { ...ANA, isVerified: true }, { status: 'APPROVED', decidedAt: '2026-11-08T06:10:00.000Z', decidedBy: 'UniThrift Admin' })];
const REFUSED = [
  row('vr-4', NICO, { status: 'REFUSED', decidedAt: '2026-11-08T06:12:00.000Z', decidedBy: 'UniThrift Admin', reason: 'The photo is blurred: the name and ID number cannot be read.' }),
];

async function openWith(page: Page, query: string, respond: 'loading' | 'error' | object[], state: string, photo: 'ok' | 'gone' = 'ok') {
  await page.route((u) => u.pathname === '/api/verification/admin', async (r) => {
    if (respond === 'loading') return;
    if (respond === 'error') return r.fulfill({ status: 500, json: { message: 'Internal server error' } });
    return r.fulfill({ json: { total: respond.length, page: 1, requests: respond } });
  });
  await page.route((u) => /^\/api\/verification\/[^/]+\/photo$/.test(u.pathname), async (r) => {
    if (photo === 'gone') return r.fulfill({ status: 404, json: { message: 'The photo is no longer stored' } });
    return r.fulfill({ path: `client/admin/public${CARD}`, contentType: 'image/png' });
  });
  await loginAs(page, 'admin');
  await page.goto(`/verification${query}`, { waitUntil: 'load', timeout: 60_000 });
  await page.locator(`[data-verification="${state}"]`).waitFor({ timeout: 30_000 });
  if (state === 'ready' && Array.isArray(respond) && respond.length) {
    // The open request's private photo loads after the list: wait until the stage has answered and the image is drawn.
    await page.waitForFunction(() => document.querySelectorAll('[data-verify-photo="loading"]').length === 0);
    await page.waitForFunction(() => Array.from(document.images).every((i) => i.complete && i.naturalWidth > 0));
  }
}

for (const [name, query, respond, state] of [
  ['to-check', '', TO_CHECK, 'ready'],
  ['second-open', '?id=vr-2', TO_CHECK, 'ready'],
  ['approved', '?status=APPROVED', APPROVED, 'ready'],
  ['refused', '?status=REFUSED', REFUSED, 'ready'],
  ['empty', '', [], 'ready'],
  ['loading', '', 'loading', 'loading'],
  ['error', '', 'error', 'failed'],
] as const) {
  test(`verification: ${name}`, { tag: '@pages/admin-verification' }, async ({ page }) => {
    await openWith(page, query, respond as never, state);
    await shot(page, `admin-verification-${name}`);
  });
}

test('verification: zoomed in', { tag: '@pages/admin-verification' }, async ({ page }) => {
  await openWith(page, '', TO_CHECK, 'ready');
  await page.locator('[data-verify-zoom]').click();
  await page.locator('[data-verify-photo="ready"][data-zoom="in"]').waitFor();
  await shot(page, 'admin-verification-zoomed');
});

test('verification: turned a quarter', { tag: '@pages/admin-verification' }, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openWith(page, '', TO_CHECK, 'ready');
  await page.locator('[data-verify-rotate]').click();
  await page.waitForFunction(() => (document.querySelector('[data-verify-photo] img') as HTMLElement | null)?.style.transform.includes('rotate(90deg)'));
  await shot(page, 'admin-verification-rotated');
});

test('verification: photo no longer stored', { tag: '@pages/admin-verification' }, async ({ page }) => {
  await openWith(page, '', [TO_CHECK[0]], 'ready', 'gone');
  await page.locator('[data-verify-photo="failed"]').waitFor();
  await shot(page, 'admin-verification-photo-gone');
});

test('verification: approve dialog', { tag: '@pages/admin-verification' }, async ({ page }) => {
  await openWith(page, '', TO_CHECK, 'ready');
  await page.locator('[data-verify="vr-1"] [data-verify-approve]').click();
  await page.locator('[data-verify-approve-dialog]').getByText('UCLM student ID', { exact: false }).waitFor();
  await shot(page, 'admin-verification-approve-dialog', { fullPage: false });
});

test('verification: refuse dialog error', { tag: '@pages/admin-verification' }, async ({ page }) => {
  await openWith(page, '', TO_CHECK, 'ready');
  await page.locator('[data-verify="vr-1"] [data-verify-refuse]').click();
  const dialog = page.locator('[data-verify-refuse-dialog]');
  await dialog.getByRole('button', { name: 'Refuse' }).click();
  await dialog.getByText('Say what to fix, in at least 10 characters.').waitFor();
  await shot(page, 'admin-verification-refuse-dialog', { fullPage: false });
});
