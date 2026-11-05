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
    // The Refund table has no reason column: refundService writes the reason to the REFUND_REQUESTED audit row.
    const audit = await db().auditLog.findFirst({ where: { entity: order.id, action: 'REFUND_REQUESTED' } });
    expect(String((audit?.metadata as { reason?: string } | null)?.reason)).toContain('not what the listing described');
    expect((await db().order.findUnique({ where: { id: order.id } })).status).toBe('REFUND_REQUESTED');
    await expect(done).toContainText(Number(refund.buyerRefundAmount).toLocaleString('en-PH', { minimumFractionDigits: 2 }));
    await page.goto(`${REFUND}?orderId=${order.id}`, { waitUntil: 'load', timeout: 60_000 });
    await ready(page, 'ineligible');
  });
});
