import type { Page } from '@playwright/test';
import { loginAs } from '../../_visual-helpers';
import { shot, test } from '../_redesign';

/**
 * pages/admin-stock (Phase 5E E5.4, NEW admin page from the template): reports to resolve (with recorded and unrecorded
 * openings), resolved, empty, loading, failed, and the resolve dialog (whom to charge) with its error, at 390/768/1440 with the
 * reduced-motion twin, on frozen API responses. Reference: design/references/pages/admin-stock/
 */

test.describe.configure({ timeout: 90_000 });

const seller = { id: 'u-nico', fullName: 'Nico L.', email: 'nicol@demo.uclm.edu.ph' };
const buyer = { id: 'u-ana', fullName: 'Ana V.', email: 'anav@demo.uclm.edu.ph' };
const opening = (id: string, role: string, who: typeof buyer | null, at: string, recorded: boolean) => ({
  id,
  role,
  userId: who?.id ?? null,
  unlockedAt: at,
  recordingStatus: recorded ? 'DONE' : 'UNAVAILABLE',
  recordingUrl: recorded ? '/media/recordings/rec-x.webm' : null,
  user: who,
});
const report = (id: string, status: string, extra: object = {}) => ({
  id,
  itemId: 'i-1',
  expected: 5,
  counted: 3,
  shortfall: 2,
  status,
  note: 'Two packs missing after the weekend',
  resolvedAt: null,
  resolveNote: null,
  penaltyId: null,
  createdAt: '2026-11-05T03:00:00.000Z',
  item: { id: 'i-1', title: 'Resistor pack (10 pcs)', slotId: 'S-03', price: '45.00', seller },
  openings: [
    opening('o-1', 'BUYER', buyer, '2026-11-04T05:00:00.000Z', true),
    opening('o-2', 'SELLER', seller, '2026-11-04T09:30:00.000Z', false),
  ],
  ...extra,
});
const OPEN = [report('r-1', 'OPEN'), report('r-2', 'OPEN', { shortfall: 1, counted: 4, openings: [], note: null })];
const RESOLVED = [report('r-3', 'RESOLVED', { resolvedAt: '2026-11-05T07:00:00.000Z', resolveNote: 'The pickup clip shows four packs taken', penaltyId: 'p-1' })];

async function openWith(page: Page, query: string, respond: 'loading' | 'error' | object[], state: string) {
  await page.route((u) => u.pathname === '/api/stock/reports', async (r) => {
    if (respond === 'loading') return;
    if (respond === 'error') return r.fulfill({ status: 500, json: { message: 'Internal server error' } });
    return r.fulfill({ json: { reports: respond } });
  });
  await loginAs(page, 'admin');
  await page.goto(`/stock${query}`, { waitUntil: 'load', timeout: 60_000 });
  await page.locator(`[data-stock="${state}"]`).waitFor({ timeout: 30_000 });
}

for (const [name, query, respond, state] of [
  ['open', '', OPEN, 'ready'],
  ['resolved', '?status=RESOLVED', RESOLVED, 'ready'],
  ['empty', '', [], 'ready'],
  ['loading', '', 'loading', 'loading'],
  ['error', '', 'error', 'failed'],
] as const) {
  test(`stock: ${name}`, { tag: '@pages/admin-stock' }, async ({ page }) => {
    await openWith(page, query, respond as never, state);
    await shot(page, `admin-stock-${name}`);
  });
}

test('stock: resolve dialog', { tag: '@pages/admin-stock' }, async ({ page }) => {
  await openWith(page, '', OPEN, 'ready');
  await page.locator('[data-report="r-1"] [data-report-resolve]').click();
  await page.locator('[data-report-resolve-dialog]').getByRole('button', { name: 'Resolve' }).click();
  await page.locator('[data-report-resolve-dialog]').getByText('Say what the recordings showed.').waitFor();
  await shot(page, 'admin-stock-resolve-dialog', { fullPage: false });
});
