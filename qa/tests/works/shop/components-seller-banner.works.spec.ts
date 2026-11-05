import type { Page } from '@playwright/test';
import { db, expect, loginUI, test } from '../_works';

/**
 * components/seller-banner works check (design/references/components/seller-banner/NOTES.md): the harness's live cell
 * (?live=seller) mounts the real banner for whoever is signed in. 1 a BUYER sees the invite with the fee and the cheapest
 * locker equal to the public API; 2 Start selling → Yes sends PATCH /api/users/me/role, the DB row is SELLER and an audit
 * row ROLE_UPGRADED exists, "You're a seller now" links to /sell; 3 Cancel sends nothing, Not now and Close hide it for
 * good (flag survives a reload) and send nothing; 4 not shown to a SELLER or a signed-out visitor; 5 the API's 400 (the DB
 * row already SELLER) shows its reason and changes nothing, offline shows the offline line, Try again then completes.
 */

test.describe.configure({ mode: 'serial', timeout: 180_000 });

const KEY = 'ut_seller_banner_dismissed';
const LIVE = '/harness/components/seller-banner?live=seller';
const banner = (page: Page) => page.locator('[data-live-seller] [data-seller-banner]');

/** Counts PATCH /api/users/me/role requests from the page. */
function countUpgrades(page: Page) {
  const seen = { n: 0 };
  page.on('request', (r) => {
    if (r.method() === 'PATCH' && r.url().endsWith('/api/users/me/role')) seen.n += 1;
  });
  return seen;
}

async function openAs(page: Page, who: { email: string; password: string } | null) {
  if (who) await loginUI(page, who);
  await page.goto(LIVE, { waitUntil: 'load', timeout: 60_000 });
  await page.evaluate((k) => localStorage.removeItem(k), KEY);
  await page.reload({ waitUntil: 'load' });
  await expect(page.locator('[data-live-role]')).toBeVisible({ timeout: 30_000 });
}

async function roleOf(id: string): Promise<string> {
  return (await db().user.findUnique({ where: { id }, select: { role: true } })).role;
}
async function upgradeAudits(id: string): Promise<number> {
  return db().auditLog.count({ where: { entity: id, action: 'ROLE_UPGRADED' } });
}

test.describe('seller banner', () => {
  test('a BUYER sees the invite with the fee and the cheapest locker from the API', async ({ page, buyer, api }) => {
    await openAs(page, buyer);
    await expect(page.locator('[data-live-role]')).toHaveAttribute('data-live-role', 'BUYER');
    await expect(banner(page)).toHaveAttribute('data-seller-banner', 'invite');

    const { feePct } = await (await api.get('/api/config/platform-fee')).json();
    const { plans } = await (await api.get('/api/lockers/plans')).json();
    const cheapest = [...plans].sort((a: any, b: any) => Number(a.price) - Number(b.price))[0];
    await expect(banner(page).locator('[data-seller-fee]')).toHaveText(`${feePct}%`);
    const locker = (await banner(page).locator('[data-seller-locker]').innerText()).replace(/[^\d.]/g, '');
    expect(Number(locker)).toBe(Number(cheapest.price));
    await expect(banner(page).locator('[data-seller-facts]')).toContainText(cheapest.name.toLowerCase());
    await expect(banner(page)).not.toContainText(/verified/i);
  });

  test('Start selling → Yes upgrades the real account: DB role SELLER, audit row, "You\'re a seller now"', async ({ page, buyer }) => {
    const upgrades = countUpgrades(page);
    await openAs(page, buyer);
    await banner(page).locator('[data-seller-start]').click();
    await expect(banner(page)).toHaveAttribute('data-seller-banner', 'confirm');
    expect(upgrades.n).toBe(0);
    expect(await roleOf(buyer.id)).toBe('BUYER');

    await banner(page).locator('[data-seller-confirm]').click();
    await expect(banner(page)).toHaveAttribute('data-seller-banner', 'done', { timeout: 15_000 });
    expect(upgrades.n).toBe(1);
    expect(await roleOf(buyer.id)).toBe('SELLER');
    expect(await upgradeAudits(buyer.id)).toBe(1);
    await expect(banner(page).locator('[data-seller-list]')).toHaveAttribute('href', '/sell');
    // the session was refreshed: the probe sees the new role
    await expect(page.locator('[data-live-role]')).toHaveAttribute('data-live-role', 'SELLER', { timeout: 15_000 });
  });

  test('Cancel sends nothing; Not now and Close hide it for good and send nothing', async ({ page, buyer }) => {
    const upgrades = countUpgrades(page);
    await openAs(page, buyer);
    await banner(page).locator('[data-seller-start]').click();
    await banner(page).locator('[data-seller-cancel]').click();
    await expect(banner(page)).toHaveAttribute('data-seller-banner', 'invite');

    for (const how of ['not-now', 'close'] as const) {
      if (how === 'close') {
        await page.evaluate((k) => localStorage.removeItem(k), KEY);
        await page.reload({ waitUntil: 'load' });
      }
      await expect(banner(page)).toHaveAttribute('data-seller-banner', 'invite', { timeout: 30_000 });
      await banner(page).locator(how === 'not-now' ? '[data-seller-not-now]' : '[data-seller-close]').click();
      await expect(banner(page)).toHaveCount(0);
      expect(await page.evaluate((k) => localStorage.getItem(k), KEY)).toBe('1');
      await page.reload({ waitUntil: 'load' });
      await expect(page.locator('[data-live-role]')).toHaveAttribute('data-live-role', 'BUYER', { timeout: 30_000 });
      await expect(page.locator('[data-live-dismissed]')).toHaveAttribute('data-live-dismissed', 'true');
      await expect(banner(page)).toHaveCount(0);
    }
    expect(upgrades.n).toBe(0);
    expect(await roleOf(buyer.id)).toBe('BUYER');
  });

  test('not shown to a SELLER or to a signed-out visitor', async ({ page, seller }) => {
    await openAs(page, null);
    await expect(page.locator('[data-live-role]')).toHaveAttribute('data-live-role', 'OUT');
    await expect(banner(page)).toHaveCount(0);

    await openAs(page, seller);
    await expect(page.locator('[data-live-role]')).toHaveAttribute('data-live-role', 'SELLER');
    await expect(banner(page)).toHaveCount(0);
  });

  test("the API's 400 shows its reason and changes nothing; offline shows the offline line; Try again completes", async ({ page, context, buyer }) => {
    const upgrades = countUpgrades(page);
    await openAs(page, buyer);
    await banner(page).locator('[data-seller-start]').click();

    // the account became a seller elsewhere while this page still thinks BUYER: the API refuses
    await db().user.update({ where: { id: buyer.id }, data: { role: 'SELLER' } });
    await banner(page).locator('[data-seller-confirm]').click();
    await expect(banner(page).locator('[data-seller-error]')).toContainText('Role upgrade only available for BUYER accounts');
    await expect(banner(page).locator('[data-seller-error]')).toContainText('Nothing on your account was changed.');
    await expect(banner(page)).toHaveAttribute('data-seller-banner', 'confirm');
    expect(upgrades.n).toBe(1);
    expect(await upgradeAudits(buyer.id)).toBe(0);

    // back to BUYER; offline: nothing reaches the API
    await db().user.update({ where: { id: buyer.id }, data: { role: 'BUYER' } });
    await context.setOffline(true);
    await banner(page).locator('[data-seller-confirm]').click();
    await expect(banner(page).locator('[data-seller-error]')).toContainText("You're offline.");
    expect(await roleOf(buyer.id)).toBe('BUYER');
    expect(await upgradeAudits(buyer.id)).toBe(0);

    await context.setOffline(false);
    await expect(banner(page).locator('[data-seller-confirm]')).toHaveText('Try again');
    await banner(page).locator('[data-seller-confirm]').click();
    await expect(banner(page)).toHaveAttribute('data-seller-banner', 'done', { timeout: 15_000 });
    expect(await roleOf(buyer.id)).toBe('SELLER');
    expect(await upgradeAudits(buyer.id)).toBe(1);
  });
});
