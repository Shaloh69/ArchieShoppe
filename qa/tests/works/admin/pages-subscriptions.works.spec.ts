import type { Page } from '@playwright/test';
import { db, expect, loginUI, test } from '../_works';
import { withPhotos } from '../../_listing-media';

/**
 * pages/admin-subscriptions works check (design/references/pages/admin-subscriptions/NOTES.md), Phase 5E E2.4, against the real
 * local API and DB: a seller's rental is listed with its locker and user; the user link scopes the page; Extend refuses 0 days,
 * then adds the days to the DB row with no charge; End is disabled while a listing is live; on an empty rental End sets it
 * ENDED and it moves under Ended; without an admin session the page is not reachable.
 */

test.describe.configure({ mode: 'serial', timeout: 180_000 });

const ADMIN = { email: process.env.ADMIN_EMAIL ?? 'admin@unithrift.edu.ph', password: process.env.ADMIN_PASSWORD ?? 'AdminPassword123!' };
const rentals = (userId: string) => db().walletTransaction.count({ where: { userId, type: 'SLOT_RENTAL' } });

async function open(page: Page, query = '') {
  await page.goto(`/subscriptions${query}`, { waitUntil: 'load', timeout: 60_000 });
  await expect(page.locator('[data-subscriptions="ready"]')).toBeVisible({ timeout: 30_000 });
}

test('a rental is listed and scoped to its user; extend adds free days; end follows the listing rule', async ({ page, api, seller, world }) => {
  const plans = (await (await api.get('/api/lockers/plans')).json()).plans as { id: string; price: string }[];
  const plan = plans.sort((a, b) => Number(a.price) - Number(b.price))[0];
  await world.fund(seller, 1000);
  const sub = (await (await api.post('/api/subscriptions', { headers: seller.headers, data: { planId: plan.id } })).json()).subscription;
  const charged = await rentals(seller.id);

  await loginUI(page, ADMIN);
  await open(page, `?userId=${seller.id}`);
  await expect(page.locator('[data-subs-scope]')).toBeVisible();
  const row = page.locator(`[data-subscription="${sub.id}"]`);
  await expect(row).toBeVisible();
  await expect(row).toContainText(`Locker ${sub.slotId}`);
  await expect(row.locator('[data-subs-contents]')).toContainText('Empty');

  // Extend: 0 is refused in the dialog, 5 days are added to the row, nothing is charged.
  await row.locator('[data-subs-extend]').click();
  const dialog = page.locator('[data-subs-extend-dialog]');
  await dialog.locator('input[name="days"]').fill('0');
  await dialog.getByRole('button', { name: 'Extend' }).click();
  await expect(dialog.getByText('A whole number of days, 1 to 365.')).toBeVisible();
  await dialog.locator('input[name="days"]').fill('5');
  await dialog.getByRole('button', { name: 'Extend' }).click();
  await expect(dialog).toBeHidden();
  const after = await db().lockerSubscription.findUniqueOrThrow({ where: { id: sub.id } });
  expect(after.endsAt.getTime()).toBe(new Date(sub.endsAt).getTime() + 5 * 86_400_000);
  expect(await rentals(seller.id)).toBe(charged);

  // A live listing in it: End is disabled.
  const made = await api.post('/api/items', {
    headers: seller.headers,
    multipart: withPhotos({ data: JSON.stringify({ title: 'Admin subscriptions works listing', category: 'Books', condition: 'GOOD', price: 80, description: 'Listed in a rented locker by the admin subscriptions works spec.', lockerSubscriptionId: sub.id }) }),
  });
  expect(made.status(), await made.text()).toBe(201);
  const item = (await made.json()).item;
  await page.reload();
  await expect(page.locator('[data-subscriptions="ready"]')).toBeVisible({ timeout: 30_000 });
  await expect(row.locator('[data-subs-end]')).toBeDisabled();
  await expect(row.locator('[data-subs-contents]')).toContainText('Admin subscriptions works listing');

  // Taken off sale: End now works; the row moves under Ended.
  expect((await api.delete(`/api/items/${item.id}`, { headers: seller.headers })).status()).toBe(200);
  await page.reload();
  await expect(page.locator('[data-subscriptions="ready"]')).toBeVisible({ timeout: 30_000 });
  await row.locator('[data-subs-end]').click();
  await page.locator('[data-subs-end-dialog]').getByRole('button', { name: 'End rental' }).click();
  await expect(row).toBeHidden();
  expect((await db().lockerSubscription.findUniqueOrThrow({ where: { id: sub.id } })).status).toBe('ENDED');
  await page.locator('[data-subs-filter] [data-segment="ENDED"]').click();
  await expect(page.locator(`[data-subscription="${sub.id}"]`)).toHaveAttribute('data-status', 'ENDED');
  expect(await rentals(seller.id)).toBe(charged);
});

test('without an admin session the page is not reachable', async ({ page }) => {
  await page.goto('/subscriptions', { waitUntil: 'load', timeout: 60_000 });
  await page.waitForURL((u) => u.pathname.startsWith('/auth/login'), { timeout: 30_000 });
});
