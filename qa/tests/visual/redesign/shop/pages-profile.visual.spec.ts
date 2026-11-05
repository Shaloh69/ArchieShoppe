import { loginAs } from '../../_visual-helpers';
import { shotTop as shot, test, withState } from '../_redesign';

/**
 * pages/shop-profile (Phase 5D): signed out, buyer, seller, field errors, at every shop viewport with the reduced-motion twin,
 * from frozen API responses. The demo account's own fields are frozen on /api/auth/me. Reference: design/references/pages/shop-home/
 */

const PROFILE = process.env.PROFILE_PATH ?? '/harness/pages/shop-profile';

async function frozenMe(page: any, role: 'BUYER' | 'SELLER') {
  await page.route((u: URL) => u.pathname === '/api/auth/me', async (route: any) => {
    const res = await route.fetch();
    const body = await res.json();
    Object.assign(body.user, { fullName: role === 'BUYER' ? 'Demo Buyer' : 'Demo Seller', walletBalance: '1000.00', role, createdAt: '2026-09-01T00:00:00.000Z', avatarUrl: undefined });
    await route.fulfill({ response: res, json: body });
  });
  await page.route((u: URL) => u.pathname === '/api/items/my/listings', (r: any) => r.fulfill({ json: { total: 3, items: [] } }));
}

test('profile signed out', { tag: '@pages/shop-profile' }, async ({ page }) => {
  await page.goto(PROFILE, { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-profile-ready="signed-out"]').waitFor({ timeout: 30_000 });
  await shot(page, 'shop-profile-signed-out');
});

for (const [role, who] of [['BUYER', 'buyer'], ['SELLER', 'seller']] as const) {
  test(`profile ${who}`, { tag: '@pages/shop-profile' }, async ({ page }) => {
    await loginAs(page, who);
    await frozenMe(page, role);
    await withState(page, 'shop/pages/profile', 'populated', { '/api/orders/my/purchases?limit=1': 'purchases' });
    await page.goto(PROFILE, { waitUntil: 'load', timeout: 60_000 });
    await page.locator('[data-profile-form]').waitFor({ timeout: 30_000 });
    await page.locator('[data-stat="orders"] span').first().waitFor();
    await shot(page, `shop-profile-${who}`);
  });
}

test('profile field errors', { tag: '@pages/shop-profile' }, async ({ page }) => {
  await loginAs(page, 'buyer');
  await frozenMe(page, 'BUYER');
  await withState(page, 'shop/pages/profile', 'populated', { '/api/orders/my/purchases?limit=1': 'purchases' });
  await page.goto(PROFILE, { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-profile-form]').waitFor({ timeout: 30_000 });
  await page.getByLabel('Full name').fill('');
  await page.getByLabel('New password').first().fill('short');
  await page.locator('[data-profile-save]').click();
  await page.getByRole('alert').first().waitFor();
  await shot(page, 'shop-profile-field-errors');
});
