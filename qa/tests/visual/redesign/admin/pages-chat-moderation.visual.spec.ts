import type { Page } from '@playwright/test';
import { loginAs } from '../../_visual-helpers';
import { shot, test } from '../_redesign';

/**
 * pages/admin-chat-moderation (Phase 5E E7.3, NEW admin page from the template): reports to review (one sender muted), the
 * conversation around a report, done (removed and dismissed), empty, loading, failed, and the mute dialog, at 390/768/1440 with
 * the reduced-motion twin, on frozen API responses. Reference: design/references/pages/admin-chat-moderation/
 */

test.describe.configure({ timeout: 90_000 });

type Sender = { id: string; fullName: string; email: string; chatMutedUntil: string | null };
const ivy: Sender = { id: 'u-ivy', fullName: 'Ivy Tan', email: 'ivyt@demo.uclm.edu.ph', chatMutedUntil: null };
const ben: Sender = { id: 'u-ben', fullName: 'Benedict Uy', email: 'benu@demo.uclm.edu.ph', chatMutedUntil: '2026-11-09T04:00:00.000Z' };
const mika = { id: 'u-mika', fullName: 'Mika Reyes', email: 'mikar@demo.uclm.edu.ph' };
const report = (id: string, sender: Sender, body: string, extra: object = {}) => ({
  id,
  threadId: 't-1',
  senderId: sender.id,
  body,
  createdAt: '2026-11-06T02:06:00.000Z',
  reportedAt: '2026-11-06T02:30:00.000Z',
  reportReason: 'Asking to pay outside the app',
  reportDismissedAt: null,
  hiddenAt: null,
  sender,
  reportedBy: mika,
  thread: { id: 't-1', buyerId: mika.id, sellerId: sender.id, item: { id: 'i-1', title: 'Desk Lamp with Clamp' } },
  ...extra,
});
const OPEN = [
  report('m-1', ivy, 'Message me on another app, it is cheaper there.'),
  report('m-2', ben, 'Send me your pickup code and I will get it for you.', { reportReason: 'Wants my code', createdAt: '2026-11-05T09:00:00.000Z', reportedAt: '2026-11-05T09:10:00.000Z' }),
];
const DONE = [
  report('m-3', ivy, 'You are wasting my time.', { hiddenAt: '2026-11-05T12:00:00.000Z', reportReason: 'Rude' }),
  report('m-4', ben, 'Is it still available?', { reportDismissedAt: '2026-11-05T12:05:00.000Z', reportReason: 'Spam' }),
];
const THREAD = {
  id: 't-1',
  buyerId: mika.id,
  sellerId: ivy.id,
  item: { id: 'i-1', title: 'Desk Lamp with Clamp', price: '750', status: 'ACTIVE' },
  buyer: mika,
  seller: ivy,
  messages: [
    { id: 'x-1', senderId: mika.id, body: 'Hi! Is the desk lamp still available?', createdAt: '2026-11-06T01:12:00.000Z', hiddenAt: null, reportedAt: null },
    { id: 'x-2', senderId: ivy.id, body: 'Yes it is.', createdAt: '2026-11-06T02:05:00.000Z', hiddenAt: null, reportedAt: null },
    { id: 'm-1', senderId: ivy.id, body: 'Message me on another app, it is cheaper there.', createdAt: '2026-11-06T02:06:00.000Z', hiddenAt: null, reportedAt: '2026-11-06T02:30:00.000Z' },
  ],
};

async function openWith(page: Page, query: string, respond: 'loading' | 'error' | object[], state: string) {
  await page.route((u) => u.pathname === '/api/chat/admin/reports', async (r) => {
    if (respond === 'loading') return;
    if (respond === 'error') return r.fulfill({ status: 500, json: { message: 'Internal server error' } });
    return r.fulfill({ json: { reports: respond } });
  });
  await page.route((u) => u.pathname.startsWith('/api/chat/admin/threads/'), (r) => r.fulfill({ json: { thread: THREAD } }));
  await loginAs(page, 'admin');
  await page.goto(`/chat-moderation${query}`, { waitUntil: 'load', timeout: 60_000 });
  await page.locator(`[data-chatmod="${state}"]`).waitFor({ timeout: 30_000 });
}

for (const [name, query, respond, state] of [
  ['open', '', OPEN, 'ready'],
  ['done', '?status=done', DONE, 'ready'],
  ['empty', '', [], 'ready'],
  ['loading', '', 'loading', 'loading'],
  ['error', '', 'error', 'failed'],
] as const) {
  test(`chat moderation: ${name}`, { tag: '@pages/admin-chat-moderation' }, async ({ page }) => {
    await openWith(page, query, respond as never, state);
    await shot(page, `admin-chat-moderation-${name}`);
  });
}

test('chat moderation: the conversation', { tag: '@pages/admin-chat-moderation' }, async ({ page }) => {
  await openWith(page, '', OPEN, 'ready');
  await page.locator('[data-report="m-1"] [data-chatmod-show]').click();
  await page.locator('[data-chatmod-thread]').waitFor();
  await shot(page, 'admin-chat-moderation-thread');
});

test('chat moderation: mute dialog', { tag: '@pages/admin-chat-moderation' }, async ({ page }) => {
  await openWith(page, '', OPEN, 'ready');
  await page.locator('[data-report="m-1"] [data-chatmod-mute]').click();
  await page.locator('[data-chatmod-mute-dialog]').getByText('For how long?').waitFor();
  await shot(page, 'admin-chat-moderation-mute-dialog', { fullPage: false });
});
