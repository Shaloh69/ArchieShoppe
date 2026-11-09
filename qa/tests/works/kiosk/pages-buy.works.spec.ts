import { test, expect, db } from '../_works';
import type { Page } from '@playwright/test';

/**
 * pages/kiosk-buy (Phase 5D): the pickup-code screen on the real /buy route, against the local API and DB.
 * Reference: design/references/pages/kiosk-buy/
 *
 *   1  a real paid order's code: the screen shows its item and locker, then /buy/success carries the DB's order, code and
 *      status; the check only looked (open: false), so the locker's status is unchanged
 *   2  a wrong code: the reason in words, the boxes clear after their shake, typing again clears the reason
 *   3  an order with a refund requested: the same code says "Return to locker …" and carries REFUND_REQUESTED on
 *   4  a USB keyboard types the code and Enter checks it
 *   5  Cancel goes to /welcome, "No code? Sign in instead" to /buy/login, Help to /help; the API down says so
 *
 * Creates listings: serial, and never beside another listing-creating spec (only S-01..S-03 are free locally).
 */
test.describe.configure({ mode: 'serial' });

async function open(page: Page) {
  await page.goto('/buy', { waitUntil: 'load' });
  await page.locator('[data-code-entry="typing"]').waitFor({ timeout: 30_000 });
  // Hydrated: the keypad's listener is attached once React owns the screen.
  await page.waitForFunction(() => {
    const el = document.querySelector('[data-keypad]');
    return !!el && Object.keys(el).some((k) => k.startsWith('__reactFiber'));
  });
}

async function tap(page: Page, code: string) {
  for (const ch of code) await page.getByRole('button', { name: ch, exact: true }).click();
}

test('a paid order: its item and locker on screen, then /buy/success with the DB order; nothing opened', async ({ page, buyer, seller, world }) => {
  const item = await world.listItem(seller, { title: `Works pickup ${Date.now()}`, price: 120 });
  await world.fund(buyer, 200);
  const order = await world.buy(buyer, item.id);
  const row = await db().order.findUnique({ where: { id: order.id }, select: { personalCode: true, status: true, slotId: true } });
  expect(row.status).toBe('HELD');
  const slotBefore = (await db().lockerSlot.findUnique({ where: { slotId: row.slotId }, select: { status: true } })).status;

  await open(page);
  await expect(page.locator('[data-ce-check]')).toBeDisabled();
  await tap(page, row.personalCode);
  await expect(page.locator('[data-code-slots]')).toHaveAttribute('data-code-value', row.personalCode);
  await page.locator('[data-ce-check]').click();

  await expect(page.locator('[data-ce-found]')).toContainText(`Works pickup`);
  await expect(page.locator('[data-ce-found]')).toContainText(`is in locker ${row.slotId}`);
  await page.waitForURL('**/buy/success**', { timeout: 15_000 });
  const url = new URL(page.url());
  expect(url.searchParams.get('orderId')).toBe(order.id);
  expect(url.searchParams.get('code')).toBe(row.personalCode);
  expect(url.searchParams.get('slot')).toBe(row.slotId);
  expect(url.searchParams.get('status')).toBe('HELD');

  // Only looked: the order and the locker are as they were.
  expect((await db().order.findUnique({ where: { id: order.id }, select: { status: true } })).status).toBe('HELD');
  expect((await db().lockerSlot.findUnique({ where: { slotId: row.slotId }, select: { status: true } })).status).toBe(slotBefore);
});

test('a wrong code: the reason in words, the boxes clear, typing clears the reason', async ({ page }) => {
  await open(page);
  // A code no order has, checked against the DB first.
  const candidates = ['ZZZZZ2', 'ZZZZZ3', 'ZZZZZ4', 'ZZZZZ5'];
  const taken = (await db().order.findMany({ where: { personalCode: { in: candidates } }, select: { personalCode: true } })).map((o: { personalCode: string }) => o.personalCode);
  const code = candidates.find((c) => !taken.includes(c))!;
  await tap(page, code);
  await page.locator('[data-ce-check]').click();
  await expect(page.locator('[data-ce-line="wrong"]')).toHaveText('No order is waiting for that code. Check the 6 characters on your order.');
  await expect(page.locator('[data-code-slots]')).toHaveAttribute('data-code-value', '', { timeout: 3_000 });
  await expect(page.locator('[data-ce-line="wrong"]'), 'the reason stays while the boxes are empty').toBeVisible();
  await tap(page, 'A');
  await expect(page.locator('[data-ce-line="typing"]')).toBeVisible();
  await expect(page).toHaveURL(/\/buy$/);
});

test('an order with a refund requested: the same code says return, and carries REFUND_REQUESTED on', async ({ page, buyer, seller, world }) => {
  const item = await world.listItem(seller, { title: `Works return ${Date.now()}`, price: 110 });
  await world.fund(buyer, 200);
  const order = await world.buy(buyer, item.id);
  await world.requestRefund(buyer, order.id);
  const row = await db().order.findUnique({ where: { id: order.id }, select: { personalCode: true, status: true, slotId: true } });
  expect(row.status).toBe('REFUND_REQUESTED');

  await open(page);
  await tap(page, row.personalCode);
  await page.locator('[data-ce-check]').click();
  await expect(page.locator('[data-ce-found]')).toContainText(`Return to locker ${row.slotId}`);
  await page.waitForURL('**/buy/success**', { timeout: 15_000 });
  expect(new URL(page.url()).searchParams.get('status')).toBe('REFUND_REQUESTED');
});

test('a USB keyboard types the code and Enter checks it', async ({ page }) => {
  await open(page);
  // The keydown listener is attached in an effect that runs just after hydration, so the fiber check in open() can still win
  // the race (1 in 3 on 2026-11-09). Press the first key until the screen shows it, then type the rest.
  const slots = page.locator('[data-code-slots]');
  await expect(async () => {
    if ((await slots.getAttribute('data-code-value')) !== 'K') await page.keyboard.press('k');
    await expect(slots).toHaveAttribute('data-code-value', 'K', { timeout: 500 });
  }).toPass({ timeout: 15_000 });
  await page.keyboard.type('7q2mw');
  await expect(page.locator('[data-code-slots]')).toHaveAttribute('data-code-value', 'K7Q2MW');
  await page.keyboard.press('Backspace');
  await expect(page.locator('[data-code-slots]')).toHaveAttribute('data-code-value', 'K7Q2M');
  await page.keyboard.type('Z');
  const checked = page.waitForResponse((r) => r.url().includes('/api/orders/verify-personal-code'));
  await page.keyboard.press('Enter');
  const res = await checked;
  expect(JSON.parse(res.request().postData() ?? '{}')).toEqual({ code: 'K7Q2MZ', open: false });
});

test('the ways out, and the API down', async ({ page }) => {
  await open(page);
  await expect(page.locator('a[href="/help"]')).toBeVisible();
  await page.locator('[data-buy-signin]').click();
  await page.waitForURL('**/buy/login', { timeout: 15_000 });

  await open(page);
  await page.getByRole('button', { name: 'Cancel' }).click();
  await page.waitForURL('**/welcome', { timeout: 15_000 });

  await page.route((u) => u.pathname === '/api/orders/verify-personal-code', (r) => r.fulfill({ status: 500, json: { message: 'Internal server error' } }));
  await open(page);
  await tap(page, 'ABCDEF');
  await page.locator('[data-ce-check]').click();
  await expect(page.locator('[data-ce-line="wrong"]')).toHaveText('Could not reach UniThrift just now. Try again.');
});
