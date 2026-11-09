import { shot, test, withState, type PageState } from '../_redesign';

/**
 * pages/shop-auth-login (Phase 5D): the sign-in's shelf pane in populated / empty / error / loading, plus the form's own
 * states (field errors after an empty submit, a refused password) at every shop viewport with the reduced-motion twin.
 * Reference: design/references/pages/shop-auth-login/
 */

const LOGIN = process.env.LOGIN_PATH ?? '/harness/pages/shop-auth-login';
const REQUESTS = { '/api/items/summary': 'summary', '/api/lockers': 'lockers', '/api/config/platform-fee': 'fee' };

for (const state of ['populated', 'empty', 'error', 'loading'] as PageState[]) {
  test(`login shelf ${state}`, { tag: '@pages/shop-auth-login' }, async ({ page }) => {
    await withState(page, 'shop/pages/auth-login', state, REQUESTS);
    await page.goto(LOGIN, { waitUntil: 'load', timeout: 60_000 });
    await page.locator('[data-login-form]').waitFor({ timeout: 30_000 });
    if (state !== 'loading') await page.locator(`[data-auth-shelf="${state === 'error' ? 'failed' : 'ready'}"]`).waitFor({ timeout: 30_000 });
    await shot(page, `shop-auth-login-${state}`);
  });
}

test('login field errors', { tag: '@pages/shop-auth-login' }, async ({ page }) => {
  await withState(page, 'shop/pages/auth-login', 'populated', REQUESTS);
  await page.goto(LOGIN, { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-auth-shelf="ready"]').waitFor({ timeout: 30_000 });
  await page.locator('[data-login-submit]').click();
  await page.locator('[data-error-summary]').waitFor();
  await page.locator('input[name="email"]').fill('not-an-email');
  await page.locator('input[name="password"]').fill('hunter2');
  await page.locator('[data-login-submit]').click();
  await page.locator('[data-error-summary] [data-summary-link="email"]').waitFor();
  await shot(page, 'shop-auth-login-field-errors');
});

test('login refused', { tag: '@pages/shop-auth-login' }, async ({ page }) => {
  await withState(page, 'shop/pages/auth-login', 'populated', REQUESTS);
  await page.route('**/api/auth/login', (r) => r.fulfill({ status: 401, json: { message: 'Invalid email or password' } }));
  await page.goto(LOGIN, { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-auth-shelf="ready"]').waitFor({ timeout: 30_000 });
  await page.locator('input[name="email"]').fill('buyer@demo.com');
  await page.locator('input[name="password"]').fill('Wrong-password-1');
  await page.locator('[data-login-submit]').click();
  await page.locator('[data-summary-message]').waitFor();
  await shot(page, 'shop-auth-login-refused');
});

// Phase 5E E8.3: an admin deactivated the account; the API refuses the sign-in with ACCOUNT_DEACTIVATED and the form says so plainly.
test('login refused: account deactivated', { tag: '@pages/shop-auth-login' }, async ({ page }) => {
  await withState(page, 'shop/pages/auth-login', 'populated', REQUESTS);
  await page.route('**/api/auth/login', (r) =>
    r.fulfill({ status: 403, json: { code: 'ACCOUNT_DEACTIVATED', message: 'This account has been deactivated by UniThrift. Contact UniThrift support to ask for a review.' } }),
  );
  await page.goto(LOGIN, { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-auth-shelf="ready"]').waitFor({ timeout: 30_000 });
  await page.locator('input[name="email"]').fill('buyer@demo.com');
  await page.locator('input[name="password"]').fill('Right-password-1');
  await page.locator('[data-login-submit]').click();
  await page.locator('[data-login-deactivated]').waitFor();
  await shot(page, 'shop-auth-login-deactivated');
});
