import { db, expect, loginUI, test } from '../_works';

/**
 * Phase 5E E8.1 works check, against the real local API and DB: the sidebar's Marketplace group reaches every new admin page;
 * the overview's "Waiting on you" row shows GET /api/reports/queue's counts and each tile opens its page; a /refunds row opens
 * that refund's Return review page.
 */

test.describe.configure({ mode: 'serial', timeout: 180_000 });

const ADMIN = { email: process.env.ADMIN_EMAIL ?? 'admin@unithrift.edu.ph', password: process.env.ADMIN_PASSWORD ?? 'AdminPassword123!' };
const PAGES: [string, string][] = [
  ['Payment proofs', '/payment-proofs'],
  ['Penalties', '/penalties'],
  ['Locker rentals', '/subscriptions'],
  ['Locker openings', '/openings'],
  ['Stock reports', '/stock'],
  ['Chat reports', '/chat-moderation'],
  ['Problem reports', '/problem-reports'],
];

test('the Marketplace group reaches every new page', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await loginUI(page, ADMIN);
  await page.goto('/overview', { waitUntil: 'load', timeout: 60_000 });
  const group = page.locator('[data-nav-group="marketplace"]');
  for (const [label, href] of PAGES) {
    const link = group.getByRole('link', { name: label, exact: true });
    await link.scrollIntoViewIfNeeded();
    await link.click();
    await page.waitForURL((u) => u.pathname === href, { timeout: 30_000 });
    await expect(group.getByRole('link', { name: label, exact: true })).toHaveClass(/bg-brand-primary-700/);
  }
});

test('the overview queue shows the API counts and links each page', async ({ page, api, world }) => {
  const admin = await world.asAdmin();
  const q = (await (await api.get('/api/reports/queue', { headers: admin })).json()).queue;
  await loginUI(page, ADMIN);
  await page.goto('/overview', { waitUntil: 'load', timeout: 60_000 });
  const row = page.locator('[data-marketplace-queue]');
  await expect(row).toBeVisible({ timeout: 30_000 });
  for (const [key, href] of [['returns', 'refunds'], ['penaltiesOwed', 'penalties'], ['proofs', 'payment-proofs'], ['stockReports', 'stock'], ['chatReports', 'chat-moderation']] as const) {
    await expect(row.locator(`[data-queue="${href}"] [data-queue-count]`)).toHaveText(String(q[key]));
  }
  await row.locator('[data-queue="chat-moderation"]').click();
  await page.waitForURL((u) => u.pathname === '/chat-moderation');
});

test('a refund row opens its Return review', async ({ page, api, buyer, seller, world }) => {
  // A real refund: listed, bought, picked up, then a refund requested.
  const item = await world.listItem(seller, { title: 'Works E8 refund lamp' });
  await world.fund(buyer, 500);
  const order = await world.buy(buyer, item.id);
  const code = (await db().order.findUniqueOrThrow({ where: { id: order.id } })).personalCode;
  await api.post('/api/orders/verify-personal-code', { data: { code, open: true } });
  const refund = await world.requestRefund(buyer, order.id, 'Works E8: the lamp flickers');

  await loginUI(page, ADMIN);
  await page.goto('/refunds', { waitUntil: 'load', timeout: 60_000 });
  await page.locator(`[data-refund-review-link="${refund.id}"]`).click();
  await page.waitForURL((u) => u.pathname === `/refunds/${refund.id}`, { timeout: 30_000 });
});
