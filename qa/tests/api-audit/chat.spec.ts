import WebSocket from 'ws';
import { db, expect, register, test } from '../works/_works';

/**
 * Phase 5E E7.1 live chat on listings (docs/decisions/listing-chat.md), against the real API, DB and /ws/chat.
 *
 * Invariants: only the two parties read a thread (a third user and an admin get 403 on the party endpoints); one thread per
 * (listing, buyer) even under a double tap; a blocked pair cannot send (either direction) until unblocked; a muted user cannot
 * send; code-shaped words need confirmCode; 20 messages a minute; a sent message reaches the other party's socket live; unread
 * counts and reading; reports go to the admin queue, hide removes the body for everyone.
 */

test.describe.configure({ mode: 'serial', timeout: 120_000 });

const WS_URL = (process.env.API_URL ?? 'http://localhost:3001').replace(/^http/, 'ws');
const token = (h: Record<string, string>) => h.Authorization.replace('Bearer ', '');

/** A /ws/chat socket that collects what it receives. */
function socket(headers: Record<string, string>) {
  const ws = new WebSocket(`${WS_URL}/ws/chat?token=${encodeURIComponent(token(headers))}`);
  const got: any[] = [];
  ws.on('message', (raw) => got.push(JSON.parse(raw.toString())));
  const ready = new Promise<void>((resolve, reject) => {
    ws.on('error', reject);
    ws.on('close', (code) => reject(new Error(`closed ${code}`)));
    const t = setInterval(() => {
      if (got.some((m) => m.type === 'CHAT_READY')) {
        clearInterval(t);
        resolve();
      }
    }, 20);
  });
  return { ws, got, ready };
}

async function setup(api: any, world: any, buyer: any, seller: any) {
  const item = await world.listItem(seller, { title: 'Chat fixture lamp' });
  const res = await api.post('/api/chat/threads', { headers: buyer.headers, data: { itemId: item.id } });
  expect(res.status(), await res.text()).toBe(201);
  return { item, thread: (await res.json()).thread };
}

test('auth, validation, who may open a thread', async ({ api, buyer, seller, world }) => {
  expect((await api.get('/api/chat/threads')).status()).toBe(401);
  expect((await api.post('/api/chat/threads', { headers: buyer.headers, data: {} })).status()).toBe(400);
  expect((await api.post('/api/chat/threads', { headers: buyer.headers, data: { itemId: 'nope' } })).status()).toBe(404);
  const { item, thread } = await setup(api, world, buyer, seller);
  expect(thread).toMatchObject({ itemId: item.id, buyerId: buyer.id, sellerId: seller.id });
  // The seller does not message their own listing; a second open returns the same thread (200), even twice at once.
  expect((await api.post('/api/chat/threads', { headers: seller.headers, data: { itemId: item.id } })).status()).toBe(400);
  const [a, b] = await Promise.all([
    api.post('/api/chat/threads', { headers: buyer.headers, data: { itemId: item.id } }),
    api.post('/api/chat/threads', { headers: buyer.headers, data: { itemId: item.id } }),
  ]);
  expect([a.status(), b.status()]).toEqual([200, 200]);
  expect(await db().chatThread.count({ where: { itemId: item.id, buyerId: buyer.id } })).toBe(1);
  expect((await api.get('/api/chat/admin/reports', { headers: buyer.headers })).status()).toBe(403);
});

test('only the two parties read or write; empty and long messages are refused', async ({ api, buyer, seller, world, created }) => {
  const { thread } = await setup(api, world, buyer, seller);
  const stranger = await register(api, 'BUYER', created);
  const admin = await world.asAdmin();
  for (const h of [stranger.headers, admin]) {
    expect((await api.get(`/api/chat/threads/${thread.id}/messages`, { headers: h })).status()).toBe(403);
    expect((await api.post(`/api/chat/threads/${thread.id}/messages`, { headers: h, data: { body: 'hi' } })).status()).toBe(403);
  }
  expect((await api.get('/api/chat/threads/nope/messages', { headers: buyer.headers })).status()).toBe(404);
  expect((await api.post(`/api/chat/threads/${thread.id}/messages`, { headers: buyer.headers, data: { body: '   ' } })).status()).toBe(400);
  expect((await api.post(`/api/chat/threads/${thread.id}/messages`, { headers: buyer.headers, data: { body: 'x'.repeat(1001) } })).status()).toBe(400);
  expect(await db().chatMessage.count({ where: { threadId: thread.id } })).toBe(0);
});

test('live delivery, unread counts, reading clears them, one notification per burst', async ({ api, buyer, seller, world }) => {
  const { thread } = await setup(api, world, buyer, seller);
  const live = socket(seller.headers);
  await live.ready;
  const sent = await api.post(`/api/chat/threads/${thread.id}/messages`, { headers: buyer.headers, data: { body: 'Is the lamp still working?' } });
  expect(sent.status(), await sent.text()).toBe(201);
  const message = (await sent.json()).message;
  await expect.poll(() => live.got.find((m) => m.type === 'CHAT_MESSAGE')?.message?.id, { timeout: 5_000 }).toBe(message.id);
  await api.post(`/api/chat/threads/${thread.id}/messages`, { headers: buyer.headers, data: { body: 'And the clamp?' } });
  live.ws.close();

  // `threads` (additive, E7.2): how many conversations the account is in (the shop's Messages entry shows from one).
  expect(await (await api.get('/api/chat/unread', { headers: seller.headers })).json()).toEqual({ unread: 2, threads: 1 });
  const list = (await (await api.get('/api/chat/threads', { headers: seller.headers })).json()).threads;
  expect(list.find((t: any) => t.id === thread.id)).toMatchObject({ unread: 2, role: 'SELLER', lastMessage: { body: 'And the clamp?' } });
  expect(await db().notification.count({ where: { userId: seller.id, kind: 'CHAT_MESSAGE' } })).toBe(1);

  const read = await (await api.get(`/api/chat/threads/${thread.id}/messages`, { headers: seller.headers })).json();
  expect(read.messages.map((m: any) => m.body)).toEqual(['Is the lamp still working?', 'And the clamp?']);
  expect(read.thread.other.id).toBe(buyer.id);
  expect((await (await api.get('/api/chat/unread', { headers: seller.headers })).json()).unread).toBe(0);
  // The seller replies; the buyer is notified (they were caught up).
  await api.post(`/api/chat/threads/${thread.id}/messages`, { headers: seller.headers, data: { body: 'Yes, both work.' } });
  expect((await (await api.get('/api/chat/unread', { headers: buyer.headers })).json()).unread).toBe(1);
  expect(await db().notification.count({ where: { userId: buyer.id, kind: 'CHAT_MESSAGE' } })).toBe(1);
});

test('a code-shaped word needs confirmCode; the rate limit holds', async ({ api, buyer, seller, world }) => {
  const { thread } = await setup(api, world, buyer, seller);
  const url = `/api/chat/threads/${thread.id}/messages`;
  const warned = await api.post(url, { headers: seller.headers, data: { body: 'your code is k7q4mx' } });
  expect(warned.status()).toBe(409);
  expect(await warned.json()).toMatchObject({ code: 'LOOKS_LIKE_CODE' });
  expect(await db().chatMessage.count({ where: { threadId: thread.id } })).toBe(0);
  expect((await api.post(url, { headers: seller.headers, data: { body: 'your code is k7q4mx', confirmCode: true } })).status()).toBe(201);
  // Ordinary words of six letters, or six digits, are not codes.
  expect((await api.post(url, { headers: seller.headers, data: { body: 'Thanks, pickup 123456 tomorrow please' } })).status()).toBe(201);

  for (let i = 0; i < 18; i++) await api.post(url, { headers: seller.headers, data: { body: `msg ${i}` } });
  expect((await api.post(url, { headers: seller.headers, data: { body: 'one too many' } })).status()).toBe(429);
  expect(await db().chatMessage.count({ where: { threadId: thread.id } })).toBe(20);
});

test('blocks stop both sides until unblocked; an admin mute stops the sender', async ({ api, buyer, seller, world }) => {
  const { item, thread } = await setup(api, world, buyer, seller);
  const url = `/api/chat/threads/${thread.id}/messages`;
  expect((await api.post('/api/chat/blocks', { headers: seller.headers, data: { userId: seller.id } })).status()).toBe(400);
  expect((await api.post('/api/chat/blocks', { headers: seller.headers, data: { userId: buyer.id } })).status()).toBe(200);
  expect((await api.post(url, { headers: buyer.headers, data: { body: 'hello?' } })).status()).toBe(403);
  expect((await api.post(url, { headers: seller.headers, data: { body: 'hello' } })).status()).toBe(403);
  const blocks = (await (await api.get('/api/chat/blocks', { headers: seller.headers })).json()).blocks;
  expect(blocks.map((b: any) => b.blockedId)).toEqual([buyer.id]);
  expect((await api.delete(`/api/chat/blocks/${buyer.id}`, { headers: seller.headers })).status()).toBe(200);
  expect((await api.post(url, { headers: buyer.headers, data: { body: 'hello again' } })).status()).toBe(201);

  const admin = await world.asAdmin();
  expect((await api.post(`/api/chat/admin/users/${buyer.id}/mute`, { headers: admin, data: { hours: 0 } })).status()).toBe(400);
  expect((await api.post(`/api/chat/admin/users/${buyer.id}/mute`, { headers: admin, data: { hours: 2 } })).status()).toBe(200);
  const muted = await api.post(url, { headers: buyer.headers, data: { body: 'still here' } });
  expect(muted.status()).toBe(403);
  expect((await muted.json()).message).toContain('muted');
  expect((await api.post(`/api/chat/admin/users/${buyer.id}/unmute`, { headers: admin })).status()).toBe(200);
  expect((await api.post(url, { headers: buyer.headers, data: { body: 'back' } })).status()).toBe(201);
  expect(item.id).toBeTruthy();
});

test('report: the recipient once; the admin queue; hide removes the body for everyone, live; dismiss', async ({ api, buyer, seller, world }) => {
  const { thread } = await setup(api, world, buyer, seller);
  const admin = await world.asAdmin();
  const m = (await (await api.post(`/api/chat/threads/${thread.id}/messages`, { headers: seller.headers, data: { body: 'Meet me off campus, pay cash' } })).json()).message;
  expect((await api.post(`/api/chat/messages/${m.id}/report`, { headers: seller.headers, data: { reason: 'my own' } })).status()).toBe(400);
  expect((await api.post(`/api/chat/messages/${m.id}/report`, { headers: buyer.headers, data: { reason: '' } })).status()).toBe(400);
  expect((await api.post(`/api/chat/messages/${m.id}/report`, { headers: buyer.headers, data: { reason: 'Asks to pay outside the shop' } })).status()).toBe(200);
  expect((await api.post(`/api/chat/messages/${m.id}/report`, { headers: buyer.headers, data: { reason: 'again' } })).status()).toBe(409);

  const open = (await (await api.get('/api/chat/admin/reports', { headers: admin })).json()).reports;
  const r = open.find((x: any) => x.id === m.id);
  expect(r).toMatchObject({ reportReason: 'Asks to pay outside the shop', sender: { id: seller.id }, reportedBy: { id: buyer.id } });
  expect((await (await api.get(`/api/chat/admin/threads/${thread.id}`, { headers: admin })).json()).thread.messages.length).toBe(1);

  const live = socket(buyer.headers);
  await live.ready;
  expect((await api.post(`/api/chat/admin/messages/${m.id}/hide`, { headers: admin })).status()).toBe(200);
  await expect.poll(() => live.got.some((e) => e.type === 'CHAT_HIDDEN' && e.messageId === m.id), { timeout: 5_000 }).toBe(true);
  live.ws.close();
  expect((await api.post(`/api/chat/admin/messages/${m.id}/hide`, { headers: admin })).status()).toBe(409);
  const seen = (await (await api.get(`/api/chat/threads/${thread.id}/messages`, { headers: buyer.headers })).json()).messages;
  expect(seen[0]).toMatchObject({ id: m.id, body: '' });
  expect(seen[0].hiddenAt).toBeTruthy();

  const m2 = (await (await api.post(`/api/chat/threads/${thread.id}/messages`, { headers: seller.headers, data: { body: 'Sorry, ignore that' } })).json()).message;
  await api.post(`/api/chat/messages/${m2.id}/report`, { headers: buyer.headers, data: { reason: 'Not sure about this one' } });
  expect((await api.post(`/api/chat/admin/messages/${m2.id}/dismiss`, { headers: admin })).status()).toBe(200);
  const done = (await (await api.get('/api/chat/admin/reports?status=done', { headers: admin })).json()).reports.map((x: any) => x.id);
  expect(done).toEqual(expect.arrayContaining([m.id, m2.id]));
});

test('/ws/chat refuses a missing or bad token', async () => {
  for (const url of [`${WS_URL}/ws/chat`, `${WS_URL}/ws/chat?token=nonsense`]) {
    const code = await new Promise<number>((resolve) => {
      const ws = new WebSocket(url);
      ws.on('close', (c) => resolve(c));
      ws.on('error', () => resolve(-1));
    });
    expect(code).toBe(4001);
  }
});
