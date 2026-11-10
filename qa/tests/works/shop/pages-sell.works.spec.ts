import type { Page } from '@playwright/test';
import { db, expect, loginUI, test } from '../_works';
import { withPhotos } from '../../_listing-media';

/**
 * pages/shop-sell works check, against the real local API and DB (design/references/pages/shop-sell/NOTES.md).
 * 1 signed out: the log-in gate; 2 a buyer account can become a seller (role changes in the DB); 3 empty details are refused
 * with nothing sent, a valid form moves on, and the plan step wants a plan; 4 the whole flow creates a DRAFT item with a slot
 * and a seller code equal to the ticket shown, and takes exactly the plan price from the wallet; 5 a short wallet cannot pay and
 * nothing is created; 6 an API refusal is said in the form and the step stays.
 */

test.describe.configure({ mode: 'serial', timeout: 180_000 });

const SELL = process.env.SELL_PATH ?? '/harness/pages/shop-sell';
const ready = (page: Page, state = 'ready') => expect(page.locator('[data-sell-ready]')).toHaveAttribute('data-sell-ready', state, { timeout: 30_000 });

async function fillDetails(page: Page, title = 'Works sell item') {
  await page.getByLabel('Title').fill(title);
  await page.getByLabel('Description').fill('Works fixture description.');
  await page.getByLabel('Price').fill('140');
  await page.locator('[data-sell-next]').click();
}

test.describe('sell', () => {
  test('signed out shows the log-in gate', async ({ page }) => {
    await page.goto(SELL, { waitUntil: 'load', timeout: 60_000 });
    await ready(page, 'signed-out');
    await expect(page.locator('[data-sell-gate="signed-out"]')).toBeVisible();
  });

  test('a buyer account can become a seller', async ({ page, buyer }) => {
    await loginUI(page, buyer);
    await page.goto(SELL, { waitUntil: 'load', timeout: 60_000 });
    await ready(page, 'buyer');
    await page.getByRole('button', { name: 'Become a seller' }).click();
    await expect(page.locator('[data-sell-form="details"]')).toBeVisible({ timeout: 20_000 });
    expect((await db().user.findUnique({ where: { id: buyer.id } })).role).toBe('SELLER');
  });

  test('empty details are refused with nothing sent; the plan step wants a plan', async ({ page, seller }) => {
    const sent: string[] = [];
    page.on('request', (r) => r.method() === 'POST' && r.url().includes('/api/items') && sent.push(r.url()));
    await loginUI(page, seller);
    await page.goto(SELL, { waitUntil: 'load', timeout: 60_000 });
    await ready(page);
    await page.locator('[data-sell-next]').click();
    await expect(page.getByRole('alert').first()).toContainText(/title|describe|price/i);
    await expect(page.locator('[data-sell-form="details"]')).toBeVisible();
    await fillDetails(page);
    await expect(page.locator('[data-sell-form="plan"]')).toBeVisible();
    await page.locator('[data-sell-next]').click();
    await expect(page.getByRole('alert').first()).toContainText(/how long|locker/i);
    expect(sent).toEqual([]);
  });

  test('the whole flow creates a DRAFT with a slot and the code shown, and charges the plan price', async ({ page, api, seller, world }) => {
    const plans = (await (await api.get('/api/lockers/plans')).json()).plans as any[];
    const plan = [...plans].sort((a, b) => Number(a.price) - Number(b.price))[0];
    await world.fund(seller, Number(plan.price) + 100);
    const before = await world.balance(seller);
    await loginUI(page, seller);
    await page.goto(SELL, { waitUntil: 'load', timeout: 60_000 });
    await ready(page);
    await fillDetails(page, 'Works sell flow');
    await page.locator(`[data-sell-plans] input[type="radio"]`).first().check();
    await page.locator('[data-sell-next]').click();
    await expect(page.locator('[data-sell-cost]')).toHaveAttribute('data-sell-cost', Number(plan.price).toFixed(2));
    await expect(page.locator('[data-sell-balance]')).toHaveAttribute('data-sell-balance', before.toFixed(2));
    await page.locator('[data-sell-next="pay"]').click();
    const done = page.locator('[data-sell-created]');
    await expect(done).toBeVisible({ timeout: 45_000 });
    const itemId = (await done.getAttribute('data-sell-created'))!;
    const item = await db().item.findUnique({ where: { id: itemId } });
    expect(item.status).toBe('DRAFT');
    expect(item.slotId).toBeTruthy();
    expect(item.sellerId).toBe(seller.id);
    await expect(page.locator('[data-sell-ticket]')).toContainText(item.sellerCode.split('').join(''));
    expect(await world.balance(seller)).toBeCloseTo(before - Number(plan.price), 2);
  });

  test('a description under 10 characters is refused on the form with nothing sent (it used to reach the API as "Validation error")', async ({ page, seller }) => {
    await loginUI(page, seller);
    await page.goto(SELL, { waitUntil: 'load', timeout: 60_000 });
    await ready(page);
    let posted = 0;
    page.on('request', (r) => r.method() === 'POST' && /\/api\/items$/.test(r.url()) && posted++);
    await page.getByLabel('Title').fill('Ab');
    await page.getByLabel('Description').fill('Good bag');
    await page.getByLabel('Price').fill('140');
    await page.locator('[data-sell-next]').click();
    await expect(page.getByText('The title needs at least 3 characters.').first()).toBeVisible();
    await expect(page.getByText('The description needs at least 10 characters', { exact: false }).first()).toBeVisible();
    expect(posted).toBe(0);
  });

  test('a field the API refuses is named on the form, not a bare "Validation error", and nothing is charged', async ({ page, api, seller, world }) => {
    const plans = (await (await api.get('/api/lockers/plans')).json()).plans as any[];
    const plan = [...plans].sort((a, b) => Number(a.price) - Number(b.price))[0];
    await world.fund(seller, Number(plan.price) + 100);
    const before = await world.balance(seller);
    await page.route(/\/api\/items$/, (r) =>
      r.request().method() === 'POST' ? r.fulfill({ status: 400, json: { message: 'Validation error', errors: { description: ['String must contain at least 10 character(s)'] } } }) : r.continue(),
    );
    await loginUI(page, seller);
    await page.goto(SELL, { waitUntil: 'load', timeout: 60_000 });
    await ready(page);
    await fillDetails(page, 'Works sell field refusal');
    await page.locator(`[data-sell-plans] input[type="radio"]`).first().check();
    await page.locator('[data-sell-next]').click();
    await page.locator('[data-sell-next="pay"]').click();
    await expect(page.getByText('The description needs 10 to 2000 characters', { exact: false }).first()).toBeVisible();
    await expect(page.getByText('nothing was charged', { exact: false }).first()).toBeVisible();
    await expect(page.getByLabel('Description')).toBeVisible();
    expect(await world.balance(seller)).toBeCloseTo(before, 2);
  });

  test('the Others category is offered and is what the created item is saved with', async ({ page, api, seller, world }) => {
    const plans = (await (await api.get('/api/lockers/plans')).json()).plans as any[];
    const plan = [...plans].sort((a, b) => Number(a.price) - Number(b.price))[0];
    await world.fund(seller, Number(plan.price) + 100);
    await loginUI(page, seller);
    await page.goto(SELL, { waitUntil: 'load', timeout: 60_000 });
    await ready(page);
    const options = await page.getByLabel('Category').locator('option').allTextContents();
    expect(options).toEqual(['Clothing', 'Accessories', 'Shoes', 'Tech', 'Others']);
    await page.getByLabel('Category').selectOption('Others');
    await fillDetails(page, 'Works sell others');
    await page.locator(`[data-sell-plans] input[type="radio"]`).first().check();
    await page.locator('[data-sell-next]').click();
    await page.locator('[data-sell-next="pay"]').click();
    const done = page.locator('[data-sell-created]');
    await expect(done).toBeVisible({ timeout: 45_000 });
    const item = await db().item.findUnique({ where: { id: (await done.getAttribute('data-sell-created'))! } });
    expect(item.category).toBe('Others');
  });

  test('a short wallet cannot pay and nothing is created', async ({ page, seller }) => {
    await loginUI(page, seller);
    await page.goto(SELL, { waitUntil: 'load', timeout: 60_000 });
    await ready(page);
    await fillDetails(page, 'Works sell poor');
    await page.locator(`[data-sell-plans] input[type="radio"]`).first().check();
    await page.locator('[data-sell-next]').click();
    await expect(page.locator('[data-sell-short]')).toBeVisible();
    await expect(page.locator('[data-sell-next="pay"]')).toBeDisabled();
    expect(await db().item.count({ where: { sellerId: seller.id } })).toBe(0);
  });

  test('an API refusal is said in the form and the step stays', async ({ page, seller, world }) => {
    await world.fund(seller, 400);
    await page.route(/\/api\/items$/, (r) => (r.request().method() === 'POST' ? r.fulfill({ status: 400, json: { message: 'No locker slots are available' } }) : r.continue()));
    await loginUI(page, seller);
    await page.goto(SELL, { waitUntil: 'load', timeout: 60_000 });
    await ready(page);
    await fillDetails(page, 'Works sell refused');
    await page.locator(`[data-sell-plans] input[type="radio"]`).first().check();
    await page.locator('[data-sell-next]').click();
    await page.locator('[data-sell-next="pay"]').click();
    await expect(page.getByRole('alert').first()).toContainText('No locker slots are available');
    await expect(page.locator('[data-sell-form="review"]')).toBeVisible();
    expect(await db().item.count({ where: { sellerId: seller.id } })).toBe(0);
  });

  test('E2.3: list into a locker I already rent: nothing charged, then replace a sold listing in it (?locker= preselects)', async ({ page, api, seller, world }) => {
    const plans = (await (await api.get('/api/lockers/plans')).json()).plans as any[];
    const plan = [...plans].sort((a, b) => Number(a.price) - Number(b.price))[0];
    await world.fund(seller, Number(plan.price) + 100);
    const sub = (await (await api.post('/api/subscriptions', { headers: seller.headers, data: { planId: plan.id } })).json()).subscription;
    const before = await world.balance(seller);
    const charges = await db().walletTransaction.count({ where: { userId: seller.id, type: 'SLOT_RENTAL' } });

    await loginUI(page, seller);
    await page.goto(`${SELL}?locker=${sub.id}`, { waitUntil: 'load', timeout: 60_000 });
    await ready(page);
    await fillDetails(page, 'Works sell in my locker');
    await expect(page.locator(`[data-sell-lockers] input[value="${sub.id}"]`)).toBeChecked();
    await page.locator('[data-sell-next]').click();
    await expect(page.locator('[data-sell-reuse]')).toHaveAttribute('data-sell-reuse', sub.id);
    await expect(page.locator('[data-sell-cost]')).toHaveAttribute('data-sell-cost', '0.00');
    await page.locator('[data-sell-next="pay"]').click();
    const done = page.locator('[data-sell-created]');
    await expect(done).toBeVisible({ timeout: 45_000 });
    const item = await db().item.findUniqueOrThrow({ where: { id: (await done.getAttribute('data-sell-created'))! } });
    expect(item.slotId).toBe(sub.slotId);
    expect(item.lockerSubscriptionId).toBe(sub.id);
    expect(await world.balance(seller)).toBeCloseTo(before, 2);
    expect(await db().walletTransaction.count({ where: { userId: seller.id, type: 'SLOT_RENTAL' } })).toBe(charges);

    // The first listing comes off sale (a draft here): replacing it in the same locker, still free.
    await page.locator('[data-sell-again]').click();
    await ready(page);
    await fillDetails(page, 'Works sell replacement');
    await page.locator('[data-sell-lockers]').getByText(`Locker ${sub.slotId}`, { exact: true }).click();
    await page.locator('[data-sell-next]').click();
    await expect(page.locator('[data-sell-replaces]')).toHaveAttribute('data-sell-replaces', item.id);
    await page.locator('[data-sell-next="pay"]').click();
    await expect(done).toBeVisible({ timeout: 45_000 });
    const second = await db().item.findUniqueOrThrow({ where: { id: (await done.getAttribute('data-sell-created'))! } });
    expect(second.slotId).toBe(sub.slotId);
    const old = await db().item.findUniqueOrThrow({ where: { id: item.id } });
    expect(old.slotId).toBeNull();
    expect(old.status).toBe('REMOVED');
    expect(await world.balance(seller)).toBeCloseTo(before, 2);
  });

  test('E5.3: listing several identical units', async ({ page, api, seller, world }) => {
    const plans = (await (await api.get('/api/lockers/plans')).json()).plans as any[];
    const plan = [...plans].sort((a, b) => Number(a.price) - Number(b.price))[0];
    await world.fund(seller, Number(plan.price) + 100);
    await loginUI(page, seller);
    await page.goto(SELL, { waitUntil: 'load', timeout: 60_000 });
    await ready(page);
    await page.getByLabel('Title').fill('Works sell packs');
    await page.getByLabel('Description').fill('Works fixture description.');
    await page.getByLabel('Price').fill('40');
    await page.locator('input[name="stock"]').fill('0');
    await page.locator('[data-sell-next]').click();
    await expect(page.getByText('Enter how many, from 1 to 999.').first()).toBeVisible();
    await page.locator('input[name="stock"]').fill('6');
    await page.locator('[data-sell-next]').click();
    await page.locator('[data-sell-plans] input[type="radio"]').first().check();
    await page.locator('[data-sell-next]').click();
    await expect(page.locator('[data-sell-review-stock]')).toHaveAttribute('data-sell-review-stock', '6');
    await page.locator('[data-sell-next="pay"]').click();
    const done = page.locator('[data-sell-created]');
    await expect(done).toBeVisible({ timeout: 45_000 });
    const item = await db().item.findUniqueOrThrow({ where: { id: (await done.getAttribute('data-sell-created'))! } });
    expect(item.stock).toBe(6);
  });
});

/** Phase 5E E5: a stocked listing (N identical units in one locker), live. */
async function stockedListing(api: any, world: any, seller: any, stock: number, title: string, price = 100) {
  const plans = (await (await api.get('/api/lockers/plans')).json()).plans as { id: string; price: string }[];
  const plan = plans.sort((a, b) => Number(a.price) - Number(b.price))[0];
  await world.fund(seller, Number(plan.price));
  const res = await api.post('/api/items', {
    headers: seller.headers,
    multipart: withPhotos({ data: JSON.stringify({ title, category: 'Tech', condition: 'NEW', price, description: 'Identical units in one locker (works spec).', subscriptionPlanId: plan.id, stock }) }),
  });
  expect(res.status(), await res.text()).toBe(201);
  const item = (await res.json()).item;
  await api.patch(`/api/items/${item.id}/activate`, { headers: await world.asAdmin() });
  return item as { id: string };
}
