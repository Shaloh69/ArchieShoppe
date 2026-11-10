import type { Page } from '@playwright/test';
import { db, expect, loginUI, test } from '../_works';
import { withPhotos } from '../../_listing-media';

/**
 * pages/shop-lockers works check (design/references/pages/shop-lockers/NOTES.md), Phase 5E E2.3, against the real local API and
 * DB: signed out shows the log-in block; rent a locker from the dialog (the wallet down by the plan price once, one ACTIVE row);
 * renew (charged once more, the end date moves by the plan's days); a locker with a live listing cannot be ended; an empty one
 * ends and moves to Past rentals with no money moved; "List an item here" opens the sell form on that locker.
 */

test.describe.configure({ mode: 'serial', timeout: 180_000 });

const LOCKERS = process.env.LOCKERS_PATH ?? '/lockers';
const ready = (page: Page, state = 'ready') => expect(page.locator('[data-lockers-ready]')).toHaveAttribute('data-lockers-ready', state, { timeout: 30_000 });
const rentals = (userId: string) => db().walletTransaction.count({ where: { userId, type: 'SLOT_RENTAL' } });

async function cheapest(api: any) {
  const body = await (await api.get('/api/lockers/plans')).json();
  return (body.plans as { id: string; name: string; price: string; durationDays: number }[]).sort((a, b) => Number(a.price) - Number(b.price))[0];
}

test('signed out shows the log-in block', async ({ page }) => {
  await page.goto(LOCKERS, { waitUntil: 'load', timeout: 60_000 });
  await ready(page, 'signed-out');
  await expect(page.locator('[data-lockers-state="signed-out"]')).toBeVisible();
});

test('rent, renew and end a locker; the money and rows are the API\'s', async ({ page, api, seller, world }) => {
  const plan = await cheapest(api);
  await world.fund(seller, 1000);
  const before = await world.balance(seller);

  await loginUI(page, seller);
  await page.goto(LOCKERS, { waitUntil: 'load', timeout: 60_000 });
  await ready(page);
  await expect(page.locator('[data-lockers-state="empty"]')).toBeVisible();

  // Rent: a plan is required, then one charge and one ACTIVE subscription.
  await page.locator('[data-lockers-rent]').click();
  const dialog = page.locator('[data-lockers-rent-dialog]');
  await dialog.getByRole('button', { name: 'Rent it' }).click();
  await expect(dialog.getByText('Choose how long you want the locker.')).toBeVisible();
  await dialog.getByText(plan.name, { exact: true }).click();
  await dialog.getByRole('button', { name: 'Rent it' }).click();
  await expect(page.locator('[data-locker]')).toHaveCount(1);
  const sub = await db().lockerSubscription.findFirstOrThrow({ where: { userId: seller.id, status: 'ACTIVE' } });
  await expect(page.locator(`[data-locker="${sub.id}"] [data-locker-contents]`)).toContainText('Empty');
  expect(await rentals(seller.id)).toBe(1);
  expect(await world.balance(seller)).toBeCloseTo(before - Number(plan.price), 2);
  await expect(page.locator('[data-stat="rented"]')).toContainText('1');

  // Renew: charged once more, the end date moves by the plan's days.
  await page.locator(`[data-locker="${sub.id}"] [data-locker-renew]`).click();
  await page.locator('[data-lockers-renew-dialog]').getByRole('button', { name: /^Pay/ }).click();
  await expect.poll(async () => (await db().lockerSubscription.findUniqueOrThrow({ where: { id: sub.id } })).endsAt.getTime()).toBe(
    sub.endsAt.getTime() + plan.durationDays * 86_400_000,
  );
  expect(await rentals(seller.id)).toBe(2);

  // "List an item here" opens the sell form on this locker.
  await expect(page.locator(`[data-locker="${sub.id}"] [data-locker-list]`)).toHaveAttribute('href', `/sell?locker=${sub.id}`);

  // A live listing in it: End is disabled and says why.
  const made = await api.post('/api/items', {
    headers: seller.headers,
    multipart: withPhotos({ data: JSON.stringify({ title: 'Lockers works listing', category: 'Books', condition: 'GOOD', price: 80, description: 'Listed in a rented locker by the lockers works spec.', lockerSubscriptionId: sub.id }) }),
  });
  expect(made.status(), await made.text()).toBe(201);
  const item = (await made.json()).item;
  await page.reload();
  await ready(page);
  await expect(page.locator(`[data-locker="${sub.id}"] [data-locker-contents]`)).toContainText('Lockers works listing');
  await expect(page.locator(`[data-locker="${sub.id}"] [data-locker-end]`)).toBeDisabled();
  await expect(page.locator(`[data-locker="${sub.id}"] [data-locker-busy]`)).toBeVisible();

  // Taken off sale: the locker stays rented (rented on its own), now it can be ended; ending moves no money.
  expect((await api.delete(`/api/items/${item.id}`, { headers: seller.headers })).status()).toBe(200);
  await page.reload();
  await ready(page);
  await page.locator(`[data-locker="${sub.id}"] [data-locker-end]`).click();
  await page.locator('[data-lockers-end-dialog]').getByRole('button', { name: 'End rental' }).click();
  await expect(page.locator('[data-lockers-past]')).toBeVisible();
  await expect(page.locator(`[data-locker="${sub.id}"]`)).toHaveAttribute('data-status', 'ENDED');
  expect((await db().lockerSubscription.findUniqueOrThrow({ where: { id: sub.id } })).status).toBe('ENDED');
  expect(await rentals(seller.id)).toBe(2);
});
