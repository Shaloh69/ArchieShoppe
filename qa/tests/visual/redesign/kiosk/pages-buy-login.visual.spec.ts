import { shot, test } from '../_redesign';
import type { Page } from '@playwright/test';

/**
 * pages/kiosk-buy-login (Phase 5D): the real /buy/login at 1080x1920, each with its reduced-motion twin: empty, field errors,
 * refused (a 401), busy (the sign-in held). Reference: design/references/pages/kiosk-buy-login/
 */

async function open(page: Page) {
  await page.goto('/buy/login', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-buy-login]').waitFor();
  await page.waitForFunction(() => {
    const el = document.querySelector('[data-bl-submit]');
    return !!el && Object.keys(el).some((k) => k.startsWith('__reactFiber'));
  });
}

const fill = async (page: Page) => {
  await page.getByLabel('Email', { exact: true }).fill('student@uclm.edu.ph');
  await page.getByLabel('Password', { exact: true }).fill('Demo1234!');
};

test('buy-login empty', { tag: '@pages/kiosk-buy-login' }, async ({ page }) => {
  await open(page);
  await shot(page, 'kiosk-buy-login-empty');
});

test('buy-login field errors', { tag: '@pages/kiosk-buy-login' }, async ({ page }) => {
  await open(page);
  await page.locator('[data-bl-submit]').click();
  await page.locator('[data-field-error]').first().waitFor();
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await shot(page, 'kiosk-buy-login-field-errors');
});

test('buy-login refused', { tag: '@pages/kiosk-buy-login' }, async ({ page }) => {
  await page.route((u) => u.pathname === '/api/auth/login', (r) => r.fulfill({ status: 401, json: { message: 'Invalid credentials' } }));
  await open(page);
  await fill(page);
  await page.locator('[data-bl-submit]').click();
  await page.locator('[data-bl-refused]').waitFor();
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await shot(page, 'kiosk-buy-login-refused');
});

test('buy-login busy', { tag: '@pages/kiosk-buy-login' }, async ({ page }) => {
  await page.route((u) => u.pathname === '/api/auth/login', () => {});
  await open(page);
  await fill(page);
  await page.locator('[data-bl-submit]').click();
  await page.locator('[data-buy-login="busy"]').waitFor();
  await shot(page, 'kiosk-buy-login-busy');
});
