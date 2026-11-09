import type { Page } from '@playwright/test';
import { loginAs } from '../../_visual-helpers';
import { FROZEN_NOW, shot, test } from '../_redesign';

/**
 * pages/admin-users (Phase 5E E8.3, /users rebuilt by the owner's request from the template): the list with no account picked,
 * an unverified buyer, a seller, a deactivated account with its history, the deactivated filter, the deactivate dialog with its
 * reason error, the delete dialog (reason + typed email), a deleted account, loading and failed, at 390/768/1440 with the
 * reduced-motion twin, on frozen API responses. Reference: design/references/pages/admin-users/
 */

test.describe.configure({ timeout: 90_000 });

const AT = (days: number) => new Date(FROZEN_NOW.getTime() - days * 86_400_000).toISOString();
const ADMIN = { id: 'u-admin', fullName: 'System Admin', email: 'admin@unithrift.edu.ph' };
const u = (id: string, fullName: string, email: string, extra: object = {}) => ({
  id, fullName, email, role: 'BUYER', walletBalance: '0.00', isVerified: true, createdAt: AT(40), deactivatedAt: null, deletedAt: null,
  _count: { items: 0, buyerOrders: 2, sellerOrders: 0 }, ...extra,
});
const USERS = [
  u('u-ana', 'Ana Villanueva', 'anav@uclm.edu.ph', { isVerified: false, createdAt: AT(1), walletBalance: '150.00' }),
  u('u-nico', 'Nico Lim', 'nicol@uclm.edu.ph', { role: 'SELLER', walletBalance: '1240.50', createdAt: AT(12) }),
  u('u-rey', 'Reynaldo Cabahug Jr.', 'rey.cabahug@uclm.edu.ph', { role: 'SELLER', deactivatedAt: AT(2), walletBalance: '0.00', createdAt: AT(60) }),
  u('u-joy', 'Joy Tan', 'joyt@uclm.edu.ph', { createdAt: AT(30), walletBalance: '75.25' }),
  u('u-old', 'Deleted user', 'deleted-u-old@deleted.invalid', { deactivatedAt: AT(20), deletedAt: AT(19), isVerified: false }),
  u('u-admin', 'System Admin', 'admin@unithrift.edu.ph', { role: 'ADMIN', createdAt: AT(90) }),
];
const detail = (base: (typeof USERS)[number], extra: object = {}) => ({
  ...base,
  deactivationReason: null,
  deactivatedBy: null,
  items: base.role === 'SELLER' ? [{ id: 'i-1', title: 'Casio fx-991ES Plus calculator', status: 'ACTIVE' }, { id: 'i-2', title: 'Desk lamp with clamp', status: 'SOLD' }] : [],
  buyerOrders: [{ id: 'o-1', status: 'COMPLETED', amount: '210.00' }],
  statusChanges: [],
  open: { openOrders: 0, listingsOnSale: base.role === 'SELLER' ? 1 : 0, walletBalance: Number(base.walletBalance) },
  ...extra,
});
const DETAILS: Record<string, object> = {
  'u-ana': detail(USERS[0]),
  'u-nico': detail(USERS[1]),
  'u-rey': detail(USERS[2], {
    deactivationReason: 'Sold a counterfeit calculator twice',
    deactivatedBy: ADMIN.id,
    open: { openOrders: 1, listingsOnSale: 1, walletBalance: 0 },
    statusChanges: [
      { id: 'c-2', action: 'DEACTIVATE', reason: 'Sold a counterfeit calculator twice', createdAt: AT(2), admin: ADMIN },
      { id: 'c-1', action: 'REACTIVATE', reason: 'Reviewed: refunded the buyer in full', createdAt: AT(9), admin: ADMIN },
      { id: 'c-0', action: 'DEACTIVATE', reason: 'Did not drop off two approved listings', createdAt: AT(11), admin: ADMIN },
    ],
  }),
  'u-old': detail(USERS[4], {
    statusChanges: [
      { id: 'c-4', action: 'DELETE', reason: 'Graduated, asked for the account to be deleted', createdAt: AT(19), admin: ADMIN },
      { id: 'c-3', action: 'DEACTIVATE', reason: 'Graduated, asked for the account to be deleted', createdAt: AT(20), admin: ADMIN },
    ],
  }),
};

async function open(page: Page, query: string, opts: { held?: boolean; failed?: boolean } = {}) {
  await page.route((url) => url.pathname === '/api/users/admin/all', async (r) => {
    if (opts.held) return;
    if (opts.failed) return r.fulfill({ status: 500, json: { message: 'Internal server error' } });
    return r.fulfill({ json: { total: USERS.length, page: 1, limit: 200, users: USERS } });
  });
  await page.route((url) => /^\/api\/users\/admin\/u-[a-z]+$/.test(url.pathname), (r) => {
    const id = new URL(r.request().url()).pathname.split('/').pop()!;
    return r.fulfill({ json: { user: DETAILS[id] } });
  });
  await loginAs(page, 'admin');
  await page.goto(`/users${query}`, { waitUntil: 'load', timeout: 60_000 });
  await page.locator(`[data-users="${opts.held ? 'loading' : opts.failed ? 'failed' : 'ready'}"]`).waitFor({ timeout: 30_000 });
  if (query.includes('user=')) await page.locator('[data-user-detail="ready"]').waitFor({ timeout: 30_000 });
}

for (const [name, query, opts] of [
  ['list', '', {}],
  ['unverified-buyer', '?user=u-ana', {}],
  ['seller', '?user=u-nico', {}],
  ['deactivated', '?status=deactivated&user=u-rey', {}],
  ['deleted', '?status=deleted&user=u-old', {}],
  ['loading', '', { held: true }],
  ['error', '', { failed: true }],
] as const) {
  test(`users: ${name}`, { tag: '@pages/admin-users' }, async ({ page }) => {
    await open(page, query, opts);
    await shot(page, `admin-users-${name}`);
  });
}

test('users: deactivate dialog, reason missing', { tag: '@pages/admin-users' }, async ({ page }) => {
  await open(page, '?user=u-nico');
  await page.locator('[data-user-deactivate]').click();
  const dialog = page.locator('[data-user-status-dialog="deactivate"]');
  await dialog.getByRole('button', { name: 'Deactivate' }).click();
  await dialog.getByText('Give the reason').waitFor();
  await shot(page, 'admin-users-deactivate-dialog', { fullPage: false });
});

test('users: delete dialog', { tag: '@pages/admin-users' }, async ({ page }) => {
  await open(page, '?status=deactivated&user=u-rey');
  await page.locator('[data-user-delete]').click();
  const dialog = page.locator('[data-user-status-dialog="delete"]');
  await dialog.locator('textarea[name="reason"]').fill('Asked for the account to be removed');
  await dialog.locator('input[name="confirmEmail"]').fill('rey@uclm.edu.ph');
  await dialog.getByRole('button', { name: 'Delete for good' }).click();
  await dialog.getByText("Type the account's email").waitFor();
  await shot(page, 'admin-users-delete-dialog', { fullPage: false });
});
