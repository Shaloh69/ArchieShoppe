import type { Page } from '@playwright/test';
import { API_URL, db, expect, test, type Account } from '../_works';

/**
 * shop/components/toast works check (design/references/shop/components/toast/NOTES.md): a real
 * result is announced, and the toast's action really does what it says. Saving an item shows
 * "Saved" whose Undo calls DELETE /api/wishlist/:id and the row goes; the close writes nothing; a
 * failed Undo turns into an error that offers Retry, and Retry works; a refused save is an error
 * toast; the timer waits for the pointer and for focus; focus is never taken, only given back.
 *
 * Serial: each test lists an item (a locker slot).
 */

test.describe.configure({ mode: 'serial', timeout: 90_000 });

async function signIn(page: Page, who: Account) {
  const login = await page.request.post(`${API_URL}/api/auth/login`, { data: { email: who.email, password: who.password } });
  expect(login.status()).toBe(200);
}

async function openSave(page: Page, itemId: string) {
  await page.goto(`/harness/components/toast?live=save&item=${itemId}`, { waitUntil: 'load', timeout: 60_000 });
  const trigger = page.locator('[data-live-open="save"]');
  await expect(trigger).toBeVisible({ timeout: 20_000 });
  return trigger;
}

const region = (page: Page) => page.locator('[data-toaster]');
const toastNamed = (page: Page, title: string) => region(page).locator('.toast', { has: page.locator('.toast-title', { hasText: new RegExp(`^${title}$`) }) });
const rows = (who: Account, itemId: string) => db().wishlist.count({ where: { userId: who.id, itemId } });

async function savedIds(api: import('@playwright/test').APIRequestContext, who: Account) {
  const body = await (await api.get('/api/wishlist', { headers: who.headers })).json();
  return (body.items as { id: string }[]).map((i) => i.id);
}

test.describe('toast', () => {
  test('Save → "Saved" → Undo really unsaves, and focus comes back to Save', async ({ page, api, buyer, seller, world }) => {
    const item = await world.listItem(seller, { title: 'Works toast undo item' });
    await signIn(page, buyer);
    const trigger = await openSave(page, item.id);

    const deletes: string[] = [];
    page.on('request', (r) => {
      if (r.method() === 'DELETE' && r.url().includes('/api/wishlist/')) deletes.push(r.url());
    });

    await trigger.click();
    const saved = toastNamed(page, 'Saved');
    await expect(saved).toBeVisible();
    await expect(saved.locator('.toast-detail')).toHaveText('Works toast undo item');
    await expect(page.locator('[data-toast-announce="polite"]')).toHaveText('Saved. Works toast undo item');
    await expect(trigger, 'a toast never takes focus').toBeFocused();
    expect(await rows(buyer, item.id)).toBe(1);
    expect(await savedIds(api, buyer)).toContain(item.id);

    await saved.locator('[data-toast-action]').click();
    await expect(saved).toHaveCount(0);
    await expect(toastNamed(page, 'Removed from Saved')).toBeVisible();
    await expect(page.locator('[data-toast-announce="polite"]')).toHaveText('Removed from Saved. Works toast undo item');
    await expect(trigger, 'focus is given back to what had it').toBeFocused();
    expect(deletes).toHaveLength(1);
    expect(deletes[0]).toContain(`/api/wishlist/${item.id}`);
    expect(await rows(buyer, item.id)).toBe(0);
    expect(await savedIds(api, buyer)).not.toContain(item.id);
  });

  test('the close writes nothing', async ({ page, api, buyer, seller, world }) => {
    const item = await world.listItem(seller, { title: 'Works toast close item' });
    await signIn(page, buyer);
    const trigger = await openSave(page, item.id);

    await trigger.click();
    const saved = toastNamed(page, 'Saved');
    await saved.locator('[data-toast-close]').click();
    await expect(saved).toHaveCount(0);
    await expect(trigger).toBeFocused();
    expect(await rows(buyer, item.id)).toBe(1);
    expect(await savedIds(api, buyer)).toContain(item.id);
  });

  test('a failed Undo says why, keeps the row, and Retry removes it', async ({ page, buyer, seller, world }) => {
    const item = await world.listItem(seller, { title: 'Works toast retry item' });
    await signIn(page, buyer);
    const trigger = await openSave(page, item.id);

    await trigger.click();
    const saved = toastNamed(page, 'Saved');
    await expect(saved).toBeVisible();

    // No connection for the DELETE.
    await page.route('**/api/wishlist/**', (route) => (route.request().method() === 'DELETE' ? route.abort('internetdisconnected') : route.continue()));
    await saved.locator('[data-toast-action]').click();
    const failed = toastNamed(page, 'Undo failed');
    await expect(failed).toBeVisible();
    await expect(failed).toHaveAttribute('data-tone', 'error');
    await expect(failed.locator('.toast-detail')).toHaveText('No connection. Nothing was changed; try again.');
    await expect(failed.locator('[data-toast-action]')).toHaveText('Retry');
    await expect(page.locator('[data-toast-announce="assertive"]')).toHaveText('Undo failed. No connection. Nothing was changed; try again.');
    expect(await rows(buyer, item.id)).toBe(1);

    // Back online: Retry does the Undo.
    await page.unroute('**/api/wishlist/**');
    await failed.locator('[data-toast-action]').click();
    await expect(failed).toHaveCount(0);
    await expect(toastNamed(page, 'Removed from Saved')).toBeVisible();
    expect(await rows(buyer, item.id)).toBe(0);
  });

  test('a refused save is an error toast and writes nothing', async ({ page, buyer }) => {
    // An item that does not exist: the API's own words.
    await signIn(page, buyer);
    const trigger = await openSave(page, 'no-such-item-works');
    await trigger.click();
    const refused = toastNamed(page, "Couldn't save");
    await expect(refused).toBeVisible();
    await expect(refused.locator('.toast-detail')).toHaveText('Item not found');
    await expect(refused.locator('[data-toast-action]')).toHaveText('Retry');
    expect(await db().wishlist.count({ where: { userId: buyer.id } })).toBe(0);

    // Signed out: refused, nothing written for anyone.
    await page.context().clearCookies();
    const before = await db().wishlist.count();
    const out = await openSave(page, 'no-such-item-works');
    await out.click();
    await expect(toastNamed(page, "Couldn't save")).toHaveAttribute('data-tone', 'error');
    expect(await db().wishlist.count()).toBe(before);
  });

  test('time: gone on its own, held by the pointer and by focus; Escape closes; Tab reaches it', async ({ page, buyer, seller, world }) => {
    test.setTimeout(120_000);
    const item = await world.listItem(seller, { title: 'Works toast timer item' });
    await signIn(page, buyer);
    const trigger = await openSave(page, item.id);

    // Saved (with Undo: 8 s), then pressed again: "Removed from Saved" (no action: 5 s).
    await trigger.click();
    await expect(toastNamed(page, 'Saved')).toBeVisible();
    await trigger.click();
    const removed = toastNamed(page, 'Removed from Saved');
    await expect(removed).toBeVisible();
    await expect(removed).toHaveCount(0, { timeout: 7_000 });
    expect(await rows(buyer, item.id)).toBe(0);

    // The pointer holds it past its 8 s; leaving lets it go. (The first "Saved" has run out first.)
    await expect(region(page).locator('.toast')).toHaveCount(0, { timeout: 10_000 });
    await trigger.click();
    const saved = toastNamed(page, 'Saved');
    await saved.hover();
    await page.waitForTimeout(9_500);
    await expect(saved).toBeVisible();
    await page.mouse.move(0, 0);
    await expect(saved).toHaveCount(0, { timeout: 10_000 });

    // Focus holds it; Tab from Save reaches its action, then its close; Escape closes and gives focus back.
    await trigger.click(); // unsave
    await expect(toastNamed(page, 'Removed from Saved')).toBeVisible();
    await expect(region(page).locator('.toast')).toHaveCount(0, { timeout: 10_000 });
    await trigger.click(); // save again: a fresh "Saved"
    const again = toastNamed(page, 'Saved');
    await expect(again).toBeVisible();
    await trigger.focus();
    for (let i = 0; i < 40; i++) {
      await page.keyboard.press('Tab');
      if (await again.evaluate((el) => el.contains(document.activeElement))) break;
    }
    await expect(again.locator('[data-toast-action]')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(again.locator('[data-toast-close]')).toBeFocused();
    await page.waitForTimeout(9_500);
    await expect(again).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(again).toHaveCount(0);
    await expect(trigger).toBeFocused();
    expect(await rows(buyer, item.id)).toBe(1);
  });
});
