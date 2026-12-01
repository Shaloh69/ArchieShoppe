import type { Page } from '@playwright/test';
import { db, expect, loginUI, test } from '../_works';

/**
 * Owner's revisions of 2026-12-01 in the shop (docs/decisions/auto-renew-timed-ban-returned-items.md), against the real API and DB:
 * - My lockers: the rent dialog's "Renew automatically" is ticked by default and the new rental renews itself; unticking it on
 *   the row turns automatic renewal off in the DB (kept until the paid period ends); a wallet short of the next renewal is warned.
 * - My listings: an approved refund's returned item shows as returned and reported damaged, off sale, with what to do; Make live
 *   puts it back on sale.
 */

test.describe.configure({ mode: 'serial', timeout: 180_000 });

const LOCKERS = process.env.LOCKERS_PATH ?? '/lockers';
const LISTINGS = process.env.LISTINGS_PATH ?? '/listings';
const lockersReady = (page: Page) => expect(page.locator('[data-lockers-ready]')).toHaveAttribute('data-lockers-ready', 'ready', { timeout: 30_000 });
const listingsReady = (page: Page) => expect(page.locator('[data-listings-ready]')).toHaveAttribute('data-listings-ready', 'ready', { timeout: 30_000 });

async function cheapest(api: any) {
  const body = await (await api.get('/api/lockers/plans')).json();
  return ((body.plans ?? body) as { id: string; name: string; price: string }[]).sort((a, b) => Number(a.price) - Number(b.price))[0];
}

test('rent with automatic renewal (default on), turn it off on the row, the short wallet warned', async ({ page, api, seller, world }) => {
  const plan = await cheapest(api);
  await world.fund(seller, Number(plan.price)); // exactly one period: the next renewal is short
  await loginUI(page, seller);
  await page.goto(LOCKERS, { waitUntil: 'load', timeout: 60_000 });
  await lockersReady(page);

  await page.locator('[data-lockers-rent], button:has-text("Rent a locker")').first().click();
  const dialog = page.locator('[data-lockers-rent-dialog]');
  await expect(dialog.locator('[data-lockers-rent-autorenew] input[type="checkbox"], input[name="autoRenew"]').first()).toBeChecked();
  await dialog.locator(`input[value="${plan.id}"]`).check({ force: true });
  await dialog.getByRole('button', { name: 'Rent it' }).click();
  await expect(dialog).toBeHidden({ timeout: 30_000 });

  const sub = await db().lockerSubscription.findFirstOrThrow({ where: { userId: seller.id, status: 'ACTIVE' } });
  expect(sub.autoRenew).toBe(true);
  const row = page.locator(`[data-locker="${sub.id}"]`);
  await expect(row.locator('[data-locker-autorenew]')).toHaveAttribute('data-locker-autorenew', 'on');
  // The wallet is now at zero: the next renewal is short and the row says so, with a link to top up.
  await expect(row.locator('[data-locker-short]')).toContainText('top up');
  await expect(row.locator('[data-locker-short] a')).toHaveAttribute('href', '/wallet');

  // Off: the DB follows, the row says the locker is kept until the paid period ends.
  // A controlled box: it shows the saved state until the API answers and the row reloads, so click and wait for the row.
  await row.locator('[data-locker-autorenew] input[type="checkbox"]').first().click({ force: true });
  await expect(row.locator('[data-locker-autorenew]')).toHaveAttribute('data-locker-autorenew', 'off', { timeout: 30_000 });
  await expect(row.locator('[data-locker-autorenew]')).toContainText('then the rental ends');
  expect((await db().lockerSubscription.findUniqueOrThrow({ where: { id: sub.id } })).autoRenew).toBe(false);
  await expect(row.locator('[data-locker-short]')).toHaveCount(0);
  await api.post(`/api/subscriptions/${sub.id}/end`, { headers: seller.headers });
});

test('a returned item reported damaged: off sale with what to do; Make live puts it back on sale', async ({ page, api, buyer, seller, world }) => {
  const admin = await world.asAdmin();
  const item = await world.listItem(seller, { title: 'Works returned desk lamp', price: 140 });
  await world.fund(buyer, 400);
  const { id } = await world.buy(buyer, item.id);
  const order = await db().order.findUniqueOrThrow({ where: { id } });
  const refund = await world.requestRefund(buyer, order.id, 'It arrived with a broken switch');
  expect((await api.post('/api/orders/kiosk-return', { data: { code: order.personalCode } })).status()).toBe(200);
  expect((await api.post(`/api/refunds/${refund.id}/process`, { headers: admin, data: { approved: true } })).status()).toBe(200);

  await loginUI(page, seller);
  await page.goto(LISTINGS, { waitUntil: 'load', timeout: 60_000 });
  await listingsReady(page);
  const row = page.locator(`[data-listing="${item.id}"]`);
  await expect(row).toHaveAttribute('data-status', 'DRAFT');
  await expect(row.locator('[data-listing-returned]')).toContainText('Returned and reported damaged');
  await expect(row.locator('[data-listing-returned]')).toContainText(`locker ${order.slotId}`);

  await row.locator('[data-listing-activate]').click();
  await expect(row).toHaveAttribute('data-status', 'ACTIVE', { timeout: 30_000 });
  expect(await db().item.findUniqueOrThrow({ where: { id: item.id } })).toMatchObject({ status: 'ACTIVE', returnedDamagedAt: null });
  await expect(row.locator('[data-listing-returned]')).toHaveCount(0);
});
