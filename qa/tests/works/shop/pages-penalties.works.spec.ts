import type { Page } from '@playwright/test';
import { db, expect, loginUI, test } from '../_works';

/**
 * pages/shop-penalties works check (design/references/pages/shop-penalties/NOTES.md), Phase 5E E3.3, against the real local API
 * and DB: an admin-issued penalty is listed with its amount and reason and the banner shows under the nav; Pay takes it from the
 * wallet once; a short wallet is refused with nothing moved; a held user sees the hold block, asks for a review (recorded), and
 * buying is refused with the hold message; signed out shows the log-in block.
 */

test.describe.configure({ mode: 'serial', timeout: 180_000 });

const PENALTIES = process.env.PENALTIES_PATH ?? '/penalties';
const ready = (page: Page, state = 'ready') => expect(page.locator('[data-penalties-ready]')).toHaveAttribute('data-penalties-ready', state, { timeout: 30_000 });

test('signed out shows the log-in block', async ({ page }) => {
  await page.goto(PENALTIES, { waitUntil: 'load', timeout: 60_000 });
  await ready(page, 'signed-out');
});

test('an owed penalty is listed, the banner shows, Pay takes it from the wallet once; a short wallet is refused', async ({ page, api, buyer, world }) => {
  const admin = await world.asAdmin();
  await world.fund(buyer, 100);
  const p = (await (await api.post('/api/penalties/admin', { headers: admin, data: { userId: buyer.id, kind: 'ADMIN_ISSUED', amount: 40, reason: 'Left the locker door open after pickup' } })).json()).penalty;
  const big = (await (await api.post('/api/penalties/admin', { headers: admin, data: { userId: buyer.id, kind: 'ADMIN_ISSUED', amount: 500, reason: 'More than the wallet holds' } })).json()).penalty;

  await loginUI(page, buyer);
  await page.goto(PENALTIES, { waitUntil: 'load', timeout: 60_000 });
  await ready(page);
  await expect(page.locator('[data-hold-banner="owed"]')).toContainText('You owe ₱540.00 in penalties');
  // 2026-11-15 (docs/decisions/good-standing-before-transacting.md): owing blocks buying, listing and renting, and the band says so.
  await expect(page.locator('[data-hold-banner="owed"]')).toContainText('Pay it before you can buy, list or rent a locker.');
  await expect(page.locator(`[data-penalty="${p.id}"] [data-penalty-reason]`)).toContainText('Left the locker door open after pickup');
  await expect(page.locator('[data-stat="owed"]')).toContainText('₱540.00');

  // A short wallet: the API refuses, nothing moves, the row stays owed.
  await page.locator(`[data-penalty="${big.id}"] [data-penalty-pay]`).click();
  await page.locator('[data-penalties-pay-dialog]').getByRole('button', { name: 'Pay from my wallet' }).click();
  await expect(page.locator('[data-penalties-pay-dialog]').getByText(/Insufficient wallet balance/)).toBeVisible();
  expect((await db().penalty.findUniqueOrThrow({ where: { id: big.id } })).status).toBe('OPEN');
  await page.locator('[data-penalties-pay-dialog]').getByRole('button', { name: 'Cancel' }).click();

  // Pay the ₱40 one: once, from the wallet.
  const before = await world.balance(buyer);
  await page.locator(`[data-penalty="${p.id}"] [data-penalty-pay]`).click();
  await page.locator('[data-penalties-pay-dialog]').getByRole('button', { name: 'Pay from my wallet' }).click();
  await expect(page.locator(`[data-penalty="${p.id}"]`)).toHaveAttribute('data-status', 'PAID');
  expect((await db().penalty.findUniqueOrThrow({ where: { id: p.id } })).status).toBe('PAID');
  expect(await db().walletTransaction.count({ where: { userId: buyer.id, type: 'PENALTY' } })).toBe(1);
  expect(await world.balance(buyer)).toBeCloseTo(before - 40, 2);
});

test('E6.2: Pay by GCash: the QR and amount, the proof sent, the row says it is being checked and the wallet button is gone; accepted, it is paid by GCash', async ({ page, api, buyer, world }) => {
  const admin = await world.asAdmin();
  const png = { name: 'receipt.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==', 'base64') };
  const p = (await (await api.post('/api/penalties/admin', { headers: admin, data: { userId: buyer.id, kind: 'LOCKER_LEFT_OPEN', amount: 40, reason: 'Locker S-02 left open (works GCash)' } })).json()).penalty;
  await loginUI(page, buyer);
  await page.goto(PENALTIES, { waitUntil: 'load', timeout: 60_000 });
  await ready(page);
  const row = page.locator(`[data-penalty="${p.id}"]`);
  await row.locator('[data-penalty-gcash-open]').click();
  await expect(row.locator('[data-pay-amount]')).toHaveText('₱40.00');
  const ref = `62${Date.now().toString().slice(-11)}`;
  await row.locator('input[name="gcashReference"]').fill(ref);
  await row.locator('input[name="proof"]').setInputFiles(png);
  await row.locator('[data-proof-submit]').click();
  await expect(row.locator('[data-penalty-proof="sent"]')).toContainText(ref, { timeout: 20_000 });
  await expect(row.locator('[data-penalty-pay]')).toHaveCount(0);
  const proof = await db().paymentProof.findFirstOrThrow({ where: { penaltyId: p.id } });
  expect(proof).toMatchObject({ kind: 'PENALTY', status: 'SUBMITTED', gcashReference: ref });

  await api.post(`/api/payments/proofs/${proof.id}/accept`, { headers: admin });
  await page.reload();
  await ready(page);
  await expect(page.locator(`[data-penalty="${p.id}"][data-status="PAID"]`)).toContainText('by GCash');
  expect(await db().penalty.findUniqueOrThrow({ where: { id: p.id } })).toMatchObject({ status: 'PAID', paidVia: 'GCASH' });
});

test('a held account: the hold block, asking for a review is recorded, buying is refused with the hold message', async ({ page, api, buyer, seller, world }) => {
  const admin = await world.asAdmin();
  for (const reason of ['A different item came back', 'Again a different item']) {
    expect((await api.post('/api/penalties/admin', { headers: admin, data: { userId: buyer.id, kind: 'WRONG_ITEM_RETURN', reason } })).status()).toBe(201);
  }
  await loginUI(page, buyer);
  await page.goto(PENALTIES, { waitUntil: 'load', timeout: 60_000 });
  await ready(page);
  await expect(page.locator('[data-hold-banner="hold"]')).toBeVisible();
  await expect(page.locator('[data-penalties-hold="not-asked"]')).toBeVisible();
  await page.locator('[data-penalties-ask]').click();
  await expect(page.locator('[data-penalties-hold="asked"]')).toBeVisible();
  expect((await db().user.findUniqueOrThrow({ where: { id: buyer.id } })).reviewRequestedAt).not.toBeNull();

  const item = await world.listItem(seller, { title: 'Held buyer cannot buy this', price: 60 });
  await world.fund(buyer, 200);
  const buy = await api.post('/api/orders', { headers: buyer.headers, data: { itemId: item.id } });
  expect(buy.status()).toBe(403);
  expect((await buy.json()).message).toBe('Your account is on hold until an admin reviews it');
});

// 2026-11-15 good standing: an account whose student ID is not approved sees the verify band (not the owed one), buying is
// refused with nothing written, and once an admin approves the ID the band is gone and the same buy goes through.
test('an unverified account: the verify band links to the profile, buying is refused, approval clears both', async ({ page, api, buyer, seller, world }) => {
  const admin = await world.asAdmin();
  await db().user.update({ where: { id: buyer.id }, data: { isVerified: false } });
  const item = await world.listItem(seller, { title: 'Unverified buyer cannot buy this yet', price: 60 });
  await world.fund(buyer, 200);

  await loginUI(page, buyer);
  await page.goto(PENALTIES, { waitUntil: 'load', timeout: 60_000 });
  await ready(page);
  const band = page.locator('[data-hold-banner="unverified"]');
  await expect(band).toContainText('Verify your student ID to buy or sell');
  await expect(page.locator('[data-hold-banner="owed"]')).toHaveCount(0);
  await expect(band.locator('[data-hold-link]')).toHaveAttribute('href', '/profile#profile-verify-title');

  const refused = await api.post('/api/orders', { headers: buyer.headers, data: { itemId: item.id } });
  expect(refused.status()).toBe(403);
  expect((await refused.json()).code).toBe('UNVERIFIED');
  expect(await db().order.count({ where: { buyerId: buyer.id } })).toBe(0);

  // The link lands on the profile's verification section.
  await band.locator('[data-hold-link]').click();
  await page.waitForURL(/\/profile#profile-verify-title$/, { timeout: 30_000 });
  await expect(page.locator('#profile-verify-title')).toBeVisible({ timeout: 30_000 });

  expect((await api.patch(`/api/users/admin/${buyer.id}`, { headers: admin, data: { isVerified: true } })).status()).toBe(200);
  await page.goto(PENALTIES, { waitUntil: 'load', timeout: 60_000 });
  await ready(page);
  await expect(page.locator('[data-hold-banner]')).toHaveCount(0);
  const bought = await api.post('/api/orders', { headers: buyer.headers, data: { itemId: item.id } });
  expect(bought.status(), await bought.text()).toBe(201);
});

// Phase 5E E11.17: dispute an open penalty, once; the admin's answer comes back in words.
test('E11.17: dispute an owed penalty (validated, once), and read the admin\'s answer', async ({ page, api, buyer, world }) => {
  const admin = await world.asAdmin();
  const p = (await (await api.post('/api/penalties/admin', { headers: admin, data: { userId: buyer.id, kind: 'ADMIN_ISSUED', amount: 25, reason: 'Left the locker door open after pickup' } })).json()).penalty;
  await loginUI(page, buyer);
  await page.goto(PENALTIES, { waitUntil: 'load', timeout: 60_000 });
  await ready(page);
  const row = page.locator(`[data-penalty="${p.id}"]`);
  await row.locator('[data-penalty-dispute-open]').click();
  const dialog = page.locator('[data-penalty-dispute-dialog]');
  await dialog.locator('textarea[name="text"]').fill('too short');
  await dialog.getByRole('button', { name: 'Send' }).click();
  await expect(dialog.getByText('Tell us your side (at least 10 characters).')).toBeVisible();
  expect((await db().penalty.findUniqueOrThrow({ where: { id: p.id } })).disputedAt).toBeNull();
  await dialog.locator('textarea[name="text"]').fill('I closed the door, the camera shows it shut');
  await dialog.getByRole('button', { name: 'Send' }).click();
  await expect(row.locator('[data-penalty-dispute="asked"]')).toContainText('You disputed this: an admin will answer');
  expect(await db().penalty.findUniqueOrThrow({ where: { id: p.id } })).toMatchObject({ disputeText: 'I closed the door, the camera shows it shut', status: 'OPEN' });
  // Once: no second button.
  await expect(row.locator('[data-penalty-dispute-open]')).toBeHidden();

  const upheld = await api.post(`/api/penalties/admin/${p.id}/uphold`, { headers: admin, data: { note: 'The recording shows it open for ten minutes' } });
  expect(upheld.status(), await upheld.text()).toBe(200);
  await page.reload({ waitUntil: 'load' });
  await ready(page);
  await expect(row.locator('[data-penalty-dispute="UPHELD"]')).toContainText('the penalty stands');
  await expect(row.locator('[data-penalty-dispute="UPHELD"]')).toContainText('The recording shows it open for ten minutes');
  // The penalty is still owed: disputing never pays or waives it.
  expect((await db().penalty.findUniqueOrThrow({ where: { id: p.id } })).status).toBe('OPEN');
});
