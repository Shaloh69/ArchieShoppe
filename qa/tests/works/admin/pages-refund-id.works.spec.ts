import type { APIRequestContext, Page } from '@playwright/test';
import { db, expect, loginUI, test, type Account } from '../_works';

/**
 * pages/admin-refund-id works check (design/references/pages/admin-refund-id/NOTES.md), Phase 5E E1.3, against the real local
 * API and DB: the review shows the real captures and the API's amounts; Approve credits the buyer exactly once and puts the
 * item back on sale; Deny needs a reason, then settles the sale with the seller paid once; a refund waiting for its return
 * shows the deadline, and an expired one is read-only; an unknown id is not found; without an admin session the page is not
 * reachable. Each test lists an item and takes a locker slot: serial.
 */

test.describe.configure({ mode: 'serial', timeout: 120_000 });

const ADMIN = { email: process.env.ADMIN_EMAIL ?? 'admin@unithrift.edu.ph', password: process.env.ADMIN_PASSWORD ?? 'AdminPassword123!' };

const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
);

async function refunded(world: any, buyer: Account, seller: Account, title: string) {
  const item = await world.listItem(seller, { title, price: 180 });
  await world.fund(buyer, 300);
  const { id } = await world.buy(buyer, item.id);
  const order = await db().order.findUniqueOrThrow({ where: { id } });
  const refund = await world.requestRefund(buyer, order.id);
  return { item, order, refund } as { item: { id: string; sellerCode: string }; order: { id: string; personalCode: string; slotId: string; amount: unknown }; refund: { id: string } };
}

/** The drop-off photo (taken while the item was ACTIVE, before the sale) and the kiosk return photo, through the real routes. */
async function photographed(api: APIRequestContext, item: { id: string; sellerCode: string }, order: { personalCode: string; slotId: string }) {
  await db().item.update({ where: { id: item.id }, data: { status: 'ACTIVE' } });
  const place = await api.post(`/api/lockers/${order.slotId}/kiosk-capture`, {
    multipart: { code: item.sellerCode, captureType: 'PLACEMENT', image: { name: 'drop.png', mimeType: 'image/png', buffer: PNG } },
  });
  expect(place.status(), await place.text()).toBe(201);
  await db().item.update({ where: { id: item.id }, data: { status: 'PENDING' } });
  const ret = await api.post(`/api/lockers/${order.slotId}/kiosk-capture`, {
    multipart: { code: order.personalCode, captureType: 'RETURN', image: { name: 'ret.png', mimeType: 'image/png', buffer: PNG } },
  });
  expect(ret.status(), await ret.text()).toBe(201);
}

async function open(page: Page, refundId: string) {
  await page.goto(`/refunds/${refundId}`, { waitUntil: 'load', timeout: 60_000 });
  await expect(page.locator('[data-refund-review]:not([data-refund-review="loading"])')).toBeVisible({ timeout: 30_000 });
}

test('a returned item: real photos, the amounts and history from the API; Approve credits the buyer once', async ({ page, api, buyer, seller, world }) => {
  const { item, order, refund } = await refunded(world, buyer, seller, 'Review page approve');
  await photographed(api, item, order);
  const before = await world.balance(buyer);

  await loginUI(page, ADMIN);
  await open(page, refund.id);
  await expect(page.locator('[data-refund-review]')).toHaveAttribute('data-refund-review', 'PROCESSING');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Review page approve');
  await expect(page.locator('[data-return-state]')).toContainText('Returned');

  // Both photos are the real captures, decoded.
  for (const which of ['Dropped off', 'Returned']) {
    const img = page.locator(`[data-print="${which}"] img`);
    await expect(img).toHaveAttribute('src', /\/media\/captures\/cam-/);
    await expect.poll(() => img.evaluate((i) => (i as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  }
  // The amount is the API's (FULL: everything the buyer paid).
  await expect(page.locator('[data-amount-back]')).toHaveAttribute('data-amount', Number(order.amount).toFixed(2));
  await expect(page.locator('[data-step="returned"]')).toContainText('photographed');

  await page.locator('[data-approve]').click();
  await page.locator('[data-approve-dialog]').getByRole('button', { name: /^Refund/ }).click();
  await expect(page.locator('[data-decision-panel]')).toHaveAttribute('data-decision-panel', 'decided');
  await expect(page.locator('[data-decided]')).toHaveAttribute('data-decided', 'APPROVED');

  expect((await db().refund.findUniqueOrThrow({ where: { id: refund.id } })).status).toBe('APPROVED');
  expect(await world.balance(buyer)).toBeCloseTo(before + Number(order.amount), 2);
  expect(await db().walletTransaction.count({ where: { referenceId: refund.id, type: 'REFUND' } })).toBe(1);
  // Owner 2026-12-01: the returned item is reported damaged: off sale (DRAFT) in its locker, not back on sale.
  expect((await db().item.findUniqueOrThrow({ where: { id: item.id } })).status).toBe('DRAFT');

  await page.reload();
  await expect(page.locator('[data-decided]')).toHaveAttribute('data-decided', 'APPROVED');
  await expect(page.locator('[data-step="decided"]')).toContainText('Refund approved');
});

test('Deny needs a reason; with one the sale settles and the seller is paid once', async ({ page, api, buyer, seller, world }) => {
  const { item, order, refund } = await refunded(world, buyer, seller, 'Review page deny');
  expect((await api.post('/api/orders/kiosk-return', { data: { code: order.personalCode } })).status()).toBe(200);

  await loginUI(page, ADMIN);
  await open(page, refund.id);
  await expect(page.locator('[data-print="Returned"]')).toContainText('Returned without a photo');

  await page.locator('[data-deny]').click();
  const dialog = page.locator('[data-deny-dialog]');
  await dialog.getByRole('button', { name: 'Deny refund' }).click();
  await expect(dialog.getByText('Say why in a few words')).toBeVisible();
  expect((await db().refund.findUniqueOrThrow({ where: { id: refund.id } })).status).toBe('PROCESSING');

  await dialog.locator('textarea[name="reason"]').fill('A different item came back');
  // Phase 5E E3: and a wrong-item penalty for the buyer.
  await dialog.locator('[data-deny-penalise] input, input[name="penalise"]').first().check();
  await dialog.getByRole('button', { name: 'Deny refund' }).click();
  // The dialog denies first (the panel shows DENIED at once), then issues the penalty, and closes only after both: wait for the
  // close before reading the DB, or the penalty POST may still be in flight (the 2026-11-18 gate read it too early).
  await expect(dialog).toBeHidden({ timeout: 30_000 });
  await expect(page.locator('[data-decided]')).toHaveAttribute('data-decided', 'DENIED');
  await expect(page.locator('[data-decided-note]')).toContainText('A different item came back');

  const row = await db().refund.findUniqueOrThrow({ where: { id: refund.id } });
  expect(row.status).toBe('DENIED');
  expect(row.adminNotes).toBe('A different item came back');
  expect((await db().item.findUniqueOrThrow({ where: { id: item.id } })).status).toBe('SOLD');
  expect(await db().walletTransaction.count({ where: { referenceId: order.id, type: 'SELLER_PAYOUT' } })).toBe(1);
  expect(await db().walletTransaction.count({ where: { referenceId: refund.id, type: { in: ['REFUND', 'PARTIAL_REFUND'] } } })).toBe(0);
  const penalty = await db().penalty.findFirstOrThrow({ where: { userId: buyer.id } });
  expect(penalty).toMatchObject({ kind: 'WRONG_ITEM_RETURN', status: 'OPEN', reason: 'A different item came back', orderId: order.id });
  expect(Number(penalty.amount)).toBe(50);
});

test('waiting for the return shows the API deadline; once expired the page is read-only', async ({ page, api, buyer, seller, world }) => {
  const { refund } = await refunded(world, buyer, seller, 'Review page waiting');
  const review = await (await api.get(`/api/refunds/${refund.id}/review`, { headers: await world.asAdmin() })).json();

  await loginUI(page, ADMIN);
  await open(page, refund.id);
  await expect(page.locator('[data-return-state]')).toHaveAttribute('data-return-state', 'REQUESTED');
  await expect(page.locator('[data-return-state]')).toContainText('Not returned yet');
  // The page's deadline is the API's: the same instant, in Manila time.
  const iso = review.refund.returnDeadline as string;
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-PH', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Manila' })
      .formatToParts(new Date(iso))
      .map((x) => [x.type, x.value]),
  );
  await expect(page.locator('[data-step="due"] [data-step-title]')).toHaveText(
    `Return due by ${p.weekday} ${p.day} ${p.month}, ${p.hour}:${p.minute} ${String(p.dayPeriod).toUpperCase()}`,
  );
  await expect(page.locator('[data-not-back]')).toBeVisible();

  await db().refund.update({ where: { id: refund.id }, data: { requestedAt: new Date(Date.now() - 25 * 3600_000) } });
  expect((await (await api.post('/api/refunds/expire-overdue', { headers: await world.asAdmin() })).json()).refundIds).toContain(refund.id);
  await page.reload();
  await expect(page.locator('[data-decision-panel]')).toHaveAttribute('data-decision-panel', 'decided');
  await expect(page.locator('[data-return-state]')).toContainText('Not returned in time');
  await expect(page.locator('[data-approve]')).toHaveCount(0);
  await expect(page.locator('[data-step="expired"]')).toBeVisible();
});

// Phase 5E E11.1 (owner 2026-11-10: "Admin dont see Evidences Shown", "Also Photos and Videos"): the buyer's reason, its kind and
// the photos and videos they sent are on the review; the video is a real WebM the browser decodes.
test('what the buyer says: the reason, its kind, a photo and a playable video', async ({ page, api, buyer, seller, world }) => {
  const item = await world.listItem(seller, { title: 'Review page evidence', price: 180 });
  await world.fund(buyer, 300);
  const { id: orderId } = await world.buy(buyer, item.id);
  const asked = await api.post('/api/refunds', { headers: buyer.headers, data: { orderId, reason: 'Two keys are missing from the keyboard', reasonKind: 'MISSING_PARTS' } });
  expect(asked.status(), await asked.text()).toBe(201);
  const { refund } = await asked.json();
  const clip = await (await page.request.get('/harness/openings/locker-clip.webm')).body();
  const up = await api.post(`/api/refunds/${refund.id}/evidence`, { headers: buyer.headers, multipart: { files: { name: 'keys.png', mimeType: 'image/png', buffer: PNG } } });
  expect(up.status(), await up.text()).toBe(201);
  const up2 = await api.post(`/api/refunds/${refund.id}/evidence`, { headers: buyer.headers, multipart: { files: { name: 'keys.webm', mimeType: 'video/webm', buffer: clip } } });
  expect(up2.status(), await up2.text()).toBe(201);

  await loginUI(page, ADMIN);
  await open(page, refund.id);
  const claim = page.locator('[data-buyer-claim="reason"]');
  await expect(claim.locator('[data-claim-kind="MISSING_PARTS"]')).toHaveText('Missing parts');
  await expect(claim.locator('[data-claim-reason]')).toContainText('Two keys are missing from the keyboard');
  await expect(claim.locator('[data-claim-evidence]')).toHaveAttribute('data-claim-evidence', '2');
  await expect.poll(() => claim.locator('[data-evidence-photo]').evaluate((i) => (i as HTMLImageElement).naturalWidth)).toBe(1);
  const video = claim.locator('[data-evidence-video]');
  await expect.poll(() => video.evaluate((v) => (v as HTMLVideoElement).videoWidth), { timeout: 15_000 }).toBe(640);

  // The admin list says why too.
  await page.goto('/refunds', { waitUntil: 'load', timeout: 60_000 });
  const why = page.locator(`[data-refund-why="${refund.id}"]`);
  await expect(why).toContainText('Missing parts');
  await expect(why).toContainText('Two keys are missing');
  await expect(why).toContainText('2 photos/videos sent');
});

test('an unknown refund is not found; without an admin session the page is not reachable', async ({ page }) => {
  await page.goto('/refunds/does-not-exist', { waitUntil: 'load', timeout: 60_000 });
  await page.waitForURL((u) => u.pathname.startsWith('/auth/login'), { timeout: 30_000 });

  await loginUI(page, ADMIN);
  await page.goto('/refunds/does-not-exist', { waitUntil: 'load', timeout: 60_000 });
  await expect(page.locator('[data-refund-review="not-found"]')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText('No refund with this link')).toBeVisible();
});
