import type { Page } from '@playwright/test';
import { db, expect, loginUI, test } from '../_works';

/**
 * pages/admin-listing-id works check (design/references/pages/admin-listing-id/NOTES.md), Phase 5E E11.4, against the real local
 * API and DB: the review shows the listing's own photos, the seller and the drop-off photo; Approve puts a DRAFT on sale; Reject
 * needs a reason, then removes it with that reason (the seller is told, the rented locker stays theirs, no money moves) and the
 * page shows the decision; a listing with an open order cannot be rejected; an unknown id is not found. Serial: each lists an item.
 */

test.describe.configure({ mode: 'serial', timeout: 120_000 });

const ADMIN = { email: process.env.ADMIN_EMAIL ?? 'admin@unithrift.edu.ph', password: process.env.ADMIN_PASSWORD ?? 'AdminPassword123!' };
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');

async function open(page: Page, itemId: string) {
  await page.goto(`/listings/${itemId}`, { waitUntil: 'load', timeout: 60_000 });
  await expect(page.locator('[data-listing-review]:not([data-listing-review="loading"])')).toBeVisible({ timeout: 30_000 });
}

test('a draft: its own photos, the seller and history; Approve puts it on sale', async ({ page, seller, world }) => {
  const item = (await world.listItem(seller, { title: 'Review works approve', price: 210, draft: true })) as any;
  await loginUI(page, ADMIN);
  await open(page, item.id);
  await expect(page.locator('[data-listing-review]')).toHaveAttribute('data-listing-review', 'DRAFT');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Review works approve');
  const g = page.locator('.listing-review-media .media-gallery');
  await expect(g).toHaveAttribute('data-gallery-slides', '3');
  for (const [i, url] of (item.imageUrls as string[]).entries()) {
    await expect(g.locator(`[data-gallery-slide="${i}"] img`)).toHaveAttribute('src', url);
  }
  await expect(g).toHaveAttribute('data-gallery-auto', 'off'); // an admin reviews at their own pace
  await expect(page.locator('[data-seller]')).toContainText(seller.email);
  await expect(page.locator('[data-dropoff]')).toHaveAttribute('data-dropoff', 'none');
  await expect(page.locator('[data-not-placed]')).toBeVisible();
  await expect(page.locator('.listing-review-history')).toContainText('Listed');

  await page.locator('[data-approve]').click();
  await page.locator('[data-approve-dialog]').getByRole('button', { name: 'Approve and put on sale' }).click();
  await expect(page.locator('[data-listing-review]')).toHaveAttribute('data-listing-review', 'ACTIVE', { timeout: 15_000 });
  expect((await db().item.findUniqueOrThrow({ where: { id: item.id } })).status).toBe('ACTIVE');
});

test('the drop-off photo is the real locker capture', async ({ page, api, seller, world }) => {
  const item = (await world.listItem(seller, { title: 'Review works dropoff', price: 190 })) as any;
  const place = await api.post(`/api/lockers/${item.slotId}/kiosk-capture`, {
    multipart: { code: item.sellerCode, captureType: 'PLACEMENT', image: { name: 'drop.png', mimeType: 'image/png', buffer: PNG } },
  });
  expect(place.status(), await place.text()).toBe(201);
  await loginUI(page, ADMIN);
  await open(page, item.id);
  await expect(page.locator('[data-dropoff]')).toHaveAttribute('data-dropoff', 'photo');
  await expect.poll(() => page.locator('[data-dropoff-photo]').evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
});

test('Reject needs a reason; with one the listing is removed, the seller told, the locker kept, no money moved', async ({ page, seller, world }) => {
  const item = (await world.listItem(seller, { title: 'Review works reject', price: 160, draft: true })) as any;
  const before = await world.balance(seller);
  const sub = (await db().item.findUniqueOrThrow({ where: { id: item.id } })).lockerSubscriptionId;
  await loginUI(page, ADMIN);
  await open(page, item.id);
  await page.locator('[data-reject]').click();
  const dialog = page.locator('[data-reject-dialog]');
  await dialog.getByRole('button', { name: 'Reject listing' }).click();
  await expect(dialog.locator('[data-reject-reason]')).toBeVisible();
  await expect(dialog.getByText('Tell the seller why in a sentence')).toBeVisible();
  expect((await db().item.findUniqueOrThrow({ where: { id: item.id } })).status).toBe('DRAFT');

  const reason = 'The photos show a different calculator model.';
  await dialog.getByLabel('Reason for the seller').fill(reason);
  await dialog.getByRole('button', { name: 'Reject listing' }).click();
  await expect(page.locator('[data-listing-review]')).toHaveAttribute('data-listing-review', 'REMOVED', { timeout: 15_000 });
  await expect(page.locator('[data-decided-note]')).toContainText(reason);
  const row = await db().item.findUniqueOrThrow({ where: { id: item.id } });
  expect(row).toMatchObject({ status: 'REMOVED', removedReason: reason, slotId: null });
  if (sub) expect((await db().lockerSubscription.findUniqueOrThrow({ where: { id: sub } })).status).toBe('ACTIVE');
  expect((await db().notification.findFirst({ where: { userId: seller.id, kind: 'LISTING_REVIEWED' } }))?.body).toBe(reason);
  expect(await world.balance(seller)).toBe(before);
});

test('a listing with an open order shows no reject; an unknown id is not found', async ({ page, buyer, seller, world }) => {
  const item = (await world.listItem(seller, { title: 'Review works ordered', price: 130 })) as any;
  await world.fund(buyer, 400);
  await world.buy(buyer, item.id);
  await loginUI(page, ADMIN);
  await open(page, item.id);
  await expect(page.locator('[data-listing-review]')).toHaveAttribute('data-listing-review', 'PENDING');
  await expect(page.locator('[data-reject]')).toHaveCount(0);
  await expect(page.locator('[data-decided="PENDING"]')).toBeVisible();

  await page.goto('/listings/no-such-listing', { waitUntil: 'load', timeout: 60_000 });
  await expect(page.locator('[data-listing-review="not-found"]')).toBeVisible({ timeout: 30_000 });
});

test('the Listings table opens the review from the title', async ({ page, seller, world }) => {
  const item = (await world.listItem(seller, { title: `Review works link ${Date.now().toString(36)}`, price: 110, draft: true })) as any;
  await loginUI(page, ADMIN);
  await page.goto('/listings', { waitUntil: 'load', timeout: 60_000 });
  await page.locator(`[data-listing-review-link="${item.id}"]`).click({ timeout: 30_000 });
  await expect(page).toHaveURL(new RegExp(`/listings/${item.id}$`));
  await expect(page.locator('[data-listing-review]')).toHaveAttribute('data-listing-review', 'DRAFT', { timeout: 30_000 });
});
