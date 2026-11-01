import type { Page } from '@playwright/test';
import { API_URL, db, expect, expectFocusOrder, test, type Account } from '../_works';

/**
 * shop/components/modal works check (design/references/shop/components/modal/NOTES.md): the confirm
 * really performs its action and only on the press; the form writes the real row and only on
 * submit. Cancel, Escape and a click on the scrim write nothing; focus is trapped inside and goes
 * back to the opener; a refusal (the API's, or no connection) is said inside and keeps the modal open.
 *
 * Serial: the buy tests list items (locker slots).
 */

test.describe.configure({ mode: 'serial' });

async function signIn(page: Page, who: Account) {
  const login = await page.request.post(`${API_URL}/api/auth/login`, { data: { email: who.email, password: who.password } });
  expect(login.status()).toBe(200);
}

async function openBuy(page: Page, itemId: string) {
  await page.goto(`/harness/components/modal?live=buy&item=${itemId}`, { waitUntil: 'load', timeout: 60_000 });
  const trigger = page.locator('[data-live-open="buy"]');
  await expect(trigger).toBeVisible({ timeout: 20_000 });
  return trigger;
}

const buyDialog = (page: Page) => page.locator('dialog[data-live-dialog="buy"]');
const focusedIn = (page: Page, sel: string) => page.evaluate((s) => !!document.activeElement?.closest(s), sel);

async function balanceOf(api: import('@playwright/test').APIRequestContext, who: Account) {
  const apiBalance = Number((await (await api.get('/api/wallet/balance', { headers: who.headers })).json()).balance);
  const row = await db().user.findUnique({ where: { id: who.id }, select: { walletBalance: true } });
  expect(Number(row.walletBalance)).toBe(apiBalance);
  return apiBalance;
}

test.describe('modal', () => {
  test('confirm: Cancel, Escape and the scrim write nothing; focus stays inside and comes back', async ({ page, api, buyer, seller, world }) => {
    await world.fund(buyer, 500);
    const item = await world.listItem(seller, { title: 'Works modal cancel item', price: 150 });
    await signIn(page, buyer);
    const before = await balanceOf(api, buyer);
    const trigger = await openBuy(page, item.id);
    const dialog = buyDialog(page);

    // Open: the safe action has focus; Tab and Shift+Tab never leave the dialog.
    await trigger.click();
    await expect(dialog.locator('[data-modal-panel]')).toBeVisible();
    await expect(dialog.locator('[data-modal-cancel]')).toBeFocused();
    await expect(dialog).toHaveAttribute('aria-labelledby', /.+/);
    await expect(page.getByRole('dialog', { name: 'Buy this item?' })).toBeVisible();
    for (let i = 0; i < 5; i++) {
      await page.keyboard.press('Tab');
      expect(await focusedIn(page, 'dialog[data-live-dialog="buy"]')).toBe(true);
    }
    for (let i = 0; i < 5; i++) {
      await page.keyboard.press('Shift+Tab');
      expect(await focusedIn(page, 'dialog[data-live-dialog="buy"]')).toBe(true);
    }

    // Escape closes and returns focus to the trigger.
    await page.keyboard.press('Escape');
    await expect(dialog.locator('[data-modal-panel]')).toHaveCount(0);
    await expect(trigger).toBeFocused();

    // Cancel the same.
    await trigger.click();
    await dialog.locator('[data-modal-cancel]').click();
    await expect(dialog.locator('[data-modal-panel]')).toHaveCount(0);
    await expect(trigger).toBeFocused();

    // A click on the scrim (outside the panel) leaves it open.
    await trigger.click();
    await page.mouse.click(5, 5);
    await expect(dialog.locator('[data-modal-panel]')).toBeVisible();
    await page.keyboard.press('Escape');

    expect(await db().order.count({ where: { buyerId: buyer.id } })).toBe(0);
    expect((await db().item.findUnique({ where: { id: item.id }, select: { status: true } })).status).toBe('ACTIVE');
    expect(await balanceOf(api, buyer)).toBe(before);
  });

  test('confirm performs the purchase, only on the press; busy holds Escape off', async ({ page, api, buyer, seller, world }) => {
    await world.fund(buyer, 500);
    const item = await world.listItem(seller, { title: 'Works modal buy item', price: 150 });
    await signIn(page, buyer);
    const before = await balanceOf(api, buyer);
    const trigger = await openBuy(page, item.id);
    const dialog = buyDialog(page);

    // Hold the order request so the busy state can be seen; then let it through untouched.
    let release!: () => void;
    const held = new Promise<void>((r) => (release = r));
    await page.route('**/api/orders', async (route) => {
      if (route.request().method() !== 'POST') return route.continue();
      await held;
      await route.continue();
    });

    await trigger.click();
    const pay = dialog.locator('[data-modal-confirm]');
    await expect(pay).toHaveText(/^Pay ₱/);
    await pay.click();
    await expect(pay).toHaveAttribute('aria-busy', 'true');
    await expect(dialog.locator('[data-modal-cancel]')).toBeDisabled();
    await page.keyboard.press('Escape');
    await expect(dialog.locator('[data-modal-panel]')).toBeVisible();
    release();

    // Done: closed, focus back, the order shown is the DB's.
    await expect(dialog.locator('[data-modal-panel]')).toHaveCount(0, { timeout: 20_000 });
    await expect(trigger).toBeFocused();
    const shown = await page.locator('[data-live-result]').getAttribute('data-live-result');
    const orders = await db().order.findMany({ where: { buyerId: buyer.id }, select: { id: true, itemId: true, amount: true } });
    expect(orders).toHaveLength(1);
    expect(orders[0].id).toBe(shown);
    expect(orders[0].itemId).toBe(item.id);
    expect((await db().item.findUnique({ where: { id: item.id }, select: { status: true } })).status).toBe('PENDING');
    const after = await balanceOf(api, buyer);
    expect(Math.round((before - after) * 100)).toBe(Math.round(Number(orders[0].amount) * 100));
  });

  test('confirm: a refusal is said inside, the modal stays, nothing is written', async ({ page, api, buyer, seller, world }) => {
    const item = await world.listItem(seller, { title: 'Works modal broke item', price: 150 });
    await signIn(page, buyer);
    expect(await balanceOf(api, buyer)).toBe(0);
    const trigger = await openBuy(page, item.id);
    const dialog = buyDialog(page);

    await trigger.click();
    await dialog.locator('[data-modal-confirm]').click();
    const refusal = dialog.locator('[data-modal-error]');
    await expect(refusal).toHaveAttribute('role', 'alert');
    await expect(refusal).toHaveText('Insufficient wallet balance');
    await expect(dialog.locator('[data-modal-panel]')).toBeVisible();
    await expect(dialog.locator('[data-modal-confirm]')).not.toHaveAttribute('aria-busy', 'true');

    expect(await db().order.count({ where: { buyerId: buyer.id } })).toBe(0);
    expect((await db().item.findUnique({ where: { id: item.id }, select: { status: true } })).status).toBe('ACTIVE');

    await dialog.locator('[data-modal-cancel]').click();
    await expect(dialog.locator('[data-modal-panel]')).toHaveCount(0);
    // Opened again, the old refusal is gone.
    await trigger.click();
    await expect(dialog.locator('[data-modal-error]')).toHaveCount(0);
  });

  test('form: checks before sending, Escape writes nothing, a save writes the row and the password', async ({ page, api, buyer }) => {
    await signIn(page, buyer);
    await page.goto('/harness/components/modal?live=profile', { waitUntil: 'load', timeout: 60_000 });
    const trigger = page.locator('[data-live-open="profile"]');
    await expect(trigger).toBeVisible({ timeout: 20_000 });
    const dialog = page.locator('dialog[data-live-dialog="profile"]');
    const name = dialog.getByLabel('Full name');
    const password = dialog.getByLabel(/New password/);

    let sent = 0;
    page.on('request', (r) => {
      if (r.url().endsWith('/api/users/me') && r.method() === 'PATCH') sent++;
    });

    // Open: the first field has focus and holds the stored name.
    await trigger.click();
    await expect(name).toBeFocused();
    await expect(name).toHaveValue('Works Buyer');

    // Keyboard order inside, and around again.
    await expectFocusOrder(page, ['Show password', 'Cancel', 'Save changes', 'Close']);
    await page.keyboard.press('Tab');
    await expect(name).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(dialog.locator('[data-modal-close]')).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(dialog.locator('[data-modal-confirm]')).toBeFocused();

    // Refused by the form: nothing sent, the first refused field focused.
    await name.fill('');
    await password.fill('short');
    await dialog.locator('[data-modal-confirm]').click();
    await expect(dialog.locator('[data-field-error]')).toHaveText([/Enter your full name/, /at least 8 characters/]);
    await expect(name).toBeFocused();
    expect(sent).toBe(0);

    // Typed, then Escape: nothing written; re-opened, the stored name again.
    await name.fill('Works Not Saved');
    await page.keyboard.press('Escape');
    await expect(dialog.locator('[data-modal-panel]')).toHaveCount(0);
    await expect(trigger).toBeFocused();
    expect(sent).toBe(0);
    expect((await db().user.findUnique({ where: { id: buyer.id }, select: { fullName: true } })).fullName).toBe('Works Buyer');
    await trigger.click();
    await expect(name).toHaveValue('Works Buyer');

    // No connection: the notice inside, the input kept, nothing written.
    await page.route('**/api/users/me', (route) => (route.request().method() === 'PATCH' ? route.abort('internetdisconnected') : route.continue()));
    await name.fill('Works Offline Name');
    await dialog.locator('[data-modal-confirm]').click();
    await expect(dialog.locator('[data-modal-error]')).toHaveText('No connection. Nothing was changed; try again.');
    await expect(name).toHaveValue('Works Offline Name');
    expect((await db().user.findUnique({ where: { id: buyer.id }, select: { fullName: true } })).fullName).toBe('Works Buyer');
    await page.unroute('**/api/users/me');

    // Saved: the row, /api/auth/me, the new password works and the old one does not.
    await name.fill('Works Renamed Buyer');
    await password.fill('NewDemo1234!');
    await dialog.locator('[data-modal-confirm]').click();
    await expect(dialog.locator('[data-modal-panel]')).toHaveCount(0, { timeout: 20_000 });
    await expect(trigger).toBeFocused();
    await expect(page.locator('[data-live-name]')).toHaveText('Works Renamed Buyer');
    expect((await db().user.findUnique({ where: { id: buyer.id }, select: { fullName: true } })).fullName).toBe('Works Renamed Buyer');
    expect((await (await api.get('/api/auth/me', { headers: buyer.headers })).json()).user.fullName).toBe('Works Renamed Buyer');
    expect((await api.post('/api/auth/login', { data: { email: buyer.email, password: 'NewDemo1234!' } })).status()).toBe(200);
    expect((await api.post('/api/auth/login', { data: { email: buyer.email, password: buyer.password } })).status()).toBe(401);
  });
});
