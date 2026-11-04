import type { Page } from '@playwright/test';
import { API_URL, db, expect, register, test, type Account } from '../_works';

/**
 * components/receipt-summary works check (design/references/components/receipt-summary/NOTES.md): the
 * receipts on the harness's live cells (?live=order&id=..., ?live=refund&id=...) against the real API
 * and DB. The order receipt shows the real total, split and pickup code; its seller never sees the
 * code; a stranger, an unknown id and offline are refused as the failed state and Try again recovers;
 * the refund receipt follows a real refund through an admin's approval, the wallet back where it was;
 * Print receipt prints only the receipt.
 */

test.describe.configure({ mode: 'serial', timeout: 120_000 });

async function signIn(page: Page, who: Account) {
  const login = await page.request.post(`${API_URL}/api/auth/login`, { data: { email: who.email, password: who.password } });
  expect(login.status()).toBe(200);
}

const cell = (page: Page) => page.locator('[data-live-receipt-cell="in"]');
const receipt = (page: Page) => cell(page).locator('[data-receipt="order"], [data-receipt="refund"]');
const failed = (page: Page) => cell(page).locator('[data-receipt="failed"]');
const money = (page: Page, key: string) => receipt(page).locator(`[data-money="${key}"]`);

async function open(page: Page, kind: 'order' | 'refund', id: string) {
  await page.goto(`/harness/components/receipt-summary?live=${kind}&id=${id}`, { waitUntil: 'load', timeout: 60_000 });
  await expect(receipt(page).or(failed(page))).toBeVisible({ timeout: 30_000 });
}

async function recorded(orderId: string) {
  const ev = await db().orderEvent.findFirst({ where: { orderId, event: 'ORDER_CREATED' } });
  return ev.metadata as { basePrice: number; serviceFee: number; totalAmount: number };
}

test.describe('receipt summary', () => {
  test('the order receipt shows the real total, split, pickup code and locker', async ({ page, buyer, seller, world }) => {
    await world.fund(buyer, 1000);
    const item = await world.listItem(seller, { title: 'Works receipt calculator', price: 150 });
    const order = await world.buy(buyer, item.id);
    const row = await db().order.findUnique({ where: { id: order.id } });
    const split = await recorded(order.id);

    await signIn(page, buyer);
    await open(page, 'order', order.id);
    const r = receipt(page);
    await expect(r).toHaveAttribute('data-viewer', 'buyer');
    await expect(r.locator('[data-receipt-figure]')).toHaveAttribute('data-receipt-figure', Number(order.amount).toFixed(2));
    await expect(money(page, 'price')).toHaveAttribute('data-amount', split.basePrice.toFixed(2));
    await expect(money(page, 'fee')).toHaveAttribute('data-amount', split.serviceFee.toFixed(2));
    await expect(money(page, 'total')).toHaveAttribute('data-amount', Number(order.amount).toFixed(2));
    expect(Math.round((split.basePrice + split.serviceFee) * 100)).toBe(Math.round(Number(order.amount) * 100));
    expect(split.basePrice).toBe(150);

    await expect(r.locator('[data-code-ticket]')).toHaveAttribute('data-code-ticket', row.personalCode);
    await expect(r.locator('[data-code-ticket] [data-field="locker"] dd')).toHaveText(row.slotId);
    await expect(r.locator('[data-receipt-title]')).toHaveText('Paid from your wallet');
    await expect(r.locator('.receipt-head .status-pill')).toContainText('Ready for pickup');
    await expect(r.locator('[data-row="id"] dd')).toHaveText(order.id);
    await expect(r.locator('[data-item-title]')).toHaveText('Works receipt calculator');
    // What the receipt says was paid is what left the wallet.
    expect(await world.balance(buyer)).toBe(Math.round((1000 - Number(order.amount)) * 100) / 100);
  });

  test("the seller's receipt never carries the pickup code and reads the item price as what they receive", async ({ page, buyer, seller, world }) => {
    await world.fund(buyer, 1000);
    const item = await world.listItem(seller, { title: 'Works receipt lamp', price: 200 });
    const order = await world.buy(buyer, item.id);
    const row = await db().order.findUnique({ where: { id: order.id } });

    await signIn(page, seller);
    await open(page, 'order', order.id);
    const r = receipt(page);
    await expect(r).toHaveAttribute('data-viewer', 'seller');
    await expect(r.locator('[data-code-ticket]')).toHaveCount(0);
    await expect(r.locator('[data-receipt-nocode]')).toBeVisible();
    expect(await page.content()).not.toContain(row.personalCode);
    await expect(r.locator('[data-receipt-figure]')).toHaveAttribute('data-receipt-figure', '200.00');
    await expect(money(page, 'receive')).toHaveAttribute('data-amount', '200.00');
    await expect(money(page, 'paid')).toHaveAttribute('data-amount', Number(order.amount).toFixed(2));
    await expect(r.locator('.receipt-head .status-pill')).toContainText('Awaiting pickup');
  });

  test('a stranger, an unknown id and offline are the failed state; Try again recovers', async ({ page, api, buyer, seller, created, world }) => {
    await world.fund(buyer, 1000);
    const item = await world.listItem(seller, { title: 'Works receipt jacket', price: 120 });
    const order = await world.buy(buyer, item.id);
    const stranger = await register(api, 'BUYER', created);

    await signIn(page, stranger);
    await open(page, 'order', order.id);
    await expect(failed(page)).toHaveAttribute('data-state-block', 'error');
    await expect(failed(page).locator('[data-state-reason]')).toHaveText('Access denied');
    await expect(cell(page)).not.toContainText(order.amount);

    await open(page, 'order', 'cmnotarealorder000000000x');
    await expect(failed(page).locator('[data-state-reason]')).toHaveText('Order not found');

    await signIn(page, buyer);
    await page.route('**/api/orders/*', (route) => route.abort('internetdisconnected'));
    await open(page, 'order', order.id);
    await expect(failed(page)).toHaveAttribute('data-state-block', 'offline');
    await page.unroute('**/api/orders/*');
    await failed(page).locator('[data-state-action]').click();
    await expect(receipt(page)).toBeVisible({ timeout: 20_000 });
    await expect(receipt(page)).toHaveAttribute('data-order-id', order.id);
  });

  test('the refund receipt follows a real refund through approval, and the wallet is whole again', async ({ page, buyer, seller, world }) => {
    await world.fund(buyer, 1000);
    const item = await world.listItem(seller, { title: 'Works receipt bag', price: 300 });
    const order = await world.buy(buyer, item.id);
    const refund = await world.requestRefund(buyer, order.id, 'Works receipt refund: changed my mind');

    await signIn(page, buyer);
    await open(page, 'refund', refund.id);
    let r = receipt(page);
    await expect(r).toHaveAttribute('data-refund-status', 'REQUESTED');
    await expect(r.locator('[data-receipt-title]')).toHaveText('Refund requested');
    await expect(r.locator('[data-receipt-figure]')).toHaveAttribute('data-receipt-figure', Number(order.amount).toFixed(2));
    await expect(r.locator('[data-row="policy"] dd')).toContainText('Full refund');
    await expect(money(page, 'kept')).toHaveAttribute('data-amount', '0.00');
    await expect(r.locator('[data-code-ticket]')).toHaveAttribute('data-role', 'return');

    const admin = await world.asAdmin();
    const res = await page.request.post(`${API_URL}/api/refunds/${refund.id}/process`, { headers: admin, data: { approved: true, adminNotes: 'works receipt-summary' } });
    expect(res.status()).toBe(200);

    await open(page, 'refund', refund.id);
    r = receipt(page);
    await expect(r).toHaveAttribute('data-refund-status', 'APPROVED');
    await expect(r.locator('[data-receipt-title]')).toHaveText('Refund approved');
    await expect(r.locator('[data-row="decided"]')).toBeVisible();
    expect(await world.balance(buyer)).toBe(1000);

    await open(page, 'order', order.id);
    r = receipt(page);
    await expect(r).toHaveAttribute('data-order-status', 'REFUNDED');
    await expect(r.locator('[data-receipt-title]')).toHaveText('Refunded to your wallet');
    await expect(r.locator('[data-code-ticket]')).toHaveAttribute('data-state', 'closed');
  });

  test('Print receipt prints once, and the print stylesheet shows only the receipt', async ({ page, buyer, seller, world }) => {
    await world.fund(buyer, 1000);
    const item = await world.listItem(seller, { title: 'Works receipt book', price: 110 });
    const order = await world.buy(buyer, item.id);

    await page.addInitScript(() => {
      (window as unknown as { __prints: number }).__prints = 0;
      window.print = () => {
        (window as unknown as { __prints: number }).__prints += 1;
      };
    });
    await signIn(page, buyer);
    await open(page, 'order', order.id);
    await receipt(page).locator('[data-receipt-print]').click();
    expect(await page.evaluate(() => (window as unknown as { __prints: number }).__prints)).toBe(1);
    await expect(receipt(page)).toHaveAttribute('data-receipt-printing', '');

    await page.emulateMedia({ media: 'print' });
    const vis = (sel: string) => page.locator(sel).first().evaluate((el) => getComputedStyle(el).visibility);
    expect(await vis('main h1')).toBe('hidden');
    expect(await vis('[data-receipt-figure]')).toBe('visible');
    expect(await receipt(page).locator('[data-receipt-actions]').evaluate((el) => getComputedStyle(el).display)).toBe('none');
    await page.emulateMedia({ media: 'screen' });
  });
});
