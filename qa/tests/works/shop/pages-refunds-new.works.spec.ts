import type { Page } from '@playwright/test';
import { db, expect, loginUI, test } from '../_works';

/**
 * pages/shop-refunds-new works check, against the real local API and DB (design/references/pages/shop-refunds-new/NOTES.md).
 * 1 signed out: the log-in gate; 2 no order chosen; 3 someone else's order is "not found"; 4 a short reason is refused with nothing
 * sent; 5 a valid request creates the refund row (REQUESTED, FULL within 12 h, the reason) and moves the order to
 * REFUND_REQUESTED, and the page shows the amount the API computed; 6 an order that already has a refund is not offered again.
 */

test.describe.configure({ mode: 'serial', timeout: 180_000 });

const REFUND = process.env.REFUND_PATH ?? '/harness/pages/shop-refunds-new';
const ready = (page: Page, state: string) => expect(page.locator('[data-refund-ready]')).toHaveAttribute('data-refund-ready', state, { timeout: 30_000 });

test.describe('refund request', () => {
  test('signed out shows the log-in gate', async ({ page }) => {
    await page.goto(`${REFUND}?orderId=x`, { waitUntil: 'load', timeout: 60_000 });
    await ready(page, 'signed-out');
  });

  test('no order chosen', async ({ page, buyer }) => {
    await loginUI(page, buyer);
    await page.goto(REFUND, { waitUntil: 'load', timeout: 60_000 });
    await ready(page, 'none');
  });

  test("someone else's order is not found", async ({ page, buyer, seller, world, api, created }) => {
    const { register } = await import('../_works');
    const item = await world.listItem(seller, { title: 'Works refund other', price: 140 });
    const other = await register(api, 'BUYER', created);
    await world.fund(other, 300);
    const order = await world.buy(other, item.id);
    await loginUI(page, buyer);
    await page.goto(`${REFUND}?orderId=${order.id}`, { waitUntil: 'load', timeout: 60_000 });
    await ready(page, 'notfound');
  });

  test('a short reason is refused with nothing sent', async ({ page, buyer, seller, world }) => {
    const item = await world.listItem(seller, { title: 'Works refund short', price: 140 });
    await world.fund(buyer, 300);
    const order = await world.buy(buyer, item.id);
    const sent: string[] = [];
    page.on('request', (r) => r.method() === 'POST' && r.url().includes('/api/refunds') && sent.push(r.url()));
    await loginUI(page, buyer);
    await page.goto(`${REFUND}?orderId=${order.id}`, { waitUntil: 'load', timeout: 60_000 });
    await ready(page, 'ready');
    await expect(page.locator('[data-refund-policy="FULL"]')).toBeVisible();
    await page.getByLabel('Reason').fill('too short');
    await page.locator('[data-refund-submit]').click();
    await expect(page.getByRole('alert').first()).toContainText(/10 characters/);
    expect(sent).toEqual([]);
  });

  test('a valid request creates the refund and the page shows the API amount; asking again is not offered', async ({ page, api, buyer, seller, world }) => {
    const item = await world.listItem(seller, { title: 'Works refund ok', price: 140 });
    await world.fund(buyer, 300);
    const order = await world.buy(buyer, item.id);
    await loginUI(page, buyer);
    await page.goto(`${REFUND}?orderId=${order.id}`, { waitUntil: 'load', timeout: 60_000 });
    await ready(page, 'ready');
    await page.getByLabel('Reason').fill('The item is not what the listing described.');
    await page.locator('[data-refund-submit]').click();
    const done = page.locator('[data-refund-done]');
    await expect(done).toBeVisible({ timeout: 20_000 });
    const refund = await db().refund.findFirst({ where: { orderId: order.id } });
    expect(refund.status).toBe('REQUESTED');
    expect(refund.policy).toBe('FULL');
    // Phase 5E E11.1: the reason is kept on the refund itself (it used to live only in the audit row).
    expect(refund.reason).toBe('The item is not what the listing described.');
    expect(refund.reasonKind).toBeNull();
    expect((await db().order.findUnique({ where: { id: order.id } })).status).toBe('REFUND_REQUESTED');
    await expect(done).toContainText(Number(refund.buyerRefundAmount).toLocaleString('en-PH', { minimumFractionDigits: 2 }));
    await page.goto(`${REFUND}?orderId=${order.id}`, { waitUntil: 'load', timeout: 60_000 });
    await ready(page, 'ineligible');
  });

  // Phase 5E E11.1 (owner 2026-11-10: "Refunds dont actually show why", "Also Photos and Videos"): the kind and the buyer's photos
  // and videos reach the DB; the buyer's and the seller's order cards say why; a wrong file type is refused before anything is sent.
  test('a request with a kind, a photo and a video: all stored, and both order cards show the reason', async ({ page, buyer, seller, world }) => {
    const item = await world.listItem(seller, { title: 'Works refund evidence', price: 140 });
    await world.fund(buyer, 300);
    const order = await world.buy(buyer, item.id);
    await loginUI(page, buyer);
    await page.goto(`${REFUND}?orderId=${order.id}`, { waitUntil: 'load', timeout: 60_000 });
    await ready(page, 'ready');
    await page.locator('select[name="reasonKind"]').selectOption('DAMAGED');
    await page.getByLabel('Reason').fill('The hinge is cracked and the lid falls off.');
    // A text file is refused in the form, nothing is sent.
    await page.locator('[data-refund-evidence-input]').setInputFiles({ name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('hello') });
    await page.locator('[data-refund-submit]').click();
    await expect(page.locator('[data-refund-evidence-error]')).toContainText('only photos');
    expect(await db().refund.count({ where: { orderId: order.id } })).toBe(0);
    const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
    const mp4 = Buffer.concat([Buffer.from([0, 0, 0, 0x18]), Buffer.from('ftypmp42'), Buffer.alloc(16)]);
    await page.locator('[data-refund-evidence-input]').setInputFiles([
      { name: 'hinge.png', mimeType: 'image/png', buffer: png },
      { name: 'lid.mp4', mimeType: 'video/mp4', buffer: mp4 },
    ]);
    await expect(page.locator('[data-refund-evidence-chosen]')).toContainText('hinge.png, lid.mp4');
    await page.locator('[data-refund-submit]').click();
    await expect(page.locator('[data-refund-done]')).toBeVisible({ timeout: 20_000 });
    await expect(page.locator('[data-refund-evidence-failed]')).toHaveCount(0);
    const refund = await db().refund.findFirstOrThrow({ where: { orderId: order.id } });
    expect(refund).toMatchObject({ reason: 'The hinge is cracked and the lid falls off.', reasonKind: 'DAMAGED' });
    const evidence = await db().refundEvidence.findMany({ where: { refundId: refund.id }, orderBy: { createdAt: 'asc' } });
    expect(evidence.map((e: any) => e.kind)).toEqual(['PHOTO', 'VIDEO']);

    // The buyer's purchase card, then the seller's sale card, show the reason and the kind.
    await page.goto('/history?tab=purchases', { waitUntil: 'load', timeout: 60_000 });
    const mine = page.locator(`[data-order="${order.id}"] [data-order-why-reason]`);
    await expect(mine).toContainText('You asked for a refund');
    await expect(mine).toContainText('Damaged');
    await expect(mine).toContainText('The hinge is cracked and the lid falls off.');
    await expect(mine).toContainText('2 photos or videos sent');
    await page.context().clearCookies();
    await loginUI(page, seller);
    await page.goto('/history?tab=sales', { waitUntil: 'load', timeout: 60_000 });
    await expect(page.locator(`[data-order="${order.id}"] [data-order-why-reason]`)).toContainText('The buyer asked for a refund');

    // The admin denies with a note: the buyer's card shows the decision.
    const admin = await world.asAdmin();
    const res = await page.request.post(`${process.env.API_URL ?? 'http://localhost:3001'}/api/refunds/${refund.id}/process`, { headers: admin, data: { approved: false, adminNotes: 'The crack is visible in the drop-off photo too' } });
    expect(res.status()).toBe(200);
    await page.context().clearCookies();
    await loginUI(page, buyer);
    await page.goto('/history?tab=purchases', { waitUntil: 'load', timeout: 60_000 });
    await expect(page.locator(`[data-order="${order.id}"] [data-order-why-decision]`)).toContainText('The crack is visible in the drop-off photo too');
  });
});
