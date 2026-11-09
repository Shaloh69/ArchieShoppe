import type { Page, Route } from '@playwright/test';
import { loginAs } from '../../_visual-helpers';
import { shotTop as shot, test, accountLoaded } from '../_redesign';

/**
 * pages/shop-messages (Phase 5E E7.2, NEW, from the template + components/chat-thread): signed out, loading, failed, empty, the
 * conversations with one open (two panes from 768 px; the conversation alone on a phone), the list alone, a conversation that
 * could not be opened, and a blocked one, at every shop viewport with the reduced-motion twin, on frozen API responses. "Mine" is
 * whoever the bearer token says is signed in, so the fixtures need no real ids. Reference: design/references/pages/shop-messages/
 */

test.describe.configure({ timeout: 90_000 });

const ME = '__me__';
const ivy = { id: 'u-ivy', fullName: 'Ivy Tan', avatarUrl: null };
const ben = { id: 'u-ben', fullName: 'Benedict Uy', avatarUrl: null };
const joy = { id: 'u-joy', fullName: 'Joy Dela Cruz', avatarUrl: null };
const LAMP = { id: 'i-lamp', title: 'Desk Lamp with Clamp', price: '750', imageUrl: null, status: 'ACTIVE', sellerId: ivy.id };
const CALC = { id: 'i-calc', title: 'Casio fx-991ES Plus Scientific Calculator', price: '480', imageUrl: null, status: 'ACTIVE', sellerId: ME };
const BAG = { id: 'i-bag', title: 'Laptop backpack, 15 inch', price: '650', imageUrl: null, status: 'SOLD', sellerId: joy.id };

const msg = (id: string, threadId: string, senderId: string, body: string, at: string) => ({ id, threadId, senderId, body, createdAt: at, reportedAt: null, reportedById: null, hiddenAt: null });
const LAMP_MSGS = [
  msg('a1', 't-lamp', ME, 'Hi! Is the desk lamp still available?', '2026-11-05T09:12:00.000Z'),
  msg('a2', 't-lamp', ME, 'Does the clamp fit a 3 cm desk edge?', '2026-11-05T09:13:00.000Z'),
  msg('a3', 't-lamp', ivy.id, 'Hello! Yes, still available. The clamp opens to about 5 cm, so it fits.', '2026-11-05T10:40:00.000Z'),
  msg('a4', 't-lamp', ivy.id, 'It is in the locker now, you can buy it and pick it up any time.', '2026-11-06T02:05:00.000Z'),
  msg('a5', 't-lamp', ME, 'Great, thank you. Buying it tonight.', '2026-11-06T03:20:00.000Z'),
];
const thread = (id: string, item: object, other: object, role: string, last: object | null, unread: number, extra: object = {}) => ({
  id,
  itemId: (item as { id: string }).id,
  buyerId: role === 'BUYER' ? ME : (other as { id: string }).id,
  sellerId: role === 'BUYER' ? (other as { id: string }).id : ME,
  lastMessageAt: last ? (last as { createdAt: string }).createdAt : null,
  createdAt: '2026-11-04T01:00:00.000Z',
  item,
  other,
  role,
  lastMessage: last,
  unread,
  blockedByMe: false,
  blockedMe: false,
  ...extra,
});
const THREADS = [
  thread('t-calc', CALC, ben, 'SELLER', msg('b1', 't-calc', ben.id, 'Is the solar panel still working? I need it for an exam on Monday.', '2026-11-06T03:50:00.000Z'), 2),
  thread('t-lamp', LAMP, ivy, 'BUYER', LAMP_MSGS[4], 0),
  thread('t-bag', BAG, joy, 'BUYER', msg('c1', 't-bag', joy.id, 'Thanks for buying! Enjoy the bag.', '2026-11-02T08:00:00.000Z'), 0),
];

/** The signed-in user's id, from the access token the page sends. */
const meOf = (route: Route) => {
  const token = (route.request().headers()['authorization'] ?? '').replace(/^Bearer /, '');
  try {
    return JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString()).userId as string;
  } catch {
    return ME;
  }
};
const own = (route: Route, body: unknown) => JSON.parse(JSON.stringify(body).replaceAll(ME, meOf(route)));

type Respond = 'loading' | 'error' | object[];
async function serve(page: Page, threads: Respond, conversation: 'ok' | 'forbidden' | 'blocked' = 'ok') {
  await page.route((u) => u.pathname === '/api/auth/me', async (route) => {
    const res = await route.fetch();
    const body = await res.json();
    body.user.walletBalance = '1000.00';
    await route.fulfill({ response: res, json: body });
  });
  await page.route((u) => u.pathname === '/api/chat/unread', (r) => r.fulfill({ json: { unread: 2, threads: 3 } }));
  await page.route((u) => u.pathname === '/api/chat/threads', async (r) => {
    if (threads === 'loading') return;
    if (threads === 'error') return r.fulfill({ status: 500, json: { message: 'Internal server error' } });
    return r.fulfill({ json: own(r, { threads }) });
  });
  await page.route((u) => /^\/api\/chat\/threads\/[^/]+\/messages$/.test(u.pathname), async (r) => {
    if (conversation === 'forbidden') return r.fulfill({ status: 403, json: { message: 'Access denied' } });
    const t = THREADS[1];
    return r.fulfill({ json: own(r, { thread: t, messages: LAMP_MSGS, blockedByMe: conversation === 'blocked', blockedMe: false }) });
  });
}

async function open(page: Page, query: string, state: string) {
  await page.goto(`/messages${query}`, { waitUntil: 'load', timeout: 60_000 });
  await accountLoaded(page); // the marker reads "loading" before sign-in too (_redesign.ts)
  await page.locator(`[data-messages-ready="${state}"]`).waitFor({ timeout: 30_000 });
  if (query.includes('thread=')) await page.locator('[data-messages-thread]:not([data-messages-thread="loading"])').waitFor({ timeout: 30_000 });
}

test('messages signed out', { tag: '@pages/shop-messages' }, async ({ page }) => {
  await open(page, '', 'signed-out');
  await shot(page, 'shop-messages-signed-out');
});

for (const [name, threads, query, state, conversation] of [
  ['open', THREADS, '?thread=t-lamp', 'ready', 'ok'],
  ['list', THREADS, '', 'ready', 'ok'],
  ['blocked', THREADS, '?thread=t-lamp', 'ready', 'blocked'],
  ['refused', THREADS, '?thread=t-other', 'ready', 'forbidden'],
  ['empty', [], '', 'ready', 'ok'],
  ['loading', 'loading', '', 'loading', 'ok'],
  ['error', 'error', '', 'failed', 'ok'],
] as const) {
  test(`messages ${name}`, { tag: '@pages/shop-messages' }, async ({ page }) => {
    await loginAs(page, 'buyer');
    await serve(page, threads as never, conversation);
    await open(page, query, state);
    await shot(page, `shop-messages-${name}`);
  });
}
