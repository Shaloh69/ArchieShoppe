import { db, expect, loginUI, test } from '../_works';

/**
 * pages/admin-problem-reports works check (design/references/pages/admin-problem-reports/NOTES.md), Phase 5E E11.16/E11.18,
 * against the real local API and DB: a buyer's real report on a held order is listed, the dialog shows the order and the parties,
 * deciding needs a note, refunding the buyer and charging the seller moves the money and writes the penalty; a listing report is
 * dismissed with a note; a report on a listing takes it down; non-admins never reach the page.
 */

test.describe.configure({ mode: 'serial', timeout: 180_000 });

const ADMIN = { email: process.env.ADMIN_EMAIL ?? 'admin@unithrift.edu.ph', password: process.env.ADMIN_PASSWORD ?? 'AdminPassword123!' };

async function openQueue(page: any, query = '') {
  await page.goto(`/problem-reports${query}`, { waitUntil: 'load', timeout: 60_000 });
  await expect(page.locator('[data-problem-reports="ready"]')).toBeVisible({ timeout: 30_000 });
}

test('a buyer\'s report on a held order: read it, refund the buyer and charge the seller', async ({ page, api, buyer, seller, world }) => {
  const item = await world.listItem(seller, { title: 'Admin report works bag', price: 150 });
  await world.fund(buyer, 400);
  const order = await world.buy(buyer, item.id);
  const report = (await (await api.post('/api/problem-reports', {
    headers: buyer.headers,
    data: { target: 'ORDER', orderId: order.id, reason: 'WRONG_OR_DAMAGED_ITEM', text: 'The bag in the locker was torn, not as photographed' },
  })).json()).report;
  expect(await world.balance(buyer)).toBeLessThan(400);

  await loginUI(page, ADMIN);
  await openQueue(page);
  const row = page.locator(`[data-report="${report.id}"]`);
  await expect(row).toContainText('Wrong or damaged item');
  await expect(row.locator('[data-report-text]')).toContainText('torn');

  await row.locator('[data-report-decide]').click();
  const dialog = page.locator('[data-problem-decide-dialog]');
  await expect(dialog.locator('[data-detail-order]')).toContainText('Admin report works bag');
  // Dismiss is the default, and it still needs a note.
  await dialog.getByRole('button', { name: 'Decide' }).click();
  await expect(dialog.getByText('Say how you decided')).toBeVisible();

  await dialog.locator('[data-problem-outcome]').getByText('Act on it').click();
  // Acting with nothing chosen is refused before anything is sent.
  await dialog.locator('textarea[name="note"]').fill('The clip matches the report');
  await dialog.getByRole('button', { name: 'Decide' }).click();
  await expect(dialog.getByText('Choose at least one action')).toBeVisible();

  await dialog.locator('[data-action="refund"]').check();
  await dialog.locator('[data-action="penalty"]').check();
  await dialog.locator('[data-problem-penalty-user]').getByText(/seller/).first().click();
  await dialog.locator('input[name="amount"]').fill('30');
  await dialog.locator('textarea[name="penaltyReason"]').fill('Item was not as listed');
  await dialog.getByRole('button', { name: 'Decide' }).click();
  await expect(row).toBeHidden();

  const done = await db().problemReport.findUniqueOrThrow({ where: { id: report.id } });
  expect(done.status).toBe('ACTIONED');
  expect(done.decision).toBe('The clip matches the report');
  expect((await db().order.findUniqueOrThrow({ where: { id: order.id } })).status).toBe('REFUNDED');
  expect(await world.balance(buyer)).toBe(400); // everything paid (price + fee) came back
  const penalty = await db().penalty.findFirstOrThrow({ where: { userId: seller.id, orderId: order.id } });
  expect(Number(penalty.amount)).toBe(30);

  await page.locator('[data-problem-status] [data-segment="done"]').click();
  await expect(page.locator(`[data-report="${report.id}"] [data-report-decided]`)).toContainText('The clip matches the report');
});

test('a listing report: dismissed with a note, and another takes the listing down', async ({ page, api, buyer, seller, world }) => {
  const a = await world.listItem(seller, { title: 'Admin report works lamp', price: 80 });
  const ra = (await (await api.post('/api/problem-reports', {
    headers: buyer.headers,
    data: { target: 'LISTING', itemId: a.id, reason: 'FAKE_LISTING', text: 'The photos are copied from another shop' },
  })).json()).report;

  await loginUI(page, ADMIN);
  await openQueue(page, '?target=LISTING');
  const rowA = page.locator(`[data-report="${ra.id}"]`);
  await rowA.locator('[data-report-decide]').click();
  const dialog = page.locator('[data-problem-decide-dialog]');
  await expect(dialog.locator('[data-detail-listing]')).toContainText('Admin report works lamp');
  await dialog.locator('textarea[name="note"]').fill('The photos are the seller\'s own');
  await dialog.getByRole('button', { name: 'Decide' }).click();
  await expect(rowA).toBeHidden();
  expect((await db().problemReport.findUniqueOrThrow({ where: { id: ra.id } })).status).toBe('DISMISSED');
  expect((await db().item.findUniqueOrThrow({ where: { id: a.id } })).status).toBe('ACTIVE');

  const rb = (await (await api.post('/api/problem-reports', {
    headers: buyer.headers,
    data: { target: 'LISTING', itemId: a.id, reason: 'PROHIBITED_LISTING', text: 'This listing sells something not allowed' },
  })).json()).report;
  await openQueue(page, '?target=LISTING');
  const rowB = page.locator(`[data-report="${rb.id}"]`);
  await rowB.locator('[data-report-decide]').click();
  await dialog.locator('[data-problem-outcome]').getByText('Act on it').click();
  await dialog.locator('[data-action="hide"]').check();
  await dialog.locator('textarea[name="note"]').fill('Not allowed on the shop');
  await dialog.getByRole('button', { name: 'Decide' }).click();
  await expect(rowB).toBeHidden();
  expect((await db().problemReport.findUniqueOrThrow({ where: { id: rb.id } })).status).toBe('ACTIONED');
  expect((await db().item.findUniqueOrThrow({ where: { id: a.id } })).status).not.toBe('ACTIVE');
});

test('without an admin session the page is not reachable', async ({ page }) => {
  await page.goto('/problem-reports', { waitUntil: 'load', timeout: 60_000 });
  await page.waitForURL((u) => u.pathname.startsWith('/auth/login'), { timeout: 30_000 });
});
