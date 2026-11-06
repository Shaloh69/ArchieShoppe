import { test, expect } from '../_works';
import type { Page } from '@playwright/test';

/**
 * pages/kiosk-buy-login (Phase 5D): sign in to shop at the kiosk, on the real /buy/login against the local API and DB.
 * Reference: design/references/pages/kiosk-buy-login/
 *
 *   1  a real buyer signs in: one POST /api/auth/login, a session that refreshes, and /buy/browse
 *   2  a wrong password: the 401 said in words on the form, still on /buy/login, the email kept
 *   3  empty or malformed fields: each field says why and nothing is sent
 *   4  Back to /buy, Cancel to /welcome; the sign-up QR opens the shop's register page; the 45 s promise is the idle guard's
 *   5  the API down: said in words
 */

async function open(page: Page) {
  await page.goto('/buy/login', { waitUntil: 'load' });
  await page.locator('[data-buy-login="ready"]').waitFor({ timeout: 30_000 });
  await page.waitForFunction(() => {
    const el = document.querySelector('[data-bl-submit]');
    return !!el && Object.keys(el).some((k) => k.startsWith('__reactFiber'));
  });
}

const email = (page: Page) => page.getByLabel('Email', { exact: true });
const password = (page: Page) => page.getByLabel('Password', { exact: true });

test('a real buyer signs in: one login request, a live session, then /buy/browse', async ({ page, buyer }) => {
  await open(page);
  let logins = 0;
  page.on('request', (r) => r.url().endsWith('/api/auth/login') && r.method() === 'POST' && logins++);
  await email(page).fill(buyer.email);
  await password(page).fill(buyer.password);
  const res = page.waitForResponse((r) => r.url().endsWith('/api/auth/login'));
  await page.locator('[data-bl-submit]').click();
  expect((await res).status()).toBe(200);
  await page.waitForURL('**/buy/browse', { timeout: 15_000 });
  expect(logins).toBe(1);
  // The session is real: the refresh cookie gives a token for this buyer.
  const refreshed = await page.request.post('/api/auth/refresh');
  expect(refreshed.status()).toBe(200);
  const me = await page.request.get('/api/auth/me', { headers: { Authorization: `Bearer ${(await refreshed.json()).accessToken}` } });
  expect((await me.json()).user.email).toBe(buyer.email);
});

test('a wrong password: the refusal in words, still here, the email kept', async ({ page, buyer }) => {
  await open(page);
  await email(page).fill(buyer.email);
  await password(page).fill('not-the-password');
  await page.locator('[data-bl-submit]').click();
  await expect(page.locator('[data-bl-refused]')).toHaveText('That email and password do not match an account.');
  await expect(page).toHaveURL(/\/buy\/login$/);
  await expect(email(page)).toHaveValue(buyer.email);
  const refreshed = await page.request.post('/api/auth/refresh');
  expect(refreshed.status(), 'no session was made').not.toBe(200);
});

test('empty and malformed fields: each says why, nothing is sent', async ({ page }) => {
  await open(page);
  let sent = 0;
  page.on('request', (r) => r.url().endsWith('/api/auth/login') && sent++);
  await page.locator('[data-bl-submit]').click();
  await expect(page.getByText('Type the email of your UniThrift account.')).toBeVisible();
  await expect(page.getByText('Type your password (6 characters or more).')).toBeVisible();
  await email(page).fill('not-an-email');
  await password(page).fill('12345');
  await page.locator('[data-bl-submit]').click();
  await expect(page.getByText('Type the email of your UniThrift account.')).toBeVisible();
  await expect(page.getByText('Type your password (6 characters or more).')).toBeVisible();
  expect(sent).toBe(0);
});

test('Back, Cancel, the sign-up QR and the shared-screen promise', async ({ page }) => {
  await open(page);
  const qr = page.locator('.bl-new [data-qr-value]');
  const value = await qr.getAttribute('data-qr-value');
  expect(value).toMatch(/\/auth\/register$/);
  await expect(page.locator('[data-bl-shared]')).toContainText('after 45 seconds without a touch');

  await page.getByRole('button', { name: 'Back' }).click();
  await page.waitForURL((u) => u.pathname === '/buy', { timeout: 15_000 });
  await open(page);
  await page.getByRole('button', { name: 'Cancel' }).click();
  await page.waitForURL('**/welcome', { timeout: 15_000 });
});

test('the API down: said in words', async ({ page }) => {
  await page.route((u) => u.pathname === '/api/auth/login', (r) => r.fulfill({ status: 500, json: { message: 'Internal server error' } }));
  await open(page);
  await email(page).fill('someone@uclm.edu.ph');
  await password(page).fill('Demo1234!');
  await page.locator('[data-bl-submit]').click();
  await expect(page.locator('[data-bl-refused]')).toHaveText('Could not reach UniThrift just now. Try again.');
});
