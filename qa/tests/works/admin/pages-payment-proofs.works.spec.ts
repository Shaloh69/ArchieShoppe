import { db, expect, loginUI, test } from '../_works';

/**
 * pages/admin-payment-proofs works check (design/references/pages/admin-payment-proofs/NOTES.md), Phase 5E E6.3, against the real
 * local API and DB: a payer's top-up proof is listed; reject needs a reason, then the proof is REJECTED with it and the top-up still
 * pending; the payer resubmits; Accept credits the wallet once; a penalty proof accepted marks the penalty PAID via GCASH; the QR
 * dialog uploads a QR the options then carry. Non-admins never reach the page.
 */

test.describe.configure({ mode: 'serial', timeout: 180_000 });

const ADMIN = { email: process.env.ADMIN_EMAIL ?? 'admin@unithrift.edu.ph', password: process.env.ADMIN_PASSWORD ?? 'AdminPassword123!' };
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==',
  'base64',
);
const shot = { name: 'receipt.png', mimeType: 'image/png', buffer: PNG };
const ref = () => `70${Date.now().toString().slice(-9)}${Math.floor(Math.random() * 90 + 10)}`;

test('a top-up proof: reject with a reason, resubmit, accept credits once', async ({ page, api, buyer, world }) => {
  const topUp = (await (await api.post('/api/wallet/top-up', { headers: buyer.headers, data: { amount: 30000 } })).json()).id as string;
  const first = (await (await api.post(`/api/payments/top-ups/${topUp}/proof`, { headers: buyer.headers, multipart: { gcashReference: ref(), proof: shot } })).json()).proof;

  await loginUI(page, ADMIN);
  await page.goto('/payment-proofs?kind=TOPUP', { waitUntil: 'load', timeout: 60_000 });
  await expect(page.locator('[data-proofs="ready"]')).toBeVisible({ timeout: 30_000 });
  const row = page.locator(`[data-proof="${first.id}"]`);
  await expect(row).toContainText(buyer.email);
  await expect(row.locator('[data-proof-reference]')).toHaveText(first.gcashReference);
  await expect(row.locator('[data-proof-amount]')).toHaveText('₱300.00');

  // Reject: the reason is required before anything is sent.
  await row.locator('[data-proof-reject]').click();
  const reject = page.locator('[data-proof-reject-dialog]');
  await reject.getByRole('button', { name: 'Reject' }).click();
  await expect(reject.getByText('Say why, so they can fix it.')).toBeVisible();
  expect((await db().paymentProof.findUniqueOrThrow({ where: { id: first.id } })).status).toBe('SUBMITTED');
  await reject.locator('textarea[name="reason"]').fill('The screenshot is cut off at the amount');
  await reject.getByRole('button', { name: 'Reject' }).click();
  await expect(reject).toBeHidden();
  await expect(row).toBeHidden();
  expect(await db().paymentProof.findUniqueOrThrow({ where: { id: first.id } })).toMatchObject({ status: 'REJECTED', rejectReason: 'The screenshot is cut off at the amount' });
  expect((await db().paymongoPayment.findUniqueOrThrow({ where: { id: topUp } })).status).toBe('pending');

  // The payer sends it again; accepting credits the wallet once.
  const second = (await (await api.post(`/api/payments/top-ups/${topUp}/proof`, { headers: buyer.headers, multipart: { gcashReference: first.gcashReference, proof: shot } })).json()).proof;
  const before = await world.balance(buyer);
  await page.reload();
  await expect(page.locator('[data-proofs="ready"]')).toBeVisible({ timeout: 30_000 });
  const again = page.locator(`[data-proof="${second.id}"]`);
  await again.locator('[data-proof-accept]').click();
  const accept = page.locator('[data-proof-accept-dialog]');
  await expect(accept).toContainText(first.gcashReference);
  await accept.getByRole('button', { name: 'Accept' }).click();
  await expect(accept).toBeHidden();
  await expect(again).toBeHidden();
  expect(await world.balance(buyer)).toBeCloseTo(before + 300, 2);
  expect(await db().walletTransaction.count({ where: { userId: buyer.id, type: 'TOP_UP', referenceId: { not: null } } })).toBeGreaterThanOrEqual(1);
  expect((await db().paymongoPayment.findUniqueOrThrow({ where: { id: topUp } })).status).toBe('paid');

  await page.locator('[data-proofs-filter] [data-segment="ACCEPTED"]').click();
  await expect(page.locator(`[data-proof="${second.id}"] [data-proof-decided]`)).toContainText('Accepted');
});

test('a penalty proof accepted marks the penalty paid by GCash', async ({ page, api, buyer, world }) => {
  const admin = await world.asAdmin();
  const p = (await (await api.post('/api/penalties/admin', { headers: admin, data: { userId: buyer.id, kind: 'ADMIN_ISSUED', amount: 45, reason: 'Paid by GCash on the proofs page' } })).json()).penalty;
  const proof = (await (await api.post(`/api/payments/penalties/${p.id}/proof`, { headers: buyer.headers, multipart: { gcashReference: ref(), proof: shot } })).json()).proof;

  await loginUI(page, ADMIN);
  await page.goto('/payment-proofs?kind=PENALTY', { waitUntil: 'load', timeout: 60_000 });
  await expect(page.locator('[data-proofs="ready"]')).toBeVisible({ timeout: 30_000 });
  const row = page.locator(`[data-proof="${proof.id}"]`);
  await expect(row).toContainText('Paid by GCash on the proofs page');
  await row.locator('[data-proof-accept]').click();
  await page.locator('[data-proof-accept-dialog]').getByRole('button', { name: 'Accept' }).click();
  await expect(row).toBeHidden();
  expect(await db().penalty.findUniqueOrThrow({ where: { id: p.id } })).toMatchObject({ status: 'PAID', paidVia: 'GCASH' });
});

test('the QR dialog: nothing chosen is refused; a QR upload is saved', async ({ page, api, buyer }) => {
  await loginUI(page, ADMIN);
  await page.goto('/payment-proofs', { waitUntil: 'load', timeout: 60_000 });
  await expect(page.locator('[data-proofs="ready"]')).toBeVisible({ timeout: 30_000 });
  await page.locator('[data-proofs-qr-change]').click();
  const dialog = page.locator('[data-proofs-qr-dialog]');
  await dialog.getByRole('button', { name: 'Save' }).click();
  await expect(dialog.getByText('Choose a QR image, or change the name or number.')).toBeVisible();
  await dialog.locator('input[name="accountNumber"]').fill('abc');
  await dialog.getByRole('button', { name: 'Save' }).click();
  await expect(dialog.getByText('Enter a mobile number')).toBeVisible();
  await dialog.locator('input[name="accountNumber"]').fill('');
  await dialog.locator('[data-proofs-qr-file]').setInputFiles({ name: 'gcash-qr.png', mimeType: 'image/png', buffer: PNG });
  await dialog.getByRole('button', { name: 'Save' }).click();
  await expect(dialog).toBeHidden();
  const row = await db().platformConfig.findUniqueOrThrow({ where: { key: 'payment_gcash_qr_url' } });
  expect(row.value).toMatch(/^\/media\/payments\//);
  await expect(page.locator('[data-proofs-qr-img]')).toHaveAttribute('src', row.value);
  // The payer sees the same QR.
  expect((await (await api.get('/api/payments/options', { headers: buyer.headers })).json()).qrUrl).toBe(row.value);
});

test('without an admin session the page is not reachable', async ({ page }) => {
  await page.goto('/payment-proofs', { waitUntil: 'load', timeout: 60_000 });
  await page.waitForURL((u) => u.pathname.startsWith('/auth/login'), { timeout: 30_000 });
});
