import type { Page } from '@playwright/test';
import { API_URL, db, expect, expectFocusOrder, test, type Account } from '../_works';

/**
 * shop/components/form-layout works check (design/references/shop/components/form-layout/NOTES.md):
 * a profile form built from the layout parts, against the real API and DB. It saves (the users row,
 * "Saved", a reload); refuses before sending (the error summary takes focus, each link focuses its
 * field, zero requests); shows the API's refusal in the summary and changes nothing; while sending
 * the actions are busy and the fields disabled and a second submit sends nothing; and the keyboard
 * path is the fields, then Cancel, then Save, with Enter submitting.
 */

test.describe.configure({ mode: 'serial' });

async function signIn(page: Page, who: Account) {
  const login = await page.request.post(`${API_URL}/api/auth/login`, { data: { email: who.email, password: who.password } });
  expect(login.status()).toBe(200);
}

const form = (page: Page) => page.locator('[data-live-profile="in"] [data-profile-form]');

async function openProfile(page: Page) {
  await page.goto('/harness/components/form-layout?live=profile', { waitUntil: 'load', timeout: 60_000 });
  await expect(form(page)).toBeVisible({ timeout: 20_000 });
}

/** How many PATCH /api/users/me the page sends. */
function countPatches(page: Page) {
  const seen = { n: 0 };
  page.on('request', (r) => {
    if (r.url().endsWith('/api/users/me') && r.method() === 'PATCH') seen.n++;
  });
  return seen;
}

const nameInRow = async (who: Account) => (await db().user.findUnique({ where: { id: who.id }, select: { fullName: true } })).fullName;

test.describe('form layout', () => {
  test('saves: the row has the new name, "Saved" shows and a reload reads it back', async ({ page, buyer }) => {
    await signIn(page, buyer);
    await openProfile(page);
    const patches = countPatches(page);
    await form(page).getByLabel('Full name').fill('Works Form Renamed');
    await form(page).locator('[data-form-submit]').click();
    await expect(page.locator('[data-live-profile="in"] [data-form-saved]')).toHaveText('Saved', { timeout: 20_000 });
    expect(patches.n).toBe(1);
    expect(await nameInRow(buyer)).toBe('Works Form Renamed');
    await expect(page.locator('[data-live-name]')).toHaveText('Works Form Renamed');
    await page.reload({ waitUntil: 'load' });
    await expect(page.locator('[data-live-name]')).toHaveText('Works Form Renamed', { timeout: 20_000 });
    await expect(form(page).getByLabel('Full name')).toHaveValue('Works Form Renamed');
  });

  test('refuses before sending: the summary takes focus, each link focuses its field, nothing is sent', async ({ page, buyer }) => {
    await signIn(page, buyer);
    await openProfile(page);
    const patches = countPatches(page);
    const name = form(page).getByLabel('Full name');
    const password = form(page).getByLabel(/New password/);
    await name.fill('A');
    await password.fill('short');
    await form(page).locator('[data-form-submit]').click();

    const summary = form(page).locator('[data-error-summary]');
    await expect(summary).toBeVisible();
    await expect(summary).toBeFocused();
    await expect(summary).toHaveAttribute('role', 'alert');
    await expect(summary.locator('a')).toHaveText([/Enter your full name/, /at least 8 characters/]);
    await expect(form(page).locator('[data-field-error]')).toHaveText([/Enter your full name/, /at least 8 characters/]);

    await summary.locator('[data-summary-link="newPassword"]').click();
    await expect(password).toBeFocused();
    await summary.locator('[data-summary-link="fullName"]').click();
    await expect(name).toBeFocused();

    // Pressing Save again with the same mistakes takes focus back to the summary.
    await form(page).locator('[data-form-submit]').click();
    await expect(summary).toBeFocused();

    expect(patches.n).toBe(0);
    expect(await nameInRow(buyer)).toBe('Works Buyer');
  });

  test('the API refuses: its reason is in the summary and the row is unchanged', async ({ page, buyer }) => {
    await signIn(page, buyer);
    await openProfile(page);
    await page.route('**/api/users/me', (route) =>
      route.request().method() === 'PATCH'
        ? route.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ error: 'That name is not allowed', message: 'That name is not allowed' }) })
        : route.continue(),
    );
    await form(page).getByLabel('Full name').fill('Works Refused Name');
    await form(page).locator('[data-form-submit]').click();
    const summary = form(page).locator('[data-error-summary]');
    await expect(summary.locator('[data-summary-message]')).toHaveText('That name is not allowed', { timeout: 20_000 });
    await expect(summary).toBeFocused();
    await expect(form(page).locator('[data-form-saved]')).toHaveCount(0);
    await expect(form(page).getByLabel('Full name')).toHaveValue('Works Refused Name');
    expect(await nameInRow(buyer)).toBe('Works Buyer');
  });

  test('sending: the action is busy and the fields are off; a second submit sends nothing', async ({ page, buyer }) => {
    await signIn(page, buyer);
    await openProfile(page);
    let release!: () => void;
    const held = new Promise<void>((r) => (release = r));
    const patches = countPatches(page);
    await page.route('**/api/users/me', async (route) => {
      if (route.request().method() !== 'PATCH') return route.continue();
      await held;
      return route.continue();
    });
    const name = form(page).getByLabel('Full name');
    await name.fill('Works Slow Name');
    const submit = form(page).locator('[data-form-submit]');
    await submit.click();

    await expect(submit).toHaveAttribute('aria-busy', 'true');
    await expect(form(page)).toHaveAttribute('aria-busy', 'true');
    await expect(name).toBeDisabled();
    await expect(form(page).getByLabel(/New password/)).toBeDisabled();
    await expect(form(page).locator('[data-form-cancel]')).toBeDisabled();

    // A second press (and the implicit submit of Enter) goes nowhere.
    await submit.click({ force: true });
    await page.keyboard.press('Enter');
    await page.waitForTimeout(300);
    expect(patches.n).toBe(1);
    expect(await nameInRow(buyer)).toBe('Works Buyer');

    release();
    await expect(page.locator('[data-live-profile="in"] [data-form-saved]')).toBeVisible({ timeout: 20_000 });
    expect(patches.n).toBe(1);
    expect(await nameInRow(buyer)).toBe('Works Slow Name');
  });

  test('keyboard: fields in reading order, then Cancel, then Save; Enter submits', async ({ page, buyer }) => {
    await signIn(page, buyer);
    await openProfile(page);
    const patches = countPatches(page);
    const name = form(page).getByLabel('Full name');
    await name.focus();
    await expectFocusOrder(page, [/^field-/, 'Show password', 'Cancel', 'Save changes']);

    await name.focus();
    await name.fill('Works Keyboard Name');
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-live-profile="in"] [data-form-saved]')).toBeVisible({ timeout: 20_000 });
    expect(patches.n).toBe(1);
    expect(await nameInRow(buyer)).toBe('Works Keyboard Name');
  });
});
