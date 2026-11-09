import type { Page } from '@playwright/test';
import { expect, test } from '../_works';

/**
 * pages/shop-auth-login works check, against the real local API and DB (design/references/pages/shop-auth-login/NOTES.md).
 * 1 the shelf pane shows the API's real numbers; 2 empty / malformed fields are refused with 0 requests and the summary links
 * focus the field; 3 a wrong password is refused with one message that does not say which half was wrong; 4 a real account
 * signs in and lands on /browse, or on ?next= when it is a same-origin path, and an off-site ?next= is ignored;
 * 5 Show / Hide works; 6 Forgot and Create-an-account links go where they say.
 */

test.describe.configure({ mode: 'serial', timeout: 120_000 });

const LOGIN = process.env.LOGIN_PATH ?? '/harness/pages/shop-auth-login';

async function open(page: Page, query = '') {
  await page.goto(`${LOGIN}${query}`, { waitUntil: 'load', timeout: 60_000 });
  await expect(page.locator('[data-login-form]')).toBeVisible({ timeout: 30_000 });
}
const email = (p: Page) => p.locator('input[name="email"]');
const password = (p: Page) => p.locator('input[name="password"]');

test.describe('login', () => {
  test('the shelf shows the real numbers', async ({ page, api }) => {
    const summary = await (await api.get('/api/items/summary')).json();
    const { slots } = await (await api.get('/api/lockers')).json();
    const { feePct } = await (await api.get('/api/config/platform-fee')).json();
    await open(page);
    await expect(page.locator('[data-auth-shelf]')).toHaveAttribute('data-auth-shelf', 'ready', { timeout: 15_000 });
    await expect(page.locator('[data-auth-fact="items"]')).toContainText(String(summary.total));
    await expect(page.locator('[data-auth-fact="lockers"]')).toContainText(`${slots.filter((s: any) => s.status === 'EMPTY').length}/${slots.length}`);
    await expect(page.locator('[data-auth-fact="fee"]')).toContainText(`${feePct}%`);
    expect(await page.locator('main').innerText()).not.toMatch(/verified/i);
  });

  test('empty and malformed fields are refused before anything is sent', async ({ page }) => {
    const sent: string[] = [];
    page.on('request', (r) => r.url().includes('/api/auth/login') && sent.push(r.url()));
    await open(page);
    await page.locator('[data-login-submit]').click();
    const summary = page.locator('[data-error-summary]');
    await expect(summary).toContainText('Enter your email.');
    await expect(summary).toContainText('Enter your password.');
    await email(page).fill('not-an-email');
    await password(page).fill('x');
    await page.locator('[data-login-submit]').click();
    await expect(summary).toContainText('Enter an email like');
    await summary.locator('[data-summary-link="email"]').click();
    await expect(email(page)).toBeFocused();
    expect(sent).toHaveLength(0);
  });

  test('a wrong password is refused with one message', async ({ page, buyer }) => {
    await open(page);
    await email(page).fill(buyer.email);
    await password(page).fill('Wrong-password-1');
    await page.locator('[data-login-submit]').click();
    const msg = page.locator('[data-summary-message]');
    await expect(msg).toBeVisible({ timeout: 15_000 });
    expect((await msg.innerText()).toLowerCase()).not.toMatch(/password is (wrong|incorrect)|no account|email not found/);
    await expect(page).toHaveURL(new RegExp(`${LOGIN.replace(/\//g, '\/')}`));
  });

  test('a real account signs in; ?next= is honoured for same-origin paths only', async ({ page, buyer }) => {
    await open(page, '?next=/wallet');
    await email(page).fill(buyer.email);
    await password(page).fill(buyer.password);
    await page.locator('[data-login-submit]').click();
    await page.waitForURL((u) => u.pathname === '/wallet', { timeout: 30_000 });

    const ctx = page.context();
    await ctx.clearCookies();
    await page.evaluate(() => { try { localStorage.clear(); sessionStorage.clear(); } catch {} });
    await open(page, '?next=//evil.example');
    await email(page).fill(buyer.email);
    await password(page).fill(buyer.password);
    await page.locator('[data-login-submit]').click();
    await page.waitForURL((u) => u.pathname === '/browse', { timeout: 30_000 });
    expect(new URL(page.url()).origin).toBe(new URL(LOGIN, page.url()).origin);
    expect(new URL(page.url()).pathname).toBe('/browse');
  });

  test('Show / Hide, Forgot and Create an account', async ({ page }) => {
    await open(page);
    await password(page).fill('secret-123');
    await expect(password(page)).toHaveAttribute('type', 'password');
    await page.getByRole('button', { name: /show/i }).click();
    await expect(password(page)).toHaveAttribute('type', 'text');
    await expect(page.locator('[data-login-forgot]')).toHaveAttribute('href', '/auth/forgot');
    await expect(page.locator('[data-login-register]')).toHaveAttribute('href', '/auth/register');
  });

  // Phase 5E E8.3: an admin deactivated the account (real API). The form says so plainly and nothing signs in.
  test('a deactivated account is told so at sign-in, and ?deactivated=1 shows the same notice', async ({ page, api, buyer, world }) => {
    const admin = await world.asAdmin();
    expect((await api.post(`/api/users/admin/${buyer.id}/deactivate`, { headers: admin, data: { reason: 'Works check: deactivated sign-in' } })).status()).toBe(200);
    await open(page);
    await email(page).fill(buyer.email);
    await password(page).fill(buyer.password);
    await page.locator('[data-login-submit]').click();
    const notice = page.locator('[data-login-deactivated]');
    await expect(notice).toBeVisible({ timeout: 15_000 });
    await expect(notice).toContainText('This account is deactivated');
    await expect(notice).toContainText('support');
    await expect(page).toHaveURL(new RegExp(`${LOGIN.replace(/\//g, '\/')}`));
    // The reason is admin-facing: never shown to the user.
    await expect(page.getByText('Works check: deactivated sign-in')).toHaveCount(0);
    await open(page, '?deactivated=1');
    await expect(page.locator('[data-login-deactivated]')).toBeVisible();
  });
});
