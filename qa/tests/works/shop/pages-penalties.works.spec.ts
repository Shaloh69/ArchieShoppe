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
