import type { Page } from '@playwright/test';
import { loginAs } from '../../_visual-helpers';
import { shotTop as shot, test, accountLoaded } from '../_redesign';

/**
 * pages/shop-penalties (Phase 5E E3.3, NEW, from the template): signed out, loading, failed, nothing owed, owed (with the banner
 * under the nav), on hold (not asked / asked for a review), paid and waived history, and the pay dialog, at every shop viewport
 * with the reduced-motion twin, on frozen API responses. Reference: design/references/pages/shop-penalties/
 */

test.describe.configure({ timeout: 90_000 });

const PENALTIES = process.env.PENALTIES_PATH ?? '/harness/pages/shop-penalties';

const pen = (id: string, kind: string, amount: string, status: string, reason: string, extra: object = {}) => ({
  id,
  kind,
  amount,
  status,
  reason,
  createdAt: '2026-11-05T03:00:00.000Z',
  paidAt: null,
  waivedAt: null,
  ...extra,
});
const OWED = [pen('p-1', 'LOCKER_LEFT_OPEN', '30.00', 'OPEN', 'Locker S-04 was left open after a pickup')];
const HISTORY = [
  pen('p-2', 'WRONG_ITEM_RETURN', '50.00', 'PAID', 'A different jersey came back', { paidAt: '2026-10-21T04:00:00.000Z' }),
  pen('p-3', 'ADMIN_ISSUED', '20.00', 'WAIVED', 'Late drop-off', { waivedAt: '2026-10-28T06:00:00.000Z' }),
];
const mine = (penalties: object[], owed: number, restricted = false, reviewRequestedAt: string | null = null) => ({
  penalties,
  owed,
  restricted,
  restrictedSince: restricted ? '2026-11-05T03:00:00.000Z' : null,
  reviewRequestedAt,
});

async function serve(page: Page, body: 'loading' | 'error' | object) {
  await page.route((u) => u.pathname === '/api/auth/me', async (route) => {
    const res = await route.fetch();
    const json = await res.json();
    json.user.walletBalance = '1000.00';
    await route.fulfill({ response: res, json });
  });
  await page.route((u) => u.pathname === '/api/penalties/mine', async (r) => {
    if (body === 'loading') return;
    if (body === 'error') return r.fulfill({ status: 500, json: { message: 'Internal server error' } });
    return r.fulfill({ json: body });
  });
}

async function open(page: Page, state: string) {
  await page.goto(PENALTIES, { waitUntil: 'load', timeout: 60_000 });
  await accountLoaded(page); // the marker reads "loading" before sign-in too (_redesign.ts)
  await page.locator(`[data-penalties-ready="${state}"]`).waitFor({ timeout: 30_000 });
}

test('penalties signed out', { tag: '@pages/shop-penalties' }, async ({ page }) => {
  await open(page, 'signed-out');
  await shot(page, 'shop-penalties-signed-out');
});

for (const [name, body, state] of [
  ['none', mine(HISTORY, 0), 'ready'],
  ['owed', mine([...OWED, ...HISTORY], 30), 'ready'],
  ['hold', mine([...OWED, ...HISTORY], 30, true), 'ready'],
  ['hold-asked', mine([...OWED, ...HISTORY], 30, true, '2026-11-05T09:30:00.000Z'), 'ready'],
  ['loading', 'loading', 'loading'],
  ['error', 'error', 'failed'],
] as const) {
  test(`penalties ${name}`, { tag: '@pages/shop-penalties' }, async ({ page }) => {
    await loginAs(page, 'sales');
    await serve(page, body as never);
    await open(page, state);
    // The nav's wallet comes from /api/auth/me (frozen above): wait for it, so no state is captured mid-load (a loading
    // capture once landed before it, 2026-11-08).
    await page.getByText('₱1,000.00').first().waitFor();
    if (name === 'owed' || name === 'hold' || name === 'hold-asked') await page.locator('[data-hold-banner]').waitFor();
    await shot(page, `shop-penalties-${name}`);
  });
}

test('penalties pay dialog', { tag: '@pages/shop-penalties' }, async ({ page }) => {
  await loginAs(page, 'sales');
  await serve(page, mine([...OWED, ...HISTORY], 30));
  await open(page, 'ready');
  await page.locator('[data-penalty="p-1"] [data-penalty-pay]').click();
  await page.locator('[data-penalties-pay-dialog]').waitFor();
  await shot(page, 'shop-penalties-pay-dialog', { fullPage: false });
});

// Phase 5E E11.17: Dispute beside Pay (in "owed" above), the dispute dialog with its error, the waiting line, and the admin's answer.
const DISPUTED = [pen('p-1', 'LOCKER_LEFT_OPEN', '30.00', 'OPEN', 'Locker S-04 was left open after a pickup', { disputedAt: '2026-11-05T09:00:00.000Z', disputeText: 'I closed the door; the camera shows it shut' })];
const UPHELD = [{ ...DISPUTED[0], disputeDecision: 'UPHELD', disputeNote: 'The recording shows it open for ten minutes' }];

test('penalties dispute dialog', { tag: '@pages/shop-penalties' }, async ({ page }) => {
  await loginAs(page, 'sales');
  await serve(page, mine([...OWED, ...HISTORY], 30));
  await open(page, 'ready');
  await page.locator('[data-penalty="p-1"] [data-penalty-dispute-open]').click();
  const dialog = page.locator('[data-penalty-dispute-dialog]');
  await dialog.getByRole('button', { name: 'Send' }).click();
  await dialog.getByText('Tell us your side (at least 10 characters).').waitFor();
  await shot(page, 'shop-penalties-dispute-dialog', { fullPage: false });
});

for (const [name, rows] of [['disputed', DISPUTED], ['dispute-upheld', UPHELD]] as const) {
  test(`penalties ${name}`, { tag: '@pages/shop-penalties' }, async ({ page }) => {
    await loginAs(page, 'sales');
    await serve(page, mine([...rows, ...HISTORY], 30));
    await open(page, 'ready');
    await page.getByText('₱1,000.00').first().waitFor();
    await page.locator('[data-hold-banner]').waitFor();
    await page.locator('[data-penalty-dispute]').waitFor();
    await shot(page, `shop-penalties-${name}`);
  });
}
