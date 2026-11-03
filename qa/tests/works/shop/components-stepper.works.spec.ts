import type { Page } from '@playwright/test';
import { API_URL, db, expect, test, type Account } from '../_works';

/**
 * shop/components/stepper works check (design/references/shop/components/stepper/NOTES.md): a
 * three-step listing form (Item, Plan, Review) built from the stepper, the form layout and the
 * gated fields, against the real API and DB. It moves on only when the step is valid; going back
 * keeps what was typed and only a done step is a button; the last step really creates the item
 * (the row, a locker slot) and ends the stepper; the API's refusal is shown and nothing is created;
 * the current step is announced.
 *
 * Serial: one test lists an item, which holds a locker slot.
 */

test.describe.configure({ mode: 'serial' });

async function signIn(page: Page, who: Account) {
  const login = await page.request.post(`${API_URL}/api/auth/login`, { data: { email: who.email, password: who.password } });
  expect(login.status()).toBe(200);
}

const live = (page: Page) => page.locator('[data-live-sell="in"]');
const form = (page: Page) => page.locator('[data-live-form]');
const step = (page: Page, key: string) => page.locator(`[data-live-stepper] [data-step="${key}"]`);

async function openSell(page: Page) {
  await page.goto('/harness/components/stepper?live=sell', { waitUntil: 'load', timeout: 60_000 });
  await expect(live(page)).toBeVisible({ timeout: 20_000 });
  // The plans arrive after the page; the plan step is built from them.
  await expect(step(page, 'item')).toHaveAttribute('data-state', 'current');
}

const TITLE = 'Stepper works lamp';

async function fillItem(page: Page, title = TITLE) {
  await form(page).getByLabel('Title').fill(title);
  await form(page).getByLabel('Description').fill('A desk lamp from the stepper works spec.');
  await form(page).getByLabel(/^Price/).fill('250');
}

async function cheapestPlan(api: import('@playwright/test').APIRequestContext) {
  const body = await (await api.get('/api/lockers/plans')).json();
  const list: { id: string; name: string; price: string }[] = Array.isArray(body) ? body : body.plans;
  return [...list].sort((a, b) => Number(a.price) - Number(b.price))[0];
}

/** Item filled, Next, the cheapest plan chosen, Next: on the Review step. */
async function toReview(page: Page, plan: { name: string }) {
  await fillItem(page);
  await form(page).locator('[data-live-next]').click();
  await expect(step(page, 'plan')).toHaveAttribute('data-state', 'current');
  await form(page).getByRole('radio', { name: plan.name }).check({ force: true });
  await form(page).locator('[data-live-next]').click();
  await expect(step(page, 'review')).toHaveAttribute('data-state', 'current');
}

const itemsOf = async (who: Account) => db().item.findMany({ where: { sellerId: who.id } });

test.describe('stepper', () => {
  test('moves on only when the step is valid, and says what is wrong', async ({ page, seller }) => {
    await signIn(page, seller);
    await openSell(page);
    let posted = 0;
    page.on('request', (r) => {
      if (r.url().endsWith('/api/items') && r.method() === 'POST') posted++;
    });

    // Empty Item step: Next stays, the summary takes focus with the three refusals, the step shows its error.
    await form(page).locator('[data-live-next]').click();
    const summary = form(page).locator('[data-error-summary]');
    await expect(summary).toBeFocused();
    await expect(summary.locator('a')).toHaveText([/title of at least 3/, /at least 10 characters/, /price above 0/]);
    await expect(step(page, 'item')).toHaveAttribute('data-state', 'current');
    await expect(step(page, 'item')).toHaveAttribute('data-error', '');
    await expect(step(page, 'item')).toHaveAttribute('aria-current', 'step');

    // A price over the limit is refused too.
    await fillItem(page);
    await form(page).getByLabel(/^Price/).fill('100001');
    await form(page).locator('[data-live-next]').click();
    await expect(summary.locator('a')).toHaveText([/price above 0/]);
    await expect(step(page, 'item')).toHaveAttribute('data-state', 'current');

    // Valid: the Plan step is current and Item is done.
    await form(page).getByLabel(/^Price/).fill('250');
    await form(page).locator('[data-live-next]').click();
    await expect(step(page, 'plan')).toHaveAttribute('data-state', 'current');
    await expect(step(page, 'item')).toHaveAttribute('data-state', 'done');
    await expect(step(page, 'item')).not.toHaveAttribute('data-error', /.*/);

    // The Plan step needs a plan.
    await form(page).locator('[data-live-next]').click();
    await expect(form(page).locator('[data-error-summary] a')).toHaveText([/Choose how long/]);
    await expect(step(page, 'plan')).toHaveAttribute('data-state', 'current');

    expect(posted).toBe(0);
    expect(await itemsOf(seller)).toHaveLength(0);
  });

  test('going back keeps the input; only a done step is a button', async ({ page, api, seller }) => {
    await signIn(page, seller);
    await openSell(page);
    const plan = await cheapestPlan(api);
    await fillItem(page, 'Stepper back lamp');
    await form(page).locator('[data-live-next]').click();
    await expect(step(page, 'plan')).toHaveAttribute('data-state', 'current');

    // Ahead is not interactive: no button in the Review step, none in the current one.
    await expect(step(page, 'review').locator('button')).toHaveCount(0);
    await expect(step(page, 'plan').locator('button')).toHaveCount(0);
    await expect(step(page, 'item').locator('button')).toHaveCount(1);
    await step(page, 'review').click({ force: true });
    await expect(step(page, 'plan')).toHaveAttribute('data-state', 'current');

    // Pressing the done step goes back with every field as typed, and the plan choice survives going forward again.
    await step(page, 'item').locator('button').click();
    await expect(step(page, 'item')).toHaveAttribute('data-state', 'current');
    await expect(step(page, 'plan')).toHaveAttribute('data-state', 'todo');
    await expect(form(page).getByLabel('Title')).toHaveValue('Stepper back lamp');
    await expect(form(page).getByLabel('Description')).toHaveValue('A desk lamp from the stepper works spec.');
    await expect(form(page).getByLabel(/^Price/)).toHaveValue('250');

    await form(page).locator('[data-live-next]').click();
    await form(page).getByRole('radio', { name: plan.name }).check({ force: true });
    await form(page).locator('[data-live-back]').click();
    await form(page).locator('[data-live-next]').click();
    await expect(form(page).getByRole('radio', { name: plan.name })).toBeChecked();
  });

  test('the API refuses: the reason is shown, the stepper stays on Review and nothing is created', async ({ page, api, seller }) => {
    await signIn(page, seller);
    await openSell(page);
    const plan = await cheapestPlan(api);
    await page.route('**/api/items', (route) =>
      route.request().method() === 'POST'
        ? route.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ error: 'No locker slot is free', message: 'No locker slot is free' }) })
        : route.continue(),
    );
    await toReview(page, plan);
    await form(page).locator('[data-live-next]').click();
    await expect(form(page).locator('[data-summary-message]')).toHaveText('No locker slot is free', { timeout: 20_000 });
    await expect(live(page)).toHaveAttribute('data-live-step', '2');
    await expect(step(page, 'review')).toHaveAttribute('data-state', 'current');
    await expect(page.locator('[data-live-listed]')).toHaveCount(0);
    expect(await itemsOf(seller)).toHaveLength(0);
  });

  test('submits for real: the item and its locker slot exist and the stepper finishes', async ({ page, api, seller, world }) => {
    const plan = await cheapestPlan(api);
    await world.fund(seller, Number(plan.price));
    await signIn(page, seller);
    await openSell(page);
    let posted = 0;
    page.on('request', (r) => {
      if (r.url().endsWith('/api/items') && r.method() === 'POST') posted++;
    });
    await toReview(page, plan);

    // The review says what will be listed.
    await expect(form(page).locator('[data-review="title"]')).toHaveText(TITLE);
    await expect(form(page).locator('[data-review="price"]')).toHaveText('₱250');
    await expect(form(page).locator('[data-review="plan"]')).toContainText(plan.name);

    await form(page).locator('[data-live-next]').click();
    const listed = page.locator('[data-live-listed]');
    await expect(listed).toHaveText('Listed', { timeout: 30_000 });
    expect(posted).toBe(1);

    const rows = await itemsOf(seller);
    expect(rows).toHaveLength(1);
    expect(rows[0].title).toBe(TITLE);
    expect(Number(rows[0].price)).toBe(250);
    expect(rows[0].slotId).toBeTruthy();
    expect(await listed.getAttribute('data-live-listed')).toBe(rows[0].id);

    // The stepper is finished: every step done, the line says so.
    for (const key of ['item', 'plan', 'review']) await expect(step(page, key)).toHaveAttribute('data-state', 'done');
    await expect(page.locator('[data-live-stepper] [data-stepper-line] [role="status"]')).toHaveText('All 3 steps done');
  });

  test('keyboard and announcement: Tab reaches the done step, the current step is announced', async ({ page, seller }) => {
    await signIn(page, seller);
    await openSell(page);
    await fillItem(page, 'Stepper keys lamp');
    await form(page).locator('[data-live-next]').click();
    await expect(step(page, 'plan')).toHaveAttribute('data-state', 'current');

    const status = page.locator('[data-live-stepper] [data-stepper-line] [role="status"]');
    await expect(status).toHaveText('Step 2 of 3: Locker plan');
    await expect(page.locator('[data-live-stepper] [aria-current="step"]')).toHaveCount(1);
    await expect(page.locator('[data-live-stepper] [aria-current="step"]')).toHaveAttribute('data-step', 'plan');

    // The stepper's only tab stop is the done step; Enter on it goes back.
    const stops = await page.locator('[data-live-stepper] button').evaluateAll((els) => els.map((e) => e.getAttribute('data-step-button')));
    expect(stops).toEqual(['item']);
    await step(page, 'item').locator('button').focus();
    await expect(step(page, 'item').locator('button')).toBeFocused();
    await expect(step(page, 'item').locator('button')).toContainText('completed');
    await page.keyboard.press('Enter');
    await expect(step(page, 'item')).toHaveAttribute('data-state', 'current');
    await expect(status).toHaveText('Step 1 of 3: Item details');
  });
});
