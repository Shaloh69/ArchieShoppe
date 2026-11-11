import type { Page } from '@playwright/test';
import { db, expect, loginUI, test } from '../_works';
import { withPhotos } from '../../_listing-media';
import { withBoard } from '../../_fake-board';

/**
 * pages/shop-listings works check, against the real local API and DB (design/references/pages/shop-listings/NOTES.md).
 * 1 signed out: the log-in gate; 2 a seller with nothing listed sees the empty state; 3 the list, the tab counts and a draft's
 * drop-off code are the API's; 4 Make live turns a DRAFT into ACTIVE in the DB; 5 Unlist asks first, then the item is REMOVED and
 * its slot released; 6 a status tab filters through the URL.
 */

test.describe.configure({ mode: 'serial', timeout: 180_000 });

const LISTINGS = process.env.LISTINGS_PATH ?? '/harness/pages/shop-listings';
const ready = (page: Page, state = 'ready') => expect(page.locator('[data-listings-ready]')).toHaveAttribute('data-listings-ready', state, { timeout: 30_000 });

test.describe('listings', () => {
  test('signed out shows the log-in gate', async ({ page }) => {
    await page.goto(LISTINGS, { waitUntil: 'load', timeout: 60_000 });
    await ready(page, 'signed-out');
    await expect(page.locator('[data-listings-state="signed-out"]')).toBeVisible();
  });

  test('a seller with nothing listed sees the empty state', async ({ page, seller }) => {
    await loginUI(page, seller);
    await page.goto(LISTINGS, { waitUntil: 'load', timeout: 60_000 });
    await ready(page);
    await expect(page.locator('[data-listings-state="empty"]')).toBeVisible();
  });

  test("the list, tab counts and a draft's code are the API's", async ({ page, api, seller, world }) => {
    const item = await world.listItem(seller, { title: 'Works listing draft', price: 140, draft: true });
    const real = await (await api.get('/api/items/my/listings', { headers: seller.headers })).json();
    await loginUI(page, seller);
    await page.goto(LISTINGS, { waitUntil: 'load', timeout: 60_000 });
    await ready(page);
    await expect(page.locator('[data-listings-count]')).toHaveAttribute('data-listings-count', String(real.items.length));
    const row = page.locator(`[data-listing="${item.id}"]`);
    await expect(row).toHaveAttribute('data-status', 'DRAFT');
    await expect(row).toContainText('Works listing draft');
    await row.locator('summary').click();
    await expect(row.locator('[data-code-text]').first()).toHaveText(item.sellerCode);
    expect(await row.innerText()).toContain('Locker ' + item.slotId);
  });

  test('Make live turns a DRAFT into ACTIVE', async ({ page, seller, world }) => {
    const item = await world.listItem(seller, { title: 'Works listing live', price: 140, draft: true });
    await loginUI(page, seller);
    await page.goto(LISTINGS, { waitUntil: 'load', timeout: 60_000 });
    await ready(page);
    await page.locator(`[data-listing="${item.id}"] [data-listing-activate]`).click();
    await expect(page.locator(`[data-listing="${item.id}"]`)).toHaveAttribute('data-status', 'ACTIVE', { timeout: 20_000 });
    expect((await db().item.findUnique({ where: { id: item.id } })).status).toBe('ACTIVE');
  });

  test('Unlist asks first; then the item is REMOVED and its slot released', async ({ page, seller, world }) => {
    const item = await world.listItem(seller, { title: 'Works listing unlist', price: 140, draft: true });
    await loginUI(page, seller);
    await page.goto(LISTINGS, { waitUntil: 'load', timeout: 60_000 });
    await ready(page);
    await page.locator(`[data-listing="${item.id}"] [data-listing-unlist]`).click();
    const dialog = page.locator('[data-listings-confirm]');
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: 'Cancel' }).click();
    expect((await db().item.findUnique({ where: { id: item.id } })).status).toBe('DRAFT');
    await page.locator(`[data-listing="${item.id}"] [data-listing-unlist]`).click();
    await page.locator('[data-listings-confirm] [data-modal-confirm]').click();
    await expect(page.locator(`[data-listing="${item.id}"]`)).toHaveAttribute('data-status', 'REMOVED', { timeout: 20_000 });
    const row = await db().item.findUnique({ where: { id: item.id } });
    expect(row.status).toBe('REMOVED');
    expect(row.slotId).toBeNull();
  });

  test('a status tab filters through the URL', async ({ page, seller, world }) => {
    const item = await world.listItem(seller, { title: 'Works listing tab', price: 140, draft: true });
    await loginUI(page, seller);
    await page.goto(LISTINGS, { waitUntil: 'load', timeout: 60_000 });
    await ready(page);
    await page.getByRole('tab', { name: /^For sale/ }).click();
    await expect(page).toHaveURL(/status=ACTIVE/);
    await expect(page.locator(`[data-listing="${item.id}"]`)).toHaveCount(0);
    await page.getByRole('tab', { name: /^Draft/ }).click();
    await expect(page.locator(`[data-listing="${item.id}"]`)).toBeVisible();
  });

  test('E5.3: a stocked listing: restock, count short (a report), see the locker openings since', async ({ page, api, buyer, seller, world }) => {
    const item = await stockedListing(api, world, seller, 3, 'Works counted packs');
    await loginUI(page, seller);
    await page.goto(LISTINGS, { waitUntil: 'load', timeout: 60_000 });
    await ready(page);
    const row = page.locator(`[data-listing="${item.id}"]`);
    await expect(row.locator('[data-listing-stock]')).toHaveText('3 in stock');

    await row.locator('[data-listing-restock]').click();
    const restock = page.locator('[data-listing-restock-dialog]');
    await restock.getByRole('button', { name: 'Add to stock' }).click();
    await expect(restock.getByText('A whole number from 1 to 999.')).toBeVisible();
    await restock.locator('input[name="add"]').fill('2');
    await restock.getByRole('button', { name: 'Add to stock' }).click();
    await expect(row.locator('[data-listing-stock]')).toHaveText('5 in stock');
    expect((await db().item.findUniqueOrThrow({ where: { id: item.id } })).stock).toBe(5);

    // A buyer opens the locker for a pickup; the seller counts one fewer than expected.
    await world.fund(buyer, 500);
    const order = (await (await api.post('/api/orders', { headers: buyer.headers, data: { itemId: item.id } })).json()).order;
    const code = (await db().order.findUniqueOrThrow({ where: { id: order.id } })).personalCode;
    await api.post('/api/orders/verify-personal-code', { data: { code, open: true } });
    await page.reload();
    await ready(page);
    await row.locator('[data-listing-count]').click();
    const count = page.locator('[data-listing-count-dialog]');
    await count.locator('input[name="counted"]').fill('3');
    await count.getByRole('button', { name: 'Save the count' }).click();
    await expect(row.locator('[data-listing-stock]')).toHaveText('3 in stock');
    const report = await db().stockCount.findFirstOrThrow({ where: { itemId: item.id, status: 'OPEN' } });
    expect(report).toMatchObject({ expected: 4, counted: 3, shortfall: 1 });

    await row.locator('[data-listing-stock-log] summary').click();
    await expect(row.locator('[data-listing-report]')).toContainText('1 missing');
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

// Phase 5E E8.4 (owner 2026-11-10: "Edit Listing ... add more stock, change price etc"): edit a live listing in its dialog (a short
// title refused first), the DB and the item page follow; "Add stock" turns a single unit into a stocked listing.
test.describe('E8.4 edit listing', () => {
  test('edit the title and price; add stock to a single unit', async ({ page, api, seller, world }) => {
    const item = await world.listItem(seller, { title: 'Edit from my listings', price: 120 });
    await loginUI(page, seller);
    await page.goto(LISTINGS, { waitUntil: 'load', timeout: 60_000 });
    await ready(page);
    const row = page.locator(`[data-listing="${item.id}"]`);
    await row.locator('[data-listing-edit]').click();
    const dialog = page.locator('[data-listing-edit-dialog]');
    await dialog.locator('input[name="title"]').fill('ab');
    await dialog.getByRole('button', { name: 'Save changes' }).click();
    await expect(dialog.getByText('At least 3 characters.')).toBeVisible();
    await dialog.locator('input[name="title"]').fill('Edited from my listings');
    await dialog.locator('input[name="price"]').fill('95.50');
    await dialog.getByRole('button', { name: 'Save changes' }).click();
    await expect(dialog).toBeHidden();
    const after = await db().item.findUniqueOrThrow({ where: { id: item.id } });
    expect(after.title).toBe('Edited from my listings');
    expect(Number(after.price)).toBe(95.5);
    await expect(row).toContainText('Edited from my listings');
    expect((await (await api.get(`/api/items/${item.id}`)).json()).item.title).toBe('Edited from my listings');

    await row.locator('[data-listing-add-stock]').click();
    const add = page.locator('[data-listing-add-stock-dialog]');
    await add.locator('input[name="add"]').fill('2');
    await add.getByRole('button', { name: 'Add to stock' }).click();
    await expect.poll(async () => (await db().item.findUniqueOrThrow({ where: { id: item.id } })).stock).toBe(3);
    await expect(row.locator('[data-listing-stock]')).toHaveAttribute('data-listing-stock', '3');
  });
});

test('E11.4: a listing an admin did not approve shows the admin\'s reason', async ({ page, api, seller, world }) => {
  const item = (await world.listItem(seller, { title: `Works not approved ${Date.now().toString(36)}`, price: 90, draft: true })) as any;
  const reason = 'The photos show a different model from the title.';
  const res = await api.post(`/api/items/admin/${item.id}/reject`, { headers: await world.asAdmin(), data: { reason } });
  expect(res.status(), await res.text()).toBe(200);
  await loginUI(page, seller);
  await page.goto(`${LISTINGS}${LISTINGS.includes('?') ? '&' : '?'}status=REMOVED`, { waitUntil: 'load', timeout: 60_000 });
  await ready(page);
  const row = page.locator(`[data-listing="${item.id}"]`);
  await expect(row.locator('[data-listing-why]')).toHaveText(`Not approved: ${reason}`);
  // A removed listing cannot be edited.
  await expect(row.locator('[data-listing-edit]')).toHaveCount(0);
});

// Phase 5E E11.22 (docs/decisions/pickup-clock-and-collection.md): a rental that ends with the item inside.
test('E11.22: a rental ending with the item inside: the collect line with the API date, the code opens the locker, a real collect clears it', async ({ page, api, seller, world }) => {
  const item = await world.listItem(seller, { title: 'Works listing to collect', price: 80 });
  const row = await db().item.findUniqueOrThrow({ where: { id: item.id } });
  // A real drop-off: the seller's code at the kiosk with a board connected.
  await withBoard(row.slotId!, async () => {
    expect((await api.post('/api/items/verify-seller-code', { data: { code: row.sellerCode, open: true } })).status()).toBe(200);
  });
  await db().lockerSubscription.update({ where: { id: row.lockerSubscriptionId! }, data: { endsAt: new Date(Date.now() - 60_000) } });
  expect((await (await api.post('/api/subscriptions/admin/expire-overdue', { headers: await world.asAdmin() })).json()).awaitingItemIds).toContain(item.id);
  const since = (await db().item.findUniqueOrThrow({ where: { id: item.id } })).awaitingCollectionSince!;
  const by = new Date(since.getTime() + 7 * 86_400_000);
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-PH', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Manila' })
      .formatToParts(by)
      .map((x) => [x.type, x.value]),
  );
  const words = `${p.weekday} ${p.day} ${p.month}, ${p.hour}:${p.minute} ${String(p.dayPeriod).toUpperCase()}`;

  await loginUI(page, seller);
  await page.goto(LISTINGS, { waitUntil: 'load', timeout: 60_000 });
  await ready(page);
  const card = page.locator(`[data-listing="${item.id}"]`);
  await expect(card).toHaveAttribute('data-status', 'REMOVED');
  await expect(card.locator('[data-listing-status]')).toHaveText(/Collect it/);
  await expect(card.locator('[data-listing-collect]')).toContainText(`Collect it from locker ${row.slotId} at the kiosk with your code by ${words}`);
  await expect(card.locator('[data-listing-collect] a')).toHaveAttribute('href', '/lockers');
  await expect(card.locator('details.listing-code summary')).toHaveText('Collection code');
  await expect(card.locator('[data-code-text]').first()).toHaveText(row.sellerCode!);
  await expect(card.locator('[data-listing-edit]')).toHaveCount(0);

  // The code really opens it to collect; afterwards the listing is out of the locker and the line is gone.
  await withBoard(row.slotId!, async () => {
    const res = await (await api.post('/api/items/verify-seller-code', { data: { code: row.sellerCode, open: true } })).json();
    expect(res).toMatchObject({ collect: true, collected: true });
  });
  await page.reload();
  await ready(page);
  await expect(card.locator('[data-listing-collect]')).toHaveCount(0);
  await expect(card.locator('[data-listing-status]')).toHaveText(/Removed/);
  expect(await db().item.findUniqueOrThrow({ where: { id: item.id } })).toMatchObject({ slotId: null, awaitingCollectionSince: null });
});
