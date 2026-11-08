import type { Page } from '@playwright/test';
import { loginAs } from '../../_visual-helpers';
import { shot, test } from '../_redesign';

/**
 * pages/admin-payment-proofs (Phase 5E E6.3, NEW admin page from the template): proofs to check (a top-up with a duplicate
 * reference, a penalty), accepted, rejected, penalties only, empty, no QR yet, loading, failed, and the accept, reject (with its
 * error) and QR (with its error) dialogs, at 390/768/1440 with the reduced-motion twin, on frozen API responses.
 * Reference: design/references/pages/admin-payment-proofs/
 */

test.describe.configure({ timeout: 90_000 });

const RECEIPT = '/harness/proofs/receipt.jpg';
const OPTIONS = {
  mode: 'MANUAL', channel: 'GCash', accountName: 'UniThrift Shop', accountNumber: '0917 555 4321', qrUrl: '/harness/proofs/qr.png',
  confirmWindow: 'within 24 hours', minAmount: 100, maxAmount: 10000,
};
const ana = { id: 'u-ana', fullName: 'Ana V.', email: 'anav@demo.uclm.edu.ph' };
const nico = { id: 'u-nico', fullName: 'Nico L.', email: 'nicol@demo.uclm.edu.ph' };
const proof = (id: string, extra: object) => ({
  id, userId: ana.id, kind: 'TOPUP', topUpId: 't-1', penaltyId: null, amount: '300.00', gcashReference: '1029384756123',
  proofUrl: RECEIPT, status: 'SUBMITTED', rejectReason: null, duplicateOfId: null, reviewedAt: null,
  createdAt: '2026-11-08T05:52:00.000Z', user: ana, topUp: { id: 't-1', reference: 'UT-BNFQE7', status: 'pending', amount: '300.00' },
  penalty: null, ...extra,
});
const PENALTY = proof('pf-2', {
  kind: 'PENALTY', topUpId: null, penaltyId: 'p-1', amount: '50.00', gcashReference: '5544332211009', user: nico, topUp: null,
  penalty: { id: 'p-1', kind: 'LOCKER_LEFT_OPEN', reason: 'Locker S-03 was left open after the drop-off', status: 'OPEN', amount: '50.00' },
});
const TO_CHECK = [proof('pf-1', { duplicateOfId: 'pf-0' }), PENALTY];
const ACCEPTED = [proof('pf-3', { status: 'ACCEPTED', reviewedAt: '2026-11-08T06:10:00.000Z' })];
const REJECTED = [proof('pf-4', { status: 'REJECTED', reviewedAt: '2026-11-08T06:12:00.000Z', rejectReason: 'The screenshot is cut off at the amount' })];
const counts = { SUBMITTED: 2, ACCEPTED: 1, REJECTED: 1 };

async function openWith(page: Page, query: string, respond: 'loading' | 'error' | object[], state: string, options: object = OPTIONS) {
  await page.route((u) => u.pathname === '/api/payments/proofs', async (r) => {
    if (respond === 'loading') return;
    if (respond === 'error') return r.fulfill({ status: 500, json: { message: 'Internal server error' } });
    return r.fulfill({ json: { total: respond.length, page: 1, limit: 50, counts, proofs: respond } });
  });
  await page.route((u) => u.pathname === '/api/payments/options', (r) => r.fulfill({ json: options }));
  await loginAs(page, 'admin');
  await page.goto(`/payment-proofs${query}`, { waitUntil: 'load', timeout: 60_000 });
  await page.locator(`[data-proofs="${state}"]`).waitFor({ timeout: 30_000 });
  // The receipt and QR images are part of the picture: wait until they are drawn.
  await page.waitForFunction(() => Array.from(document.images).every((i) => i.complete && i.naturalWidth > 0));
}

for (const [name, query, respond, state] of [
  ['to-check', '', TO_CHECK, 'ready'],
  ['accepted', '?status=ACCEPTED', ACCEPTED, 'ready'],
  ['rejected', '?status=REJECTED', REJECTED, 'ready'],
  ['penalties', '?kind=PENALTY', [PENALTY], 'ready'],
  ['empty', '', [], 'ready'],
  ['loading', '', 'loading', 'loading'],
  ['error', '', 'error', 'failed'],
] as const) {
  test(`payment proofs: ${name}`, { tag: '@pages/admin-payment-proofs' }, async ({ page }) => {
    await openWith(page, query, respond as never, state);
    await shot(page, `admin-payment-proofs-${name}`);
  });
}

test('payment proofs: no QR yet', { tag: '@pages/admin-payment-proofs' }, async ({ page }) => {
  await openWith(page, '', [], 'ready', { ...OPTIONS, qrUrl: null, accountName: null });
  await shot(page, 'admin-payment-proofs-no-qr');
});

test('payment proofs: accept dialog', { tag: '@pages/admin-payment-proofs' }, async ({ page }) => {
  await openWith(page, '', TO_CHECK, 'ready');
  await page.locator('[data-proof="pf-1"] [data-proof-accept]').click();
  await page.locator('[data-proof-accept-dialog]').getByText('1029384756123', { exact: false }).waitFor();
  await shot(page, 'admin-payment-proofs-accept-dialog', { fullPage: false });
});

test('payment proofs: reject dialog error', { tag: '@pages/admin-payment-proofs' }, async ({ page }) => {
  await openWith(page, '', TO_CHECK, 'ready');
  await page.locator('[data-proof="pf-1"] [data-proof-reject]').click();
  const dialog = page.locator('[data-proof-reject-dialog]');
  await dialog.getByRole('button', { name: 'Reject' }).click();
  await dialog.getByText('Say why, so they can fix it.').waitFor();
  await shot(page, 'admin-payment-proofs-reject-dialog', { fullPage: false });
});

test('payment proofs: QR dialog error', { tag: '@pages/admin-payment-proofs' }, async ({ page }) => {
  await openWith(page, '', TO_CHECK, 'ready');
  await page.locator('[data-proofs-qr-change]').click();
  const dialog = page.locator('[data-proofs-qr-dialog]');
  await dialog.getByRole('button', { name: 'Save' }).click();
  await dialog.getByText('Choose a QR image, or change the name or number.').waitFor();
  await shot(page, 'admin-payment-proofs-qr-dialog', { fullPage: false });
});
