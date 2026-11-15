import { db, expect, expectFocusOrder, loginUI, test } from '../_works';

/**
 * pages/admin-users works check (design/references/pages/admin-users/NOTES.md), Phase 5E E8.3, against the real API and DB: pick
 * an account (URL, panel); Verify writes isVerified; Make seller / Make buyer write the role; Deactivate needs a reason (the error
 * shows), then the DB has deactivatedAt + the reason + a DEACTIVATE change, the row and the filter show it and the user's own
 * sign-in is refused; Reactivate needs a reason, then sign-in works and the history lists both; Delete needs the email typed, is
 * only offered on a deactivated account, and removes an account with no history; keyboard order; no admin session, no page.
 */

test.describe.configure({ mode: 'serial', timeout: 180_000 });


// Test accounts start verified (2026-11-15, _works.ts register); these tests are about an account that is not yet.
test.beforeEach(async ({ buyer }) => {
  await db().user.update({ where: { id: buyer.id }, data: { isVerified: false } });
});

const ADMIN = { email: process.env.ADMIN_EMAIL ?? 'admin@unithrift.edu.ph', password: process.env.ADMIN_PASSWORD ?? 'AdminPassword123!' };

async function openUser(page: import('@playwright/test').Page, id: string) {
  await loginUI(page, ADMIN);
  await page.goto(`/users?user=${id}`, { waitUntil: 'load', timeout: 60_000 });
  await expect(page.locator('[data-users="ready"]')).toBeVisible({ timeout: 30_000 });
  await expect(page.locator(`[data-user-panel="${id}"][data-user-detail="ready"]`)).toBeVisible({ timeout: 30_000 });
  return page.locator(`[data-user-panel="${id}"]`);
}

test('pick from the list, verify, make seller and back to buyer', async ({ page, api, buyer }) => {
  await loginUI(page, ADMIN);
  await page.goto('/users', { waitUntil: 'load', timeout: 60_000 });
  await expect(page.locator('[data-users="ready"]')).toBeVisible({ timeout: 30_000 });
  await expect(page.locator('[data-user-panel="none"]')).toBeVisible();
  await page.locator('[data-users-search] input, input[type="search"]').first().fill(buyer.email);
  await page.locator(`[data-user-row="${buyer.id}"]`).click();
  await expect(page).toHaveURL(new RegExp(`[?&]user=${buyer.id}`));
  const panel = page.locator(`[data-user-panel="${buyer.id}"]`);
  await expect(panel).toHaveAttribute('data-user-detail', 'ready');

  await panel.locator('[data-user-verify]').click();
  await expect.poll(async () => (await db().user.findUniqueOrThrow({ where: { id: buyer.id } })).isVerified).toBe(true);
  await expect(panel.locator('[data-user-verification]')).toHaveAttribute('data-user-verification', 'yes');

  await panel.locator('[data-user-make-seller]').click();
  await expect.poll(async () => (await db().user.findUniqueOrThrow({ where: { id: buyer.id } })).role).toBe('SELLER');
  await panel.locator('[data-user-make-buyer]').click();
  await expect.poll(async () => (await db().user.findUniqueOrThrow({ where: { id: buyer.id } })).role).toBe('BUYER');
  void api;
});

test('deactivate with a reason (required), sign-in refused; reactivate with a reason, sign-in back; history lists both', async ({ page, api, buyer }) => {
  const panel = await openUser(page, buyer.id);
  await panel.locator('[data-user-deactivate]').click();
  const dialog = page.locator('[data-user-status-dialog="deactivate"]');
  await dialog.getByRole('button', { name: 'Deactivate' }).click();
  await expect(dialog.getByText('Give the reason')).toBeVisible();
  expect((await db().user.findUniqueOrThrow({ where: { id: buyer.id } })).deactivatedAt).toBeNull();
  await dialog.locator('textarea[name="reason"]').fill('Sold a counterfeit calculator twice');
  await dialog.getByRole('button', { name: 'Deactivate' }).click();
  await expect(panel.locator('[data-user-account]')).toHaveAttribute('data-user-account', 'deactivated');
  const row = await db().user.findUniqueOrThrow({ where: { id: buyer.id } });
  expect(row.deactivatedAt).not.toBeNull();
  expect(row.deactivationReason).toBe('Sold a counterfeit calculator twice');
  await expect(panel.locator('[data-user-deactivated]')).toContainText('Sold a counterfeit calculator twice');
  await expect(page.locator(`[data-user-row="${buyer.id}"]`)).toHaveAttribute('data-user-status', 'DEACTIVATED');
  expect((await api.post('/api/auth/login', { data: { email: buyer.email, password: buyer.password } })).status()).toBe(403);

  // The filter finds it.
  await page.locator('[data-users-status] [data-segment="deactivated"]').click();
  await expect(page.locator(`[data-user-row="${buyer.id}"]`)).toBeVisible();

  await panel.locator('[data-user-reactivate]').click();
  const back = page.locator('[data-user-status-dialog="reactivate"]');
  await back.locator('textarea[name="reason"]').fill('Reviewed: the seller refunded both buyers');
  await back.getByRole('button', { name: 'Reactivate' }).click();
  await expect(panel.locator('[data-user-account]')).toHaveAttribute('data-user-account', 'active');
  expect((await db().user.findUniqueOrThrow({ where: { id: buyer.id } })).deactivatedAt).toBeNull();
  expect((await api.post('/api/auth/login', { data: { email: buyer.email, password: buyer.password } })).status()).toBe(200);
  await expect(panel.locator('[data-user-change]')).toHaveCount(2);
  await expect(panel.locator('[data-user-change="REACTIVATE"]')).toContainText('the seller refunded both buyers');
});

test('delete: only on a deactivated account, the email typed; an account with no history is removed', async ({ page, api, buyer, world }) => {
  const admin = await world.asAdmin();
  const panel = await openUser(page, buyer.id);
  await expect(panel.locator('[data-user-delete]')).toHaveCount(0); // active: no Delete
  expect((await api.post(`/api/users/admin/${buyer.id}/deactivate`, { headers: admin, data: { reason: 'Asked to leave UniThrift' } })).status()).toBe(200);
  await page.reload({ waitUntil: 'load' });
  await expect(panel).toHaveAttribute('data-user-detail', 'ready');
  await panel.locator('[data-user-delete]').click();
  const dialog = page.locator('[data-user-status-dialog="delete"]');
  await dialog.locator('textarea[name="reason"]').fill('Student asked for the account to be removed');
  await dialog.locator('input[name="confirmEmail"]').fill('wrong@uclm.edu.ph');
  await dialog.getByRole('button', { name: 'Delete for good' }).click();
  await expect(dialog.getByText("Type the account's email")).toBeVisible();
  expect(await db().user.count({ where: { id: buyer.id } })).toBe(1);
  await dialog.locator('input[name="confirmEmail"]').fill(buyer.email);
  await dialog.getByRole('button', { name: 'Delete for good' }).click();
  await expect.poll(() => db().user.count({ where: { id: buyer.id } })).toBe(0);
  await expect(page).not.toHaveURL(/[?&]user=/);
  await expect(page.locator(`[data-user-row="${buyer.id}"]`)).toHaveCount(0);
});

test('keyboard: the panel controls in reading order', async ({ page, buyer }) => {
  const panel = await openUser(page, buyer.id);
  await panel.locator('[data-user-verify]').focus();
  await expectFocusOrder(page, [/^Make seller$/, /^Deactivate account$/]);
});

test('without an admin session the page is not reachable', async ({ page }) => {
  await page.goto('/users', { waitUntil: 'load', timeout: 60_000 });
  await page.waitForURL((u) => u.pathname.startsWith('/auth/login'), { timeout: 30_000 });
});
