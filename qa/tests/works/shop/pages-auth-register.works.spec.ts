import type { Page } from '@playwright/test';
import { db, expect, test } from '../_works';

/**
 * pages/shop-auth-register works check, against the real local API and DB (follow-up of pages/shop-auth-login).
 * 1 invalid / short / mismatched entries are refused with 0 register requests; 2 a real registration writes the user row with
 * the chosen role and a hashed password, then offers Log in; 3 a taken email is said on the email field (the API's 409) and
 * writes nothing; 4 the new account can log in; 5 the strength line follows the password.
 */

test.describe.configure({ mode: 'serial', timeout: 120_000 });

const REGISTER = process.env.REGISTER_PATH ?? '/harness/pages/shop-auth-register';

async function open(page: Page) {
  await page.goto(REGISTER, { waitUntil: 'load', timeout: 60_000 });
  await expect(page.locator('[data-register-form]')).toBeVisible({ timeout: 30_000 });
}
const f = (p: Page, name: string) => p.locator(`input[name="${name}"]`);

test.describe('register', () => {
  test('bad entries are refused before anything is sent; strength follows the password', async ({ page }) => {
    const sent: string[] = [];
    page.on('request', (r) => r.url().includes('/api/auth/register') && sent.push(r.url()));
    await open(page);
    await page.locator('[data-register-submit]').click();
    const summary = page.locator('[data-error-summary]');
    await expect(summary).toContainText('full name');
    await expect(summary).toContainText('Enter your email.');
    await expect(summary).toContainText('at least 8');
    await f(page, 'fullName').fill('Juan dela Cruz');
    await f(page, 'email').fill('juan@uclm.edu.ph');
    await f(page, 'password').fill('abc');
    await expect(page.locator('[data-register-strength]')).toContainText('Too short');
    await f(page, 'password').fill('Longer-Pass-123!');
    await expect(page.locator('[data-register-strength]')).toHaveAttribute('data-strength', '3');
    await f(page, 'confirm').fill('Different-1234');
    await page.locator('[data-register-submit]').click();
    await expect(summary).toContainText('not the same');
    expect(sent).toHaveLength(0);
  });

  test('a real registration writes the row, offers Log in, and the account can log in; a taken email is refused', async ({ page, api, created }) => {
    const email = `works-register-${Date.now()}@demo.com`;
    await open(page);
    await f(page, 'fullName').fill('Works Register');
    await f(page, 'email').fill(email);
    await f(page, 'password').fill('Works-Pass-123');
    await f(page, 'confirm').fill('Works-Pass-123');
    await page.getByRole('radio', { name: /Seller/ }).check();
    await page.locator('[data-register-submit]').click();
    await expect(page.locator('[data-register-done]')).toContainText(email, { timeout: 20_000 });

    const row = await db().user.findUnique({ where: { email } });
    expect(row).toBeTruthy();
    created.push(row!.id);
    expect(row!.role).toBe('SELLER');
    expect(row!.fullName).toBe('Works Register');
    expect(row!.passwordHash).not.toContain('Works-Pass-123');

    const login = await api.post('/api/auth/login', { data: { email, password: 'Works-Pass-123' } });
    expect(login.status()).toBe(200);

    await open(page);
    await f(page, 'fullName').fill('Works Register Again');
    await f(page, 'email').fill(email);
    await f(page, 'password').fill('Works-Pass-123');
    await f(page, 'confirm').fill('Works-Pass-123');
    await page.locator('[data-register-submit]').click();
    await expect(page.locator('[data-error-summary]')).toContainText('already has an account', { timeout: 20_000 });
    expect(await db().user.count({ where: { email } })).toBe(1);
  });
});
