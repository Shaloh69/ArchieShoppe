import type { Page } from '@playwright/test';
import { db, expect, loginUI, test } from '../_works';

/**
 * pages/shop-profile works check, against the real local API and DB (design/references/pages/shop-profile/NOTES.md).
 * 1 signed out: the log-in gate; 2 the page shows the account the API returns; 3 a new name is saved (DB row) and shown;
 * 4 a too-short password is refused with nothing sent, a valid one changes the real login; 5 a photo upload sets avatarUrl;
 * 6 a buyer becomes a seller (role in the DB) and the offer goes away; 7 Log out ends the session and lands on log in.
 */

test.describe.configure({ mode: 'serial', timeout: 180_000 });

const PROFILE = process.env.PROFILE_PATH ?? '/harness/pages/shop-profile';
const ready = (page: Page, state = 'ready') => expect(page.locator('[data-profile-ready]')).toHaveAttribute('data-profile-ready', state, { timeout: 30_000 });
// a 1x1 PNG
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');

test.describe('profile', () => {
  test('signed out shows the log-in gate', async ({ page }) => {
    await page.goto(PROFILE, { waitUntil: 'load', timeout: 60_000 });
    await ready(page, 'signed-out');
  });

  test('shows the account the API returns', async ({ page, api, buyer }) => {
    const me = (await (await api.get('/api/auth/me', { headers: buyer.headers })).json()).user;
    await loginUI(page, buyer);
    await page.goto(PROFILE, { waitUntil: 'load', timeout: 60_000 });
    await ready(page);
    await expect(page.locator('[data-profile-name]')).toHaveText(me.fullName);
    await expect(page.locator('[data-profile-head]')).toContainText(me.email);
    await expect(page.locator('[data-stat="wallet"]')).toBeVisible();
  });

  test('a new name is saved and shown', async ({ page, buyer }) => {
    await loginUI(page, buyer);
    await page.goto(PROFILE, { waitUntil: 'load', timeout: 60_000 });
    await ready(page);
    await page.getByLabel('Full name').fill('Works Renamed');
    await page.locator('[data-profile-save]').click();
    await expect(page.locator('[data-profile-name]')).toHaveText('Works Renamed', { timeout: 15_000 });
    expect((await db().user.findUnique({ where: { id: buyer.id } })).fullName).toBe('Works Renamed');
  });

  test('a short password is refused with nothing sent; a valid one changes the login', async ({ page, api, buyer }) => {
    const sent: string[] = [];
    page.on('request', (r) => r.method() === 'PATCH' && r.url().includes('/api/users/me') && sent.push(r.url()));
    await loginUI(page, buyer);
    await page.goto(PROFILE, { waitUntil: 'load', timeout: 60_000 });
    await ready(page);
    await page.getByLabel('New password').first().fill('short');
    await page.locator('[data-profile-save]').click();
    await expect(page.getByRole('alert').first()).toContainText(/8 characters/);
    expect(sent).toEqual([]);
    await page.getByLabel('New password').first().fill('NewPassw0rd!');
    await page.locator('[data-profile-save]').click();
    await expect.poll(async () => (await api.post('/api/auth/login', { data: { email: buyer.email, password: 'NewPassw0rd!' } })).status(), { timeout: 15_000 }).toBe(200);
    expect((await api.post('/api/auth/login', { data: { email: buyer.email, password: buyer.password } })).status()).toBe(401);
  });

  test('a photo upload sets the avatar', async ({ page, buyer }) => {
    await loginUI(page, buyer);
    await page.goto(PROFILE, { waitUntil: 'load', timeout: 60_000 });
    await ready(page);
    await page.locator('[data-profile-photo-input]').setInputFiles({ name: 'me.png', mimeType: 'image/png', buffer: PNG });
    await expect.poll(async () => (await db().user.findUnique({ where: { id: buyer.id } })).avatarUrl, { timeout: 20_000 }).toBeTruthy();
  });

  test('a buyer becomes a seller and the offer goes away', async ({ page, buyer }) => {
    await loginUI(page, buyer);
    await page.goto(PROFILE, { waitUntil: 'load', timeout: 60_000 });
    await ready(page);
    await page.locator('[data-profile-upgrade]').click();
    await page.locator('[data-profile-confirm] [data-modal-confirm]').click();
    await expect(page.locator('[data-profile-seller]')).toHaveCount(0, { timeout: 20_000 });
    expect((await db().user.findUnique({ where: { id: buyer.id } })).role).toBe('SELLER');
  });

  test('Log out ends the session and lands on log in', async ({ page, buyer }) => {
    await loginUI(page, buyer);
    await page.goto(PROFILE, { waitUntil: 'load', timeout: 60_000 });
    await ready(page);
    await page.locator('[data-profile-logout]').click();
    await page.waitForURL(/\/auth\/login/, { timeout: 20_000 });
    await page.goto(PROFILE, { waitUntil: 'load', timeout: 60_000 });
    await ready(page, 'signed-out');
  });
});
