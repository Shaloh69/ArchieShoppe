import type { Page } from '@playwright/test';
import { loginAs } from '../../_visual-helpers';
import { shot, test } from '../_redesign';

/**
 * pages/admin-penalties (Phase 5E E3.4, NEW admin page from the template): accounts on hold and owed penalties, all statuses,
 * scoped to a user (with Issue), empty, loading, failed, and the waive dialog with its error, at 390/768/1440 with the
 * reduced-motion twin, on frozen API responses. Reference: design/references/pages/admin-penalties/
 */

test.describe.configure({ timeout: 90_000 });

const user = (id: string, fullName: string, held: string | null = null, review: string | null = null) => ({
  id,
  fullName,
  email: `${fullName.toLowerCase().replace(/[^a-z]/g, '')}@demo.uclm.edu.ph`,
  restrictedUntilReviewAt: held,
  reviewRequestedAt: review,
});
const ANA = user('u-ana', 'Ana V.', '2026-11-05T03:00:00.000Z', '2026-11-05T09:30:00.000Z');
const KARL = user('u-karl', 'Karl D.');
const pen = (id: string, who: ReturnType<typeof user>, kind: string, amount: string, status: string, reason: string, extra: object = {}) => ({
  id,
  userId: who.id,
  kind,
  amount,
  status,
  reason,
  orderId: null,
  itemId: null,
  issuedById: 'admin',
  paidAt: null,
  paidVia: null,
  waivedAt: null,
  waiveNote: null,
  createdAt: '2026-11-05T03:00:00.000Z',
  user: who,
  ...extra,
});
const OPEN = [
  pen('p-1', ANA, 'WRONG_ITEM_RETURN', '100.00', 'OPEN', 'A different calculator came back, the second time this term'),
  pen('p-2', KARL, 'LOCKER_LEFT_OPEN', '30.00', 'OPEN', 'Locker S-04 was left open after a pickup', { issuedById: null }),
];
const ALL = [
  ...OPEN,
  pen('p-3', ANA, 'WRONG_ITEM_RETURN', '50.00', 'PAID', 'A different jersey came back', { paidAt: '2026-10-21T04:00:00.000Z', paidVia: 'WALLET' }),
  pen('p-4', KARL, 'ADMIN_ISSUED', '20.00', 'WAIVED', 'Late drop-off', { waivedAt: '2026-10-28T06:00:00.000Z', waiveNote: 'First time' }),
];

async function openWith(page: Page, query: string, respond: 'loading' | 'error' | { penalties: object[]; onHold: object[] }, state: string) {
  await page.route((u) => u.pathname === '/api/penalties/admin/all', async (r) => {
    if (respond === 'loading') return;
    if (respond === 'error') return r.fulfill({ status: 500, json: { message: 'Internal server error' } });
    return r.fulfill({ json: { total: respond.penalties.length, ...respond } });
  });
  await loginAs(page, 'admin');
  await page.goto(`/penalties${query}`, { waitUntil: 'load', timeout: 60_000 });
  await page.locator(`[data-penalties="${state}"]`).waitFor({ timeout: 30_000 });
}

for (const [name, query, respond, state] of [
  ['owed', '', { penalties: OPEN, onHold: [ANA] }, 'ready'],
  ['all', '?status=ALL', { penalties: ALL, onHold: [ANA] }, 'ready'],
  ['user', `?status=ALL&userId=${ANA.id}`, { penalties: ALL.filter((p) => p.user.id === ANA.id), onHold: [ANA] }, 'ready'],
  ['empty', '', { penalties: [], onHold: [] }, 'ready'],
  ['loading', '', 'loading', 'loading'],
  ['error', '', 'error', 'failed'],
] as const) {
  test(`penalties: ${name}`, { tag: '@pages/admin-penalties' }, async ({ page }) => {
    await openWith(page, query, respond as never, state);
    await shot(page, `admin-penalties-${name}`);
  });
}

test('penalties: waive dialog', { tag: '@pages/admin-penalties' }, async ({ page }) => {
  await openWith(page, '', { penalties: OPEN, onHold: [ANA] }, 'ready');
  await page.locator('[data-penalty="p-2"] [data-penalty-waive]').click();
  await page.locator('[data-penalty-waive-dialog]').getByRole('button', { name: 'Waive it' }).click();
  await page.locator('[data-penalty-waive-dialog]').getByText('Say why it is waived.').waitFor();
  await shot(page, 'admin-penalties-waive-dialog', { fullPage: false });
});
