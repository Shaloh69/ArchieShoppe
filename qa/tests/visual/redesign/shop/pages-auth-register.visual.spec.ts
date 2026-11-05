import type { Page } from '@playwright/test';
import { shot, test, withState } from '../_redesign';

/**
 * pages/shop-auth-register (Phase 5D): the form's default, field errors, a taken email (the API's 409) and the created state at
 * every shop viewport with the reduced-motion twin, from frozen shelf data. Reference: design/references/pages/shop-auth-login/
 */

const REGISTER = process.env.REGISTER_PATH ?? '/harness/pages/shop-auth-register';
const REQUESTS = { '/api/items/summary': 'summary', '/api/lockers': 'lockers', '/api/config/platform-fee': 'fee' };

async function open(page: Page) {
  await withState(page, 'shop/pages/auth-register', 'populated', REQUESTS);
  await page.goto(REGISTER, { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-auth-shelf="ready"]').waitFor({ timeout: 30_000 });
}
const fill = async (page: Page) => {
  await page.locator('input[name="fullName"]').fill('Juan dela Cruz');
  await page.locator('input[name="email"]').fill('juan@uclm.edu.ph');
  await page.locator('input[name="password"]').fill('Longer-Pass-123!');
  await page.locator('input[name="confirm"]').fill('Longer-Pass-123!');
};

test('register default', { tag: '@pages/shop-auth-register' }, async ({ page }) => {
  await open(page);
  await shot(page, 'shop-auth-register-default');
});

test('register field errors', { tag: '@pages/shop-auth-register' }, async ({ page }) => {
  await open(page);
  await page.locator('input[name="password"]').fill('abc');
  await page.locator('[data-register-submit]').click();
  await page.locator('[data-error-summary]').waitFor();
  await shot(page, 'shop-auth-register-field-errors');
});

test('register email taken', { tag: '@pages/shop-auth-register' }, async ({ page }) => {
  await page.route('**/api/auth/register', (r) => r.fulfill({ status: 409, json: { message: 'Email already in use' } }));
  await open(page);
  await fill(page);
  await page.locator('[data-register-submit]').click();
  await page.locator('[data-error-summary]').waitFor();
  await shot(page, 'shop-auth-register-taken');
});

test('register created', { tag: '@pages/shop-auth-register' }, async ({ page }) => {
  await page.route('**/api/auth/register', (r) => r.fulfill({ status: 201, json: { user: { id: 'x', email: 'juan@uclm.edu.ph', role: 'BUYER' } } }));
  await open(page);
  await fill(page);
  await page.locator('[data-register-submit]').click();
  await page.locator('[data-register-done]').waitFor();
  await shot(page, 'shop-auth-register-created');
});
