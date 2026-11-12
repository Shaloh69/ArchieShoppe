import type { Page } from '@playwright/test';
import { db, expect, loginUI, test } from '../_works';

/**
 * pages/shop-wallet works check, against the real local API and DB (design/references/pages/shop-wallet/NOTES.md).
 * 1 signed out: the log-in gate; 2 the balance and the Activity list are the API's (a funded top-up is "+" and the figure equals
 * GET /api/wallet/balance); 3 a top-up requested on the Top up tab is a pending row in the DB and leaves the balance alone, and
 * once an admin approves it the page says so and the balance rises; 4 a cash-out requested on the Cash out tab is a row in the DB
 * and lowers the balance; 5 the tab is the URL (?tab=).
 */

test.describe.configure({ mode: 'serial', timeout: 180_000 });

const WALLET = process.env.WALLET_PATH ?? '/harness/pages/shop-wallet';
const ready = (page: Page, state = 'ready') => expect(page.locator('[data-wallet-ready]')).toHaveAttribute('data-wallet-ready', state, { timeout: 30_000 });
const money = (n: number) => n.toLocaleString('en-PH', { minimumFractionDigits: 2 });

test.describe('wallet', () => {
  test('signed out shows the log-in gate', async ({ page }) => {
    await page.goto(WALLET, { waitUntil: 'load', timeout: 60_000 });
    await ready(page, 'signed-out');
    await expect(page.locator('[data-wallet-state="signed-out"]')).toBeVisible();
  });

  test("the balance and the activity are the API's", async ({ page, buyer, world }) => {
    await world.fund(buyer, 300);
    const balance = await world.balance(buyer);
    await loginUI(page, buyer);
    await page.goto(WALLET, { waitUntil: 'load', timeout: 60_000 });
    await ready(page);
    await expect(page.locator('main')).toContainText(money(balance));
    const row = page.locator('[data-ledger="TOP_UP"]').first();
    await expect(row).toBeVisible({ timeout: 15_000 });
    await expect(row).toContainText('+');
    await expect(row).toHaveAttribute('data-amount', '300.00');
  });

  test('a top-up request is a pending row and the balance rises only when an admin approves', async ({ page, api, buyer, world }) => {
    const before = await world.balance(buyer);
    await loginUI(page, buyer);
    await page.goto(`${WALLET}?tab=topup`, { waitUntil: 'load', timeout: 60_000 });
    await ready(page);
    const form = page.locator('[data-top-up-form], form').filter({ has: page.locator('input[name="amount"]') }).first();
    await form.locator('input[name="amount"]').fill('250');
    await form.locator('[data-top-up-submit]').click();
    const pending = await expect
      .poll(async () => db().paymongoPayment.findFirst({ where: { userId: buyer.id, status: 'pending' } }), { timeout: 20_000 })
      .toBeTruthy()
      .then(() => db().paymongoPayment.findFirst({ where: { userId: buyer.id, status: 'pending' } }));
    expect(await world.balance(buyer)).toBeCloseTo(before, 2);
    await api.post(`/api/wallet/admin/top-ups/${pending.id}/approve`, { headers: await world.asAdmin(), data: { adminNotes: 'works' } });
    await expect(page.locator('[data-topup-moment="approved"]')).toBeVisible({ timeout: 30_000 });
    expect(await world.balance(buyer)).toBeCloseTo(before + 250, 2);
  });

  test('E6.2: the receipt shows the QR; a GCash proof is checked, sent, and shown on its request; a rejected one says why and goes again', async ({ page, api, buyer, world }) => {
    const admin = await world.asAdmin();
    const png = { name: 'gcash-qr.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==', 'base64') };
    const qrUrl = (await (await api.put('/api/payments/options', { headers: admin, multipart: { qr: png } })).json()).qrUrl;
    await loginUI(page, buyer);
    await page.goto(`${WALLET}?tab=topup`, { waitUntil: 'load', timeout: 60_000 });
    await ready(page);
    const form = page.locator('[data-top-up-form], form').filter({ has: page.locator('input[name="amount"]') }).first();
    await form.locator('input[name="amount"]').fill('150');
    await form.locator('[data-top-up-submit]').click();
    const receipt = page.locator('[data-top-up="receipt"]');
    await expect(receipt.locator('[data-pay-qr]')).toHaveAttribute('src', qrUrl);
    await expect(receipt.locator('[data-pay-amount]')).toHaveText('₱150.00');

    // Checked before anything is sent.
    await receipt.locator('[data-proof-submit]').click();
    await expect(receipt.getByText('Enter the reference number from your GCash receipt').first()).toBeVisible();
    await expect(receipt.getByText('Choose the screenshot of your GCash receipt').first()).toBeVisible();
    expect(await db().paymentProof.count({ where: { userId: buyer.id } })).toBe(0);

    const ref = `61${Date.now().toString().slice(-11)}`;
    await receipt.locator('input[name="gcashReference"]').fill(ref.replace(/(\d{4})(\d{3})/, '$1 $2 '));
    await receipt.locator('input[name="proof"]').setInputFiles(png);
    await receipt.locator('[data-proof-submit]').click();
    await expect(receipt.locator('[data-receipt-proof="sent"]')).toBeVisible({ timeout: 20_000 });
    const proof = await db().paymentProof.findFirstOrThrow({ where: { userId: buyer.id } });
    expect(proof).toMatchObject({ kind: 'TOPUP', status: 'SUBMITTED', gcashReference: ref });
    expect(Number(proof.amount)).toBe(150);

    // The request row says it is being checked; an admin rejects it with a reason; the row says why and sends again.
    await page.reload();
    await ready(page);
    const row = page.locator(`[data-request="${proof.topUpId}"]`);
    await expect(row.locator('[data-request-proof="sent"]')).toContainText(ref);
    await api.post(`/api/payments/proofs/${proof.id}/reject`, { headers: admin, data: { reason: 'The amount is cut off.' } });
    await page.reload();
    await ready(page);
    await expect(row.locator('[data-request-proof="rejected"]')).toContainText('The amount is cut off.');
    await row.locator('[data-request-proof-open]').click();
    await row.locator('input[name="gcashReference"]').fill(ref);
    await row.locator('input[name="proof"]').setInputFiles(png);
    await row.locator('[data-proof-submit]').click();
    await expect(row.locator('[data-request-proof="sent"]')).toBeVisible({ timeout: 20_000 });
    expect(await db().paymentProof.count({ where: { topUpId: proof.topUpId, status: 'SUBMITTED' } })).toBe(1);
  });

  test('a cash-out request is a row and lowers the balance', async ({ page, buyer, world }) => {
    await world.fund(buyer, 400);
    const before = await world.balance(buyer);
    await loginUI(page, buyer);
    await page.goto(`${WALLET}?tab=cashout`, { waitUntil: 'load', timeout: 60_000 });
    await ready(page);
    const form = page.locator('[data-cashout="form"]');
    await form.locator('input[name="amount"]').fill('200');
    await form.locator('[data-card="GCASH"]').click();
    await form.locator('input[name="accountNumber"]').fill('09171234567');
    await form.locator('input[name="accountName"]').fill('Works Buyer');
    await form.locator('[data-cashout-submit]').click();
    await expect(page.locator('[data-cashout="received"]')).toBeVisible({ timeout: 20_000 });
    const row = await db().cashoutRequest.findFirst({ where: { userId: buyer.id } });
    expect(Number(row.amount)).toBe(200);
    expect(await world.balance(buyer)).toBeCloseTo(before - 200, 2);
  });

  test('the tab is the URL', async ({ page, buyer }) => {
    await loginUI(page, buyer);
    await page.goto(WALLET, { waitUntil: 'load', timeout: 60_000 });
    await ready(page);
    await page.getByRole('tab', { name: /Cash out/ }).click();
    await expect(page).toHaveURL(/tab=cashout/);
    await page.goBack();
    await expect(page.getByRole('tab', { name: /Activity/ })).toHaveAttribute('aria-selected', 'true');
  });

  // Phase 5E E11.2: an admin's reason for refusing money is shown on the person's own row (it used to be silent).
  test('a rejected top-up and a denied cash-out say why on their rows', async ({ page, api, buyer, world }) => {
    const admin = await world.asAdmin();
    const top = await (await api.post('/api/wallet/top-up', { headers: buyer.headers, data: { amount: 15000 } })).json();
    expect((await api.post(`/api/wallet/admin/top-ups/${top.id}/reject`, { headers: admin, data: { adminNotes: 'No GCash payment with that reference arrived' } })).status()).toBe(200);
    await world.fund(buyer, 300);
    const asked = await (await api.post('/api/wallet/cashout', { headers: buyer.headers, data: { amount: 150, method: 'GCASH', accountNumber: '09171234567', accountName: 'Works Buyer' } })).json();
    expect((await api.post(`/api/cashouts/${asked.request.id}/deny`, { headers: admin, data: { adminNotes: 'The GCash name does not match the account' } })).status()).toBe(200);

    await loginUI(page, buyer);
    await page.goto(`${WALLET}?tab=topup`, { waitUntil: 'load', timeout: 60_000 });
    await expect(page.locator(`[data-request="${top.id}"] [data-request-why]`)).toContainText('No GCash payment with that reference arrived');
    await page.goto(`${WALLET}?tab=cashout`, { waitUntil: 'load', timeout: 60_000 });
    await expect(page.locator(`[data-request="${asked.request.id}"] [data-request-why]`)).toContainText('The GCash name does not match the account');
  });

  test('E11.25: withdraw a waiting cash-out (the money returns once) and a waiting top-up', async ({ page, api, buyer, world }) => {
    await world.fund(buyer, 400);
    const asked = (await (await api.post('/api/wallet/cashout', { headers: buyer.headers, data: { amount: 150, method: 'GCASH', accountNumber: '09171234567', accountName: 'Works Buyer' } })).json()).request;
    expect((await api.post('/api/wallet/top-up', { headers: buyer.headers, data: { amount: 12000 } })).status()).toBe(201);
    const afterAsk = await world.balance(buyer);
    await loginUI(page, buyer);
    await page.goto(`${WALLET}?tab=cashout`, { waitUntil: 'load', timeout: 60_000 });
    await ready(page);
    const row = page.locator(`[data-request="${asked.id}"]`);
    await row.locator('[data-request-withdraw]').click();
    await page.locator('[data-request-withdraw-dialog]').getByRole('button', { name: 'Withdraw it' }).click();
    await expect(row.locator('[data-request-withdraw]')).toBeHidden();
    expect((await db().cashoutRequest.findUniqueOrThrow({ where: { id: asked.id } })).status).toBe('DENIED');
    expect(await world.balance(buyer)).toBeCloseTo(afterAsk + 150, 2);
    expect(await db().walletTransaction.count({ where: { userId: buyer.id, type: 'CASHOUT_RETURN' } })).toBe(1);

    await page.goto(`${WALLET}?tab=topup`, { waitUntil: 'load', timeout: 60_000 });
    await ready(page);
    await page.locator('[data-request-withdraw]').first().click();
    await page.locator('[data-request-withdraw-dialog]').getByRole('button', { name: 'Withdraw it' }).click();
    await expect(page.locator('[data-request-withdraw]')).toHaveCount(0);
    expect(await db().paymongoPayment.count({ where: { userId: buyer.id, status: 'cancelled' } })).toBe(1);
  });
});
