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
});
