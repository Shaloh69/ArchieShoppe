import { db, expect, loginUI, test } from '../_works';

/**
 * Owner's admin revisions of 2026-12-01 (docs/decisions/auto-renew-timed-ban-returned-items.md), against the real API and DB:
 * - Overview: no "Locker fleet" tile.
 * - Reports: no Financial Health or Users & Growth tab; the Period filter takes an exact date and time range (validated, hourly
 *   for two days or less).
 * - Users: deactivate for a set length (7 days): the DB keeps when it ends and the panel says it is temporary.
 */

test.describe.configure({ mode: 'serial', timeout: 180_000 });

const ADMIN = { email: process.env.ADMIN_EMAIL ?? 'admin@unithrift.edu.ph', password: process.env.ADMIN_PASSWORD ?? 'AdminPassword123!' };

test('overview: the Locker fleet tile is gone, the other figures stay', async ({ page }) => {
  await loginUI(page, ADMIN);
  await page.goto('/overview', { waitUntil: 'load', timeout: 60_000 });
  await expect(page.getByText('Active items', { exact: true })).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText('Platform float', { exact: true })).toBeVisible();
  await expect(page.getByText('Locker fleet', { exact: true })).toHaveCount(0);
});

test('reports: the two tabs are gone; a custom date and time range is validated, then applied by the hour', async ({ page, buyer, world }) => {
  await world.fund(buyer, 150); // a top-up inside the range below
  await loginUI(page, ADMIN);
  await page.goto('/reports', { waitUntil: 'load', timeout: 60_000 });
  await expect(page.getByRole('tab', { name: 'Sales' })).toBeVisible({ timeout: 30_000 });
  await expect(page.getByRole('tab', { name: 'Financial Health' })).toHaveCount(0);
  await expect(page.getByRole('tab', { name: 'Users & Growth' })).toHaveCount(0);

  await page.locator('[data-reports-custom]').click();
  const range = page.locator('[data-reports-range]');
  await expect(range).toBeVisible();
  // End before start: refused, nothing applied.
  await range.locator('input[name="from"]').fill('2026-12-01T12:00');
  await range.locator('input[name="to"]').fill('2026-12-01T09:00');
  await range.locator('[data-reports-apply]').click();
  await expect(range.locator('[data-reports-range-error]')).toHaveText('The start must be before the end.');
  await expect(page.locator('[data-reports-period]')).toHaveAttribute('data-reports-period', 'days');

  // The last six hours: applied, the request carries from/to, the charts say hourly.
  const pad = (n: number) => String(n).padStart(2, '0');
  const local = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  await range.locator('input[name="from"]').fill(local(new Date(Date.now() - 6 * 3_600_000)));
  await range.locator('input[name="to"]').fill(local(new Date(Date.now() + 60_000)));
  const req = page.waitForRequest((r) => r.url().includes('/api/reports/daily?') && r.url().includes('from='));
  await range.locator('[data-reports-apply]').click();
  const url = new URL((await req).url());
  expect(url.searchParams.get('from')).toBeTruthy();
  expect(url.searchParams.get('to')).toBeTruthy();
  await expect(page.locator('[data-reports-period]')).toHaveAttribute('data-reports-period', 'custom');
  await expect(page.getByText(/Hourly Sales/).first()).toBeVisible({ timeout: 30_000 });
});

test('users: deactivate for 7 days; the end is stored and shown as temporary', async ({ page, buyer }) => {
  await loginUI(page, ADMIN);
  await page.goto(`/users?user=${buyer.id}`, { waitUntil: 'load', timeout: 60_000 });
  const panel = page.locator(`[data-user-panel="${buyer.id}"]`);
  await expect(panel).toHaveAttribute('data-user-detail', 'ready', { timeout: 30_000 });
  await panel.locator('[data-user-deactivate]').click();
  const dialog = page.locator('[data-user-status-dialog="deactivate"]');
  await dialog.locator('[data-user-duration] input[value="168"]').check({ force: true });
  await dialog.locator('textarea[name="reason"]').fill('A one-week ban for the revisions test');
  await dialog.getByRole('button', { name: 'Deactivate' }).click();
  await expect(panel.locator('[data-user-account]')).toHaveAttribute('data-user-account', 'deactivated', { timeout: 30_000 });

  const row = await db().user.findUniqueOrThrow({ where: { id: buyer.id } });
  expect(row.deactivatedAt).not.toBeNull();
  expect(Math.abs((row.deactivatedUntil?.getTime() ?? 0) - (Date.now() + 168 * 3_600_000))).toBeLessThan(5 * 60_000);
  await expect(panel.locator('[data-user-deactivated-until]')).toContainText('Temporary: reactivated automatically');
});
