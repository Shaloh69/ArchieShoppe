import type { APIRequestContext, Page } from '@playwright/test';
import { API_URL, expect, makeWorld, purgeUsers, register, test, type Account, type World } from '../_works';

/**
 * components/cashout-form works check (design/references/components/cashout-form/NOTES.md): the form on
 * the harness's live cell (?live=cashout) against the real API and DB. A valid request creates a real
 * PENDING row and debits the wallet at once; method cards and "Cash out all" send what they show; bad
 * entries are refused in the page with no request sent; the API's own refusal (insufficient balance)
 * and offline are shown as written and change nothing; an admin's approve keeps the debit, a deny
 * returns the amount.
 */

test.describe.configure({ mode: 'serial', timeout: 90_000 });

const created: string[] = [];
let api: APIRequestContext;
let world: World;

test.beforeAll(async ({ playwright }) => {
  api = await playwright.request.newContext({ baseURL: API_URL });
  world = makeWorld(api);
});

test.afterAll(async () => {
  await purgeUsers(created);
  await api?.dispose();
});

async function funded(pesos: number) {
  const who = await register(api, 'BUYER', created);
  if (pesos > 0) await world.fund(who, pesos);
  return who;
}

async function signIn(page: Page, who: Account) {
  const login = await page.request.post(`${API_URL}/api/auth/login`, { data: { email: who.email, password: who.password } });
  expect(login.status()).toBe(200);
}

const cell = (page: Page) => page.locator('[data-live-cashout-cell="in"]');
const form = (page: Page) => cell(page).locator('[data-cashout="form"]');
const received = (page: Page) => cell(page).locator('[data-cashout="received"]');
const field = (page: Page, name: string) => form(page).locator(`input[name="${name}"]`);
const submit = (page: Page) => form(page).locator('[data-cashout-submit]');
const summary = (page: Page) => form(page).locator('[data-error-summary]');
const method = (page: Page, value: string) => form(page).locator(`[data-card="${value}"]`);

async function open(page: Page) {
  await page.goto('/harness/components/cashout-form?live=cashout', { waitUntil: 'load', timeout: 60_000 });
  await expect(form(page)).toBeVisible({ timeout: 30_000 });
}

async function fill(page: Page, v: { amount?: string; method: string; number: string; name: string }) {
  if (v.amount !== undefined) await field(page, 'amount').fill(v.amount);
  await method(page, v.method).click();
  await field(page, 'accountNumber').fill(v.number);
  await field(page, 'accountName').fill(v.name);
}

/** Counts the POSTs the form sends to the real cash-out route. */
function countPosts(page: Page) {
  const seen = { n: 0, bodies: [] as unknown[] };
  page.on('request', (r) => {
    if (r.method() === 'POST' && /\/api\/wallet\/cashout$/.test(r.url())) {
      seen.n += 1;
      seen.bodies.push(r.postDataJSON());
    }
  });
  return seen;
}

async function cashouts(who: Account) {
  const body = await (await api.get('/api/wallet/cashouts?limit=100', { headers: who.headers })).json();
  return body.requests as { id: string; amount: string; method: string; accountNumber: string; accountName: string; status: string }[];
}

test.describe('cash-out form', () => {
  test('a valid request creates a real PENDING row and debits the wallet at once', async ({ page }) => {
    const who = await funded(1000);
    await signIn(page, who);
    const posts = countPosts(page);
    await open(page);

    await expect(form(page)).toContainText('Available ₱1,000.00');
    await fill(page, { amount: '300', method: 'GCASH', number: '09171234567', name: 'Juan Dela Cruz' });
    await expect(form(page).locator('[data-summary-amount]')).toHaveAttribute('data-summary-amount', '300.00');
    await expect(form(page).locator('[data-summary-after]')).toHaveText('₱700.00');
    await submit(page).click();
    await expect(received(page)).toBeVisible({ timeout: 20_000 });

    expect(posts.n).toBe(1);
    expect(posts.bodies[0]).toEqual({ amount: 300, method: 'GCASH', accountNumber: '09171234567', accountName: 'Juan Dela Cruz' });
    const id = (await received(page).getAttribute('data-request-id'))!;
    const row = (await cashouts(who)).find((r) => r.id === id);
    expect(row, 'the row the panel names').toBeTruthy();
    expect(row).toMatchObject({ status: 'PENDING', method: 'GCASH', accountNumber: '09171234567', accountName: 'Juan Dela Cruz' });
    expect(Number(row!.amount)).toBe(300);
    expect(await world.balance(who)).toBe(700);

    const text = await received(page).innerText();
    expect(text).toContain('Cash-out requested');
    expect(text).toContain('₱300.00');
    await expect(received(page).locator('[data-received-balance]')).toHaveText('₱700.00');
    await expect(received(page).locator('[data-received-wallet]')).toHaveAttribute('href', '/wallet');
    expect(text.toLowerCase()).not.toMatch(/\b(sent to you|paid|withdrawn|successful)\b/);
  });

  test('each method card is selectable and sends its own method; "Cash out all" fills the balance and empties the wallet', async ({ page }) => {
    const who = await funded(400);
    await signIn(page, who);
    const posts = countPosts(page);
    await open(page);

    for (const [value, label] of [['GCASH', 'GCash number'], ['MAYA', 'Maya number'], ['BANK', 'Account number']] as const) {
      await method(page, value).click();
      await expect(method(page, value).locator('input')).toBeChecked();
      await expect(form(page).getByLabel(label)).toBeVisible();
    }
    const all = form(page).locator('[data-cashout-all]');
    await expect(all).toHaveAttribute('aria-pressed', 'false');
    await all.click();
    await expect(field(page, 'amount')).toHaveValue('400');
    await expect(all).toHaveAttribute('aria-pressed', 'true');
    await field(page, 'accountNumber').fill('0123456789');
    await field(page, 'accountName').fill('Juan Dela Cruz');
    await submit(page).click();
    await expect(received(page)).toBeVisible({ timeout: 20_000 });

    expect(posts.bodies).toEqual([{ amount: 400, method: 'BANK', accountNumber: '0123456789', accountName: 'Juan Dela Cruz' }]);
    const rows = await cashouts(who);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ method: 'BANK', status: 'PENDING' });
    expect(await world.balance(who)).toBe(0);
  });

  test('bad entries are refused in the page, with the error summary, and nothing is sent', async ({ page }) => {
    const who = await funded(500);
    await signIn(page, who);
    const posts = countPosts(page);
    await open(page);

    // Nothing entered: every field is named.
    await submit(page).click();
    await expect(summary(page)).toBeVisible();
    await expect(summary(page)).toBeFocused();
    for (const key of ['amount', 'method', 'accountNumber', 'accountName']) await expect(summary(page).locator(`[data-summary-link="${key}"]`)).toBeVisible();

    const amounts: [string, string][] = [
      ['50', 'Enter at least ₱100'],
      ['500.555', 'at most two decimal places'],
      ['five hundred', 'Enter the amount in numbers'],
      ['600', 'You have ₱500.00 available'],
      ['60000', 'Enter ₱50,000 or less'],
    ];
    await method(page, 'GCASH').click();
    await field(page, 'accountNumber').fill('09171234567');
    await field(page, 'accountName').fill('Juan Dela Cruz');
    for (const [value, message] of amounts) {
      await field(page, 'amount').fill(value);
      await submit(page).click();
      await expect(summary(page)).toContainText(message);
      await expect(field(page, 'amount')).toHaveAttribute('aria-invalid', 'true');
    }

    await field(page, 'amount').fill('200');
    await field(page, 'accountNumber').fill('123');
    await submit(page).click();
    await expect(summary(page)).toContainText('at least 5 characters');
    await field(page, 'accountNumber').fill('09171234567');
    await field(page, 'accountName').fill('J');
    await submit(page).click();
    await expect(summary(page)).toContainText('name on the account');

    await summary(page).locator('[data-summary-link="accountName"]').click();
    await expect(field(page, 'accountName')).toBeFocused();
    expect(posts.n).toBe(0);
    expect((await cashouts(who)).length).toBe(0);
    expect(await world.balance(who)).toBe(500);
  });

  test('the API\'s own refusal and offline are shown as written and change nothing', async ({ page }) => {
    const who = await funded(200);
    await signIn(page, who);
    // The page believes the wallet is fuller than it is, so the real API is the one that refuses.
    await page.route('**/api/wallet/balance', (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ balance: '99999.00' }) }),
    );
    const posts = countPosts(page);
    await open(page);
    await fill(page, { amount: '500', method: 'MAYA', number: '09171234567', name: 'Juan Dela Cruz' });
    await submit(page).click();
    await expect(summary(page).locator('[data-summary-message]')).toHaveText('Insufficient wallet balance', { timeout: 20_000 });
    expect(posts.n).toBe(1);
    await expect(received(page)).toHaveCount(0);
    expect((await cashouts(who)).length).toBe(0);
    expect(await world.balance(who)).toBe(200);

    await page.route('**/api/wallet/cashout', (route) => route.abort('internetdisconnected'));
    await submit(page).click();
    await expect(summary(page).locator('[data-summary-message]')).toContainText('offline');
    await expect(received(page)).toHaveCount(0);
    await page.unroute('**/api/wallet/cashout');
    expect((await cashouts(who)).length).toBe(0);
    expect(await world.balance(who)).toBe(200);
  });

  test('under ₱100 there is nothing to cash out: the form says so and sends nothing', async ({ page }) => {
    const who = await funded(0);
    await signIn(page, who);
    const posts = countPosts(page);
    await open(page);
    await expect(form(page).locator('[data-cashout-nothing]')).toContainText('You need at least ₱100');
    await expect(submit(page)).toBeDisabled();
    await expect(field(page, 'amount')).toBeDisabled();
    expect(posts.n).toBe(0);
  });

  test('an admin approving keeps the debit; denying returns the amount, and only then', async ({ page }) => {
    const who = await funded(600);
    await signIn(page, who);
    await open(page);
    await fill(page, { amount: '250', method: 'GCASH', number: '09171234567', name: 'Juan Dela Cruz' });
    await submit(page).click();
    await expect(received(page)).toBeVisible({ timeout: 20_000 });
    const first = (await received(page).getAttribute('data-request-id'))!;

    await received(page).getByRole('button', { name: 'Request another' }).click();
    await expect(form(page)).toBeVisible();
    await expect(form(page)).toContainText('Available ₱600.00');
    await fill(page, { amount: '100', method: 'BANK', number: '0123456789', name: 'Juan Dela Cruz' });
    await submit(page).click();
    await expect(received(page)).toBeVisible({ timeout: 20_000 });
    const second = (await received(page).getAttribute('data-request-id'))!;
    expect(await world.balance(who)).toBe(250);

    const admin = await world.asAdmin();
    expect((await api.post(`/api/cashouts/${first}/approve`, { headers: admin, data: { adminNotes: 'works cashout-form' } })).status()).toBe(200);
    expect(await world.balance(who)).toBe(250);
    expect((await cashouts(who)).find((r) => r.id === first)!.status).toBe('PAID');

    expect((await api.post(`/api/cashouts/${second}/deny`, { headers: admin, data: { adminNotes: 'works cashout-form' } })).status()).toBe(200);
    expect(await world.balance(who)).toBe(350);
    expect((await cashouts(who)).find((r) => r.id === second)!.status).toBe('DENIED');
  });
});
