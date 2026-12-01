import type { Page } from '@playwright/test';
import { loginAs } from '../../_visual-helpers';
import { shotTop as shot, test, accountLoaded } from '../_redesign';

/**
 * pages/shop-lockers (Phase 5E E2.3, NEW, from the template): signed out, loading, failed, empty, populated (an empty locker, one
 * holding a listing for sale, one with a sale awaiting pickup, past rentals) and the rent dialog, at every shop viewport with the
 * reduced-motion twin, on frozen API responses. Reference: design/references/pages/shop-lockers/
 */

test.describe.configure({ timeout: 90_000 });

const LOCKERS = process.env.LOCKERS_PATH ?? '/harness/pages/shop-lockers';

const plan = (id: string, name: string, days: number, price: string, highlight = false) => ({ id, planKey: name.toLowerCase(), name, durationDays: days, price, highlight });
const PLANS = [plan('plan-week', 'Weekly', 7, '35.00'), plan('plan-fortnight', 'Two weeks', 14, '60.00', true), plan('plan-month', 'Monthly', 30, '110.00')];

const sub = (id: string, slotId: string, status: string, endsAt: string, daysLeft: number, items: object[] = [], extra: object = {}) => ({
  id,
  userId: 'frame-seller',
  slotId,
  planId: 'plan-fortnight',
  startsAt: '2026-11-01T02:00:00.000Z',
  endsAt,
  status,
  endedAt: null,
  daysLeft,
  plan: { id: 'plan-fortnight', planKey: 'two weeks', name: 'Two weeks', durationDays: 14, price: '60.00' },
  items,
  ...extra,
});
const item = (id: string, title: string, status: string, slotId: string) => ({ id, title, status, imageUrl: null, price: '450.00', slotId });

const POPULATED = [
  // Owner 2026-12-01: automatic renewal off on the first, on for the other two.
  sub('sub-1', 'S-02', 'ACTIVE', '2026-11-15T02:00:00.000Z', 9, [], { autoRenew: false }),
  sub('sub-2', 'S-03', 'ACTIVE', '2026-11-12T02:00:00.000Z', 6, [item('it-1', 'Casio fx-991ES Plus calculator', 'ACTIVE', 'S-03')], { autoRenew: true }),
  sub('sub-3', 'S-05', 'ACTIVE', '2026-11-08T10:00:00.000Z', 2, [item('it-2', 'UCLM Intramurals Jersey', 'PENDING', 'S-05')], { autoRenew: true }),
  sub('sub-4', 'S-01', 'EXPIRED', '2026-10-28T02:00:00.000Z', 0),
  sub('sub-5', 'S-06', 'ENDED', '2026-10-30T02:00:00.000Z', 0, [], { endedAt: '2026-10-25T05:00:00.000Z' }),
];

async function serve(page: Page, mine: 'loading' | 'error' | object[], wallet = '1000.00') {
  // The nav shows the live wallet balance: frozen, as pages-history does.
  await page.route((u) => u.pathname === '/api/auth/me', async (route) => {
    const res = await route.fetch();
    const body = await res.json();
    body.user.walletBalance = wallet;
    await route.fulfill({ response: res, json: body });
  });
  await page.route((u) => u.pathname === '/api/lockers/plans', (r) => r.fulfill({ json: { plans: PLANS } }));
  await page.route((u) => u.pathname === '/api/subscriptions/mine', async (r) => {
    if (mine === 'loading') return;
    if (mine === 'error') return r.fulfill({ status: 500, json: { message: 'Internal server error' } });
    return r.fulfill({ json: { subscriptions: mine } });
  });
}

async function open(page: Page, state: string) {
  await page.goto(LOCKERS, { waitUntil: 'load', timeout: 60_000 });
  await accountLoaded(page); // the marker reads "loading" before sign-in too (_redesign.ts)
  await page.locator(`[data-lockers-ready="${state}"]`).waitFor({ timeout: 30_000 });
}

test('lockers signed out', { tag: '@pages/shop-lockers' }, async ({ page }) => {
  await open(page, 'signed-out');
  await shot(page, 'shop-lockers-signed-out');
});

for (const [name, mine, state] of [
  ['populated', POPULATED, 'ready'],
  ['empty', [], 'ready'],
  ['loading', 'loading', 'loading'],
  ['error', 'error', 'failed'],
] as const) {
  test(`lockers ${name}`, { tag: '@pages/shop-lockers' }, async ({ page }) => {
    await loginAs(page, 'sales');
    await serve(page, mine as never);
    await open(page, state);
    await shot(page, `shop-lockers-${name}`);
  });
}

// Owner 2026-12-01: a wallet short of the next automatic renewal (₱20 against ₱60) is warned on the rows that renew.
test('lockers short wallet', { tag: '@pages/shop-lockers' }, async ({ page }) => {
  await loginAs(page, 'sales');
  await serve(page, POPULATED, '20.00');
  await open(page, 'ready');
  await page.locator('[data-locker-short]').first().waitFor();
  await shot(page, 'shop-lockers-short-wallet');
});

test('lockers rent dialog', { tag: '@pages/shop-lockers' }, async ({ page }) => {
  await loginAs(page, 'sales');
  await serve(page, POPULATED);
  await open(page, 'ready');
  await page.locator('[data-lockers-rent]').click();
  await page.locator('[data-lockers-rent-dialog]').getByRole('button', { name: 'Rent it' }).click();
  await page.locator('[data-lockers-rent-dialog]').getByText('Choose how long you want the locker.').waitFor();
  await shot(page, 'shop-lockers-rent-dialog', { fullPage: false });
});
