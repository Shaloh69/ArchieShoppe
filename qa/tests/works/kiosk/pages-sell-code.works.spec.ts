import { test, expect, db } from '../_works';
import type { Page } from '@playwright/test';
import { withBoard } from '../../_fake-board';

/**
 * pages/kiosk-sell-code (Phase 5D): the seller-code screen on the real /sell/code route, against the local API and DB.
 * Reference: design/references/pages/kiosk-sell-code/
 *
 *   1  an approved listing's code: the screen shows its item, locker and the plan's days, then /sell/slot carries the DB's slot and
 *      item; the check only looked (open: false), so the listing and the locker are unchanged
 *   2  a wrong code: the reason in words (it says approval is needed), the boxes clear, typing clears the reason
 *   3  a USB keyboard types the code and Enter checks it with open: false
 *   4  Cancel goes to /welcome, Help to /help; the API down says so; /sell redirects here
 *
 * Creates listings: serial, and never beside another listing-creating spec (only S-01..S-03 are free locally).
 */
test.describe.configure({ mode: 'serial' });

async function open(page: Page) {
  await page.goto('/sell/code', { waitUntil: 'load' });
  await page.locator('[data-code-entry="typing"]').waitFor({ timeout: 30_000 });
  await page.waitForFunction(() => {
    const el = document.querySelector('[data-keypad]');
    return !!el && Object.keys(el).some((k) => k.startsWith('__reactFiber'));
  });
}

async function tap(page: Page, code: string) {
  for (const ch of code) await page.getByRole('button', { name: ch, exact: true }).click();
}

test('an approved listing: its item, locker and days on screen, then /sell/slot with the DB item; nothing opened', async ({ page, seller, world }) => {
  const item = await world.listItem(seller, { title: `Works sell code ${Date.now()}`, price: 120 });
  const row = await db().item.findUnique({ where: { id: item.id }, select: { sellerCode: true, status: true, slotId: true, subscriptionPlan: { select: { durationDays: true } } } });
  expect(row.status).toBe('ACTIVE');
  expect(row.sellerCode).toMatch(/^[A-Z2-9]{6}$/);
  const slotBefore = (await db().lockerSlot.findUnique({ where: { slotId: row.slotId }, select: { status: true } })).status;

  await open(page);
  await expect(page.locator('[data-ce-check]')).toBeDisabled();
  await tap(page, row.sellerCode);
  await expect(page.locator('[data-code-slots]')).toHaveAttribute('data-code-value', row.sellerCode);
  const sent = page.waitForRequest((r) => r.url().endsWith('/api/items/verify-seller-code'));
  await page.locator('[data-ce-check]').click();
  expect((await sent).postDataJSON()).toEqual({ code: row.sellerCode, open: false });

  await expect(page.locator('[data-ce-found]')).toContainText('Works sell code');
  await expect(page.locator('[data-ce-found]')).toContainText(`goes in locker ${row.slotId}`);
  await expect(page.locator('[data-ce-found]')).toContainText(`${row.subscriptionPlan.durationDays} days`);
  await page.waitForURL('**/sell/slot**', { timeout: 15_000 });
  const url = new URL(page.url());
  expect(url.searchParams.get('code')).toBe(row.sellerCode);
  expect(url.searchParams.get('slot')).toBe(row.slotId);
  expect(url.searchParams.get('itemId')).toBe(item.id);

  expect((await db().item.findUnique({ where: { id: item.id }, select: { status: true } })).status).toBe('ACTIVE');
  expect((await db().lockerSlot.findUnique({ where: { slotId: row.slotId }, select: { status: true } })).status).toBe(slotBefore);
});

test('a wrong code: the reason in words, the boxes clear, typing clears the reason', async ({ page }) => {
  await open(page);
  const candidates = ['ZZZZZ2', 'ZZZZZ3', 'ZZZZZ4', 'ZZZZZ5'];
  const taken = (await db().item.findMany({ where: { sellerCode: { in: candidates } }, select: { sellerCode: true } })).map((o: { sellerCode: string }) => o.sellerCode);
  const code = candidates.find((c) => !taken.includes(c))!;
  await tap(page, code);
  await page.locator('[data-ce-check]').click();
  await expect(page.locator('[data-ce-line="wrong"]')).toContainText('A new listing works only after an admin approves it');
  await expect(page.locator('[data-code-slots]')).toHaveAttribute('data-code-value', '', { timeout: 3_000 });
  await expect(page.locator('[data-ce-line="wrong"]'), 'the reason stays while the boxes are empty').toBeVisible();
  await tap(page, 'A');
  await expect(page.locator('[data-ce-line="typing"]')).toBeVisible();
  await expect(page).toHaveURL(/\/sell\/code$/);
});

test('a USB keyboard types the code and Enter checks it', async ({ page }) => {
  await open(page);
  await page.keyboard.type('k7q2mw');
  await expect(page.locator('[data-code-slots]')).toHaveAttribute('data-code-value', 'K7Q2MW');
  await page.keyboard.press('Backspace');
  await expect(page.locator('[data-code-slots]')).toHaveAttribute('data-code-value', 'K7Q2M');
  await page.keyboard.type('Z');
  const checked = page.waitForResponse((r) => r.url().includes('/api/items/verify-seller-code'));
  await page.keyboard.press('Enter');
  expect(JSON.parse((await checked).request().postData() ?? '{}')).toEqual({ code: 'K7Q2MZ', open: false });
});

test('the ways out, and the API down', async ({ page }) => {
  await open(page);
  await page.locator('a[href="/help"]').click();
  await page.waitForURL('**/help', { timeout: 15_000 });

  await open(page);
  await page.getByRole('button', { name: 'Cancel' }).click();
  await page.waitForURL('**/welcome', { timeout: 15_000 });

  await page.route((u) => u.pathname === '/api/items/verify-seller-code', (r) => r.fulfill({ status: 500, json: { message: 'Internal server error' } }));
  await open(page);
  await tap(page, 'ABCDEF');
  await page.locator('[data-ce-check]').click();
  await expect(page.locator('[data-ce-line="wrong"]')).toHaveText('Could not reach UniThrift just now. Try again.');
});

test('/sell redirects to /sell/code', async ({ page }) => {
  await page.goto('/sell', { waitUntil: 'load' });
  await page.waitForURL('**/sell/code', { timeout: 20_000 });
  await page.locator('[data-code-entry="typing"]').waitFor({ timeout: 30_000 });
});

// Phase 5E E11.22 (docs/decisions/pickup-clock-and-collection.md): the rental ended with the item inside; the same code collects it.
test('a listing whose rental ended with the item inside: the screen says collect, /sell/slot is a collection, Open frees the locker', async ({ page, api, seller, world }) => {
  const item = await world.listItem(seller, { title: `Works collect ${Date.now()}`, price: 80 });
  const row = await db().item.findUnique({ where: { id: item.id }, select: { sellerCode: true, slotId: true, lockerSubscriptionId: true } });
  await withBoard(row.slotId, async () => {
    expect((await api.post('/api/items/verify-seller-code', { data: { code: row.sellerCode, open: true } })).status()).toBe(200);
  });
  await db().lockerSubscription.update({ where: { id: row.lockerSubscriptionId }, data: { endsAt: new Date(Date.now() - 60_000) } });
  expect((await (await api.post('/api/subscriptions/admin/expire-overdue', { headers: await world.asAdmin() })).json()).awaitingItemIds).toContain(item.id);

  await open(page);
  await tap(page, row.sellerCode);
  await page.locator('[data-ce-check]').click();
  await expect(page.locator('[data-ce-found]')).toContainText(`Collect Works collect`);
  await expect(page.locator('[data-ce-found]')).toContainText(`from locker ${row.slotId}`);
  await page.waitForURL('**/sell/slot**', { timeout: 15_000 });
  expect(new URL(page.url()).searchParams.get('collect')).toBe('1');
  await expect(page.getByText(`is in slot #${row.slotId}.`)).toBeVisible();
  // Only looked so far: still waiting to be collected.
  expect((await db().item.findUnique({ where: { id: item.id }, select: { slotId: true } })).slotId).toBe(row.slotId);

  // Open with a board connected: the door opens and the locker is freed.
  await withBoard(row.slotId, async () => {
    await page.getByRole('button', { name: /Open locker/i }).click();
    await expect(page.getByText(/Take your item out and close the door\./)).toBeVisible({ timeout: 15_000 });
    await expect.poll(async () => (await db().item.findUnique({ where: { id: item.id }, select: { slotId: true } })).slotId, { timeout: 15_000 }).toBeNull();
  });
  expect((await db().lockerSlot.findUnique({ where: { slotId: row.slotId }, select: { status: true } })).status).toBe('EMPTY');
});
