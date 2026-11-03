import type { APIRequestContext, Page } from '@playwright/test';
import { API_URL, expect, makeWorld, purgeUsers, register, test, type Account, type World } from '../_works';

/**
 * components/top-up-form works check (design/references/components/top-up-form/NOTES.md): the form on
 * the harness's live cell (?live=topup) against the real API and DB. A valid amount creates a real
 * pending request in centavos and leaves the balance alone; chips fill the field; bad entries are
 * refused in the page with no request sent; the API's refusals (409, 503, offline) are shown as
 * written and create nothing; the receipt's reference is copied, and only an admin's approval
 * raises the balance, by exactly the amount.
 */

test.describe.configure({ mode: 'serial', timeout: 90_000 });

const created: string[] = [];
let api: APIRequestContext;
let world: World;
let buyer: Account;
let crowded: Account;

test.beforeAll(async ({ playwright }) => {
  test.setTimeout(120_000);
  api = await playwright.request.newContext({ baseURL: API_URL });
  world = makeWorld(api);
  buyer = await register(api, 'BUYER', created);
  crowded = await register(api, 'BUYER', created);
});

test.afterAll(async () => {
  await purgeUsers(created);
  await api?.dispose();
});

async function signIn(page: Page, who: Account) {
  const login = await page.request.post(`${API_URL}/api/auth/login`, { data: { email: who.email, password: who.password } });
  expect(login.status()).toBe(200);
}

const cell = (page: Page) => page.locator('[data-live-topup-cell="in"]');
const form = (page: Page) => cell(page).locator('[data-top-up="form"]');
const receipt = (page: Page) => cell(page).locator('[data-top-up="receipt"]');
const amountField = (page: Page) => form(page).locator('input[name="amount"]');
const submit = (page: Page) => form(page).locator('[data-top-up-submit]');
const summary = (page: Page) => form(page).locator('[data-error-summary]');

async function open(page: Page) {
  await page.goto('/harness/components/top-up-form?live=topup', { waitUntil: 'load', timeout: 60_000 });
  await expect(form(page)).toBeVisible({ timeout: 30_000 });
}

/** Counts the POSTs the form sends to the real top-up route. */
function countPosts(page: Page) {
  const seen = { n: 0, bodies: [] as unknown[] };
  page.on('request', (r) => {
    if (r.method() === 'POST' && /\/api\/wallet\/top-up$/.test(r.url())) {
      seen.n += 1;
      seen.bodies.push(r.postDataJSON());
    }
  });
  return seen;
}

async function payments(who: Account) {
  const body = await (await api.get('/api/wallet/payments?limit=100', { headers: who.headers })).json();
  return body.payments as { id: string; checkoutSessionId: string; amount: string; status: string }[];
}

test.describe('top-up form', () => {
  test('a valid amount sends centavos and creates a real pending request; the balance does not move', async ({ page }) => {
    await signIn(page, buyer);
    const before = await world.balance(buyer);
    const posts = countPosts(page);
    await open(page);

    await amountField(page).fill('500');
    await expect(form(page).locator('[data-summary-amount]')).toHaveAttribute('data-summary-amount', '500.00');
    await submit(page).click();
    await expect(receipt(page)).toBeVisible({ timeout: 20_000 });

    expect(posts.n).toBe(1);
    expect(posts.bodies[0]).toEqual({ amount: 50000 });
    const reference = (await receipt(page).getAttribute('data-receipt-reference'))!;
    expect(reference).toMatch(/^UT-[A-Z0-9]{6}$/);
    const rows = await payments(buyer);
    const row = rows.find((p) => p.checkoutSessionId === reference);
    expect(row, JSON.stringify(rows)).toBeTruthy();
    expect(row!.status).toBe('pending');
    expect(Number(row!.amount)).toBe(500);
    expect(await world.balance(buyer)).toBe(before);

    const text = await receipt(page).innerText();
    expect(text).toContain('Send ₱500.00 by GCash');
    expect(text).toContain('What happens next');
    expect(text).toContain('Your balance changes when an admin approves it');
    expect(text.toLowerCase()).not.toMatch(/\b(paid|credited|added to)\b/);
  });

  test('chips fill the field, the field\'s value is what is sent, and the limits come from payment-options', async ({ page }) => {
    await signIn(page, buyer);
    const options = await (await api.get('/api/wallet/payment-options', { headers: buyer.headers })).json();
    const posts = countPosts(page);
    await open(page);

    await expect(form(page)).toContainText(`₱${options.minAmount.toLocaleString('en-PH')} to ₱${options.maxAmount.toLocaleString('en-PH')}`);
    const chip = form(page).locator('[data-preset="1000"]');
    await expect(chip).toHaveAttribute('aria-pressed', 'false');
    await chip.click();
    await expect(amountField(page)).toHaveValue('1000');
    await expect(chip).toHaveAttribute('aria-pressed', 'true');
    await amountField(page).fill('1250.50');
    await expect(chip).toHaveAttribute('aria-pressed', 'false');
    await submit(page).click();
    await expect(receipt(page)).toBeVisible({ timeout: 20_000 });
    expect(posts.bodies).toEqual([{ amount: 125050 }]);
    const reference = (await receipt(page).getAttribute('data-receipt-reference'))!;
    expect(Number((await payments(buyer)).find((p) => p.checkoutSessionId === reference)!.amount)).toBe(1250.5);
  });

  test('bad entries are refused in the page, with the error summary, and nothing is sent', async ({ page }) => {
    await signIn(page, buyer);
    const posts = countPosts(page);
    await open(page);
    const cases: [string, string][] = [
      ['', 'Enter how much you want to add'],
      ['50', 'Enter at least ₱100'],
      ['10001', 'Enter ₱10,000 or less'],
      ['five hundred', 'Enter the amount in numbers'],
      ['500.555', 'at most two decimal places'],
    ];
    for (const [value, message] of cases) {
      await amountField(page).fill(value);
      await submit(page).click();
      await expect(summary(page)).toBeVisible();
      await expect(summary(page)).toContainText(message);
      await expect(summary(page)).toBeFocused();
      await expect(form(page).locator('[data-field-error]')).toContainText(message);
      await expect(amountField(page)).toHaveAttribute('aria-invalid', 'true');
    }
    await summary(page).locator('[data-summary-link="amount"]').click();
    await expect(amountField(page)).toBeFocused();
    expect(posts.n).toBe(0);
  });

  test('the API\'s refusals are shown as written and create nothing: 409, 503, offline', async ({ page }) => {
    await signIn(page, crowded);
    for (let i = 0; i < 3; i++) {
      const res = await api.post('/api/wallet/top-up', { headers: crowded.headers, data: { amount: 10000 } });
      expect(res.status()).toBe(201);
    }
    const waiting = (await payments(crowded)).length;
    expect(waiting).toBe(3);

    await open(page);
    await amountField(page).fill('300');
    await submit(page).click();
    await expect(summary(page)).toBeVisible({ timeout: 20_000 });
    const apiSays = await api.post('/api/wallet/top-up', { headers: crowded.headers, data: { amount: 30000 } });
    expect(apiSays.status()).toBe(409);
    const reason = (await apiSays.json()).message as string;
    await expect(summary(page).locator('[data-summary-message]')).toHaveText(reason);
    await expect(receipt(page)).toHaveCount(0);
    expect((await payments(crowded)).length).toBe(3);

    // 503: the same form, the API says no account is set up.
    await page.route('**/api/wallet/top-up', (route) =>
      route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ message: 'Top-ups are not available right now' }) }),
    );
    await submit(page).click();
    await expect(summary(page).locator('[data-summary-message]')).toHaveText('Top-ups are not available right now');
    await page.unroute('**/api/wallet/top-up');

    // Offline.
    await page.route('**/api/wallet/top-up', (route) => route.abort('internetdisconnected'));
    await submit(page).click();
    await expect(summary(page).locator('[data-summary-message]')).toContainText('offline');
    await expect(receipt(page)).toHaveCount(0);
    await page.unroute('**/api/wallet/top-up');
    expect((await payments(crowded)).length).toBe(3);
  });

  test('Copy puts the reference on the clipboard and announces it; only an admin\'s approval raises the balance, by the amount', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    const who = await register(api, 'BUYER', created);
    await signIn(page, who);
    await open(page);
    await amountField(page).fill('200');
    await submit(page).click();
    await expect(receipt(page)).toBeVisible({ timeout: 20_000 });
    const reference = (await receipt(page).getAttribute('data-receipt-reference'))!;

    await receipt(page).getByRole('button', { name: /Copy code/ }).click();
    await expect(receipt(page).locator('[data-copy-state="copied"]')).toBeVisible();
    await expect(receipt(page).locator('[data-copy-status]')).toHaveText('Code copied');
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(reference);
    await expect(receipt(page).locator('[data-receipt-wallet]')).toHaveAttribute('href', '/wallet');

    expect(await world.balance(who)).toBe(0);
    const row = (await payments(who)).find((p) => p.checkoutSessionId === reference)!;
    const approve = await api.post(`/api/wallet/admin/top-ups/${row.id}/approve`, { headers: await world.asAdmin(), data: { adminNotes: 'works top-up-form' } });
    expect(approve.status()).toBe(200);
    expect(await world.balance(who)).toBe(200);
    expect((await payments(who)).find((p) => p.id === row.id)!.status).toBe('paid');
  });
});
