import type { Page } from '@playwright/test';
import { API_URL, db, expect, register, test, type Account } from '../_works';

/**
 * components/order-timeline works check (design/references/components/order-timeline/NOTES.md): the
 * history on the harness's live cell (?live=order&id=...) against the real API and DB. A fresh order has
 * one recorded step and the faded one to come; an admin completing it adds "Sale complete"; a real
 * refund adds "Refund asked" and, once approved, "Refund approved" with the amount; a refund past 24 h
 * is denied automatically and the sale completes; the seller reads their own wording; a stranger gets
 * the failed state.
 */

test.describe.configure({ mode: 'serial', timeout: 120_000 });

async function signIn(page: Page, who: Account) {
  const login = await page.request.post(`${API_URL}/api/auth/login`, { data: { email: who.email, password: who.password } });
  expect(login.status()).toBe(200);
}

const cell = (page: Page) => page.locator('[data-live-timeline-cell="in"]');
const timeline = (page: Page) => cell(page).locator('[data-live-timeline]');
const steps = (page: Page) => timeline(page).locator('[data-step]');
const step = (page: Page, key: string) => timeline(page).locator(`[data-step="${key}"]`);

async function open(page: Page, id: string) {
  await page.goto(`/harness/components/order-timeline?live=order&id=${id}`, { waitUntil: 'load', timeout: 60_000 });
  await expect(timeline(page).or(cell(page).locator('[data-timeline="failed"]'))).toBeVisible({ timeout: 30_000 });
}

const keys = async (page: Page) => steps(page).evaluateAll((els) => els.map((e) => e.getAttribute('data-step')));

test.describe('order timeline', () => {
  test('a fresh order shows its one recorded step and the step to come; an admin completing it adds "Sale complete"', async ({ page, buyer, seller, world }) => {
    await world.fund(buyer, 1000);
    const item = await world.listItem(seller, { title: 'Works timeline calculator', price: 150 });
    const order = await world.buy(buyer, item.id);
    const row = await db().order.findUnique({ where: { id: order.id }, include: { events: true } });
    const created = row.events.find((e: { event: string }) => e.event === 'ORDER_CREATED');

    await signIn(page, buyer);
    await open(page, order.id);
    expect(await keys(page)).toEqual(['paid', 'next']);
    await expect(step(page, 'paid').locator('[data-step-at]')).toHaveAttribute('data-step-at', created.createdAt.toISOString());
    await expect(step(page, 'paid').locator('[data-step-text]')).toContainText(`₱${Number(order.amount).toFixed(2)}`);
    await expect(step(page, 'next')).toHaveAttribute('data-tone', 'next');
    await expect(step(page, 'next').locator('[data-step-title]')).toContainText('Pick up before');
    await expect(step(page, 'next')).toContainText(`locker ${row.slotId}`);

    const admin = await world.asAdmin();
    expect((await page.request.post(`${API_URL}/api/orders/${order.id}/complete`, { headers: admin })).status()).toBe(200);
    await open(page, order.id);
    expect(await keys(page)).toEqual(['paid', 'complete']);
    await expect(step(page, 'complete')).toContainText('Sale complete');
    await expect(step(page, 'complete')).toContainText('by an admin');
    expect((await page.content()).toLowerCase()).not.toContain('picked up');
  });

  test('a real refund adds "Refund asked", then "Refund approved" with the amount back', async ({ page, buyer, seller, world }) => {
    await world.fund(buyer, 1000);
    const item = await world.listItem(seller, { title: 'Works timeline lamp', price: 200 });
    const order = await world.buy(buyer, item.id);
    const refund = await world.requestRefund(buyer, order.id, 'Works timeline refund: changed my mind');

    await signIn(page, buyer);
    await open(page, order.id);
    expect(await keys(page)).toEqual(['paid', 'refund-asked', 'next']);
    await expect(step(page, 'refund-asked')).toContainText('within 12 hours');
    await expect(step(page, 'next')).toContainText('Waiting for an admin');

    const admin = await world.asAdmin();
    expect((await page.request.post(`${API_URL}/api/refunds/${refund.id}/process`, { headers: admin, data: { approved: true, adminNotes: 'works order-timeline' } })).status()).toBe(200);
    await open(page, order.id);
    expect(await keys(page)).toEqual(['paid', 'refund-asked', 'refund-decided']);
    await expect(step(page, 'refund-decided')).toContainText('Refund approved');
    await expect(step(page, 'refund-decided')).toContainText(`₱${Number(order.amount).toFixed(2)} came back to your wallet`);
    const at = await steps(page).evaluateAll((els) => els.map((e) => e.querySelector('time')?.getAttribute('datetime') ?? ''));
    expect([...at].sort()).toEqual(at);
  });

  test('a refund asked past 24 hours is denied automatically and the sale completes', async ({ page, buyer, seller, world }) => {
    await world.fund(buyer, 1000);
    const item = await world.listItem(seller, { title: 'Works timeline jacket', price: 120 });
    const order = await world.buy(buyer, item.id);
    // Local throwaway order only: move it back past the 24 h window so the real policy is DENY.
    const past = new Date(Date.now() - 25 * 60 * 60 * 1000);
    await db().order.update({ where: { id: order.id }, data: { createdAt: past } });
    await db().orderEvent.updateMany({ where: { orderId: order.id, event: 'ORDER_CREATED' }, data: { createdAt: past } });
    const refund = await world.requestRefund(buyer, order.id, 'Works timeline refund: too late');
    expect(refund.status).toBe('DENIED');

    await signIn(page, buyer);
    await open(page, order.id);
    expect(await keys(page)).toEqual(['paid', 'refund-asked', 'refund-decided', 'complete']);
    await expect(step(page, 'refund-decided')).toHaveAttribute('data-tone', 'critical');
    await expect(step(page, 'refund-decided')).toContainText('Refund denied');
    await expect(step(page, 'refund-decided')).toContainText('automatically');
    await expect(step(page, 'complete')).toContainText('automatically');
  });

  test("the seller reads their own wording and never the pickup code; a stranger gets the failed state", async ({ page, api, buyer, seller, created, world }) => {
    await world.fund(buyer, 1000);
    const item = await world.listItem(seller, { title: 'Works timeline bag', price: 300 });
    const order = await world.buy(buyer, item.id);
    const row = await db().order.findUnique({ where: { id: order.id } });

    await signIn(page, seller);
    await open(page, order.id);
    await expect(timeline(page)).toHaveAttribute('data-viewer', 'seller');
    await expect(step(page, 'paid')).toContainText('Sold');
    await expect(step(page, 'paid')).toContainText('Your share is ₱300.00');
    await expect(step(page, 'next')).toContainText('The buyer collects it');
    expect(await page.content()).not.toContain(row.personalCode);

    const stranger = await register(api, 'BUYER', created);
    await signIn(page, stranger);
    await open(page, order.id);
    const failed = cell(page).locator('[data-timeline="failed"]');
    await expect(failed).toBeVisible();
    await expect(failed.locator('[data-state-reason]')).toHaveText('Access denied');
  });
});
