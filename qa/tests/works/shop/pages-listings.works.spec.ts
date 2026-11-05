import type { Page } from '@playwright/test';
import { db, expect, loginUI, test } from '../_works';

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
});
