import type { Page } from '@playwright/test';
import { loginAs } from '../../_visual-helpers';
import { shot, test } from '../_redesign';

/**
 * pages/admin-subscriptions (Phase 5E E2.4, NEW admin page from the template): active rentals (empty, a listing for sale), all
 * statuses, scoped to a user, empty, loading, failed, and the extend dialog with its error, at 390/768/1440 with the
 * reduced-motion twin, on frozen API responses. Admin's shell around it is its existing look.
 * Reference: design/references/pages/admin-subscriptions/
 */

test.describe.configure({ timeout: 90_000 });

const user = (id: string, fullName: string) => ({ id, fullName, email: `${fullName.toLowerCase().replace(/[^a-z]/g, '')}@demo.uclm.edu.ph` });
const row = (id: string, slotId: string, status: string, endsAt: string, daysLeft: number, who: ReturnType<typeof user>, items: object[] = [], extra: object = {}) => ({
  id,
  userId: who.id,
  slotId,
  planId: 'plan-fortnight',
  startsAt: '2026-11-01T02:00:00.000Z',
  endsAt,
  status,
  endedAt: null,
  daysLeft,
  plan: { id: 'plan-fortnight', planKey: 'two-weeks', name: 'Two weeks', durationDays: 14, price: '60.00' },
  user: who,
  items,
  ...extra,
});
const NICO = user('u-nico', 'Nico L.');
const IVY = user('u-ivy', 'Ivy T.');
const ACTIVE = [
  row('s-1', 'S-02', 'ACTIVE', '2026-11-15T02:00:00.000Z', 9, NICO),
  row('s-2', 'S-03', 'ACTIVE', '2026-11-12T02:00:00.000Z', 6, IVY, [{ id: 'i-1', title: 'Casio fx-991ES Plus calculator', status: 'ACTIVE', imageUrl: null, price: '450.00', slotId: 'S-03' }]),
];
const ALL = [
  ...ACTIVE,
  row('s-3', 'S-01', 'EXPIRED', '2026-10-28T02:00:00.000Z', 0, NICO),
  row('s-4', 'S-06', 'ENDED', '2026-10-30T02:00:00.000Z', 0, IVY, [], { endedAt: '2026-10-25T05:00:00.000Z' }),
];

async function openWith(page: Page, query: string, respond: 'loading' | 'error' | object[], state: string) {
  await page.route((u) => u.pathname === '/api/subscriptions/admin/all', async (r) => {
    if (respond === 'loading') return;
    if (respond === 'error') return r.fulfill({ status: 500, json: { message: 'Internal server error' } });
    return r.fulfill({ json: { total: respond.length, page: 1, limit: 100, subscriptions: respond } });
  });
  await loginAs(page, 'admin');
  await page.goto(`/subscriptions${query}`, { waitUntil: 'load', timeout: 60_000 });
  await page.locator(`[data-subscriptions="${state}"]`).waitFor({ timeout: 30_000 });
}

for (const [name, query, respond, state] of [
  ['active', '', ACTIVE, 'ready'],
  ['all', '?status=ALL', ALL, 'ready'],
  ['user', `?status=ALL&userId=${NICO.id}`, ALL.filter((r) => r.user.id === NICO.id), 'ready'],
  ['empty', '', [], 'ready'],
  ['loading', '', 'loading', 'loading'],
  ['error', '', 'error', 'failed'],
] as const) {
  test(`subscriptions: ${name}`, { tag: '@pages/admin-subscriptions' }, async ({ page }) => {
    await openWith(page, query, respond as never, state);
    await shot(page, `admin-subscriptions-${name}`);
  });
}

test('subscriptions: extend dialog', { tag: '@pages/admin-subscriptions' }, async ({ page }) => {
  await openWith(page, '', ACTIVE, 'ready');
  await page.locator('[data-subscription="s-1"] [data-subs-extend]').click();
  await page.locator('[data-subs-extend-dialog] input[name="days"]').fill('0');
  await page.locator('[data-subs-extend-dialog]').getByRole('button', { name: 'Extend' }).click();
  await page.locator('[data-subs-extend-dialog]').getByText('A whole number of days, 1 to 365.').waitFor();
  await shot(page, 'admin-subscriptions-extend-dialog', { fullPage: false });
});
