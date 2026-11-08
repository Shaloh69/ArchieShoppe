import { db, expect, loginUI, test } from '../_works';

/**
 * pages/shop-messages works check (design/references/pages/shop-messages/NOTES.md), Phase 5E E7.2, against the real local API and
 * DB: signed out shows the log-in block; a new account sees the empty state; "Message seller" on the item page opens (once) the
 * conversation for that listing and lands in it; the seller's nav and row show the unread count from the API, opening the
 * conversation marks it read in the DB and both counts go; on a phone the list and the conversation are one pane at a time
 * with a way back; a conversation that is not yours is refused.
 */

test.describe.configure({ mode: 'serial', timeout: 180_000 });

const ready = (page: any, state = 'ready') => expect(page.locator('[data-messages-ready]')).toHaveAttribute('data-messages-ready', state, { timeout: 30_000 });

test('signed out, then empty for a new account', async ({ page, buyer }) => {
  await page.goto('/messages', { waitUntil: 'load', timeout: 60_000 });
  await ready(page, 'signed-out');
  await expect(page.locator('[data-messages-state="signed-out"]')).toBeVisible();

  await loginUI(page, buyer);
  await page.goto('/messages', { waitUntil: 'load', timeout: 60_000 });
  await ready(page);
  await expect(page.locator('[data-messages-state="empty"]')).toBeVisible();
  // No conversation yet: the nav has no Messages entry (they start from "Message seller").
  await expect(page.locator('[data-nav="messages"]')).toHaveCount(0);
});

test('Message seller opens one conversation; unread counts; reading marks it read', async ({ page, browser, api, buyer, seller, world }) => {
  const item = await world.listItem(seller, { title: 'Works messages backpack' });

  // The buyer, from the item page.
  await loginUI(page, buyer);
  await page.goto(`/item/${item.id}`, { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-item-message]').click();
  await page.waitForURL((u) => u.pathname === '/messages' && !!u.searchParams.get('thread'), { timeout: 30_000 });
  const threadId = new URL(page.url()).searchParams.get('thread')!;
  await expect(page.locator('[data-chat-listing]')).toContainText('Works messages backpack');
  await page.locator('[data-chat-composer="open"] textarea').fill('Hi, does it have a laptop sleeve?');
  await page.locator('[data-chat-send]').click();
  await expect(page.locator('.chat-bubble[data-mine="yes"]')).toHaveCount(1);

  // Pressing it again reuses the same conversation.
  await page.goto(`/item/${item.id}`, { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-item-message]').click();
  await page.waitForURL((u) => u.searchParams.get('thread') === threadId, { timeout: 30_000 });
  expect(await db().chatThread.count({ where: { itemId: item.id, buyerId: buyer.id } })).toBe(1);

  // A second message, then the seller signs in elsewhere.
  await api.post(`/api/chat/threads/${threadId}/messages`, { headers: buyer.headers, data: { body: 'And is the zipper fine?' } });
  const ctx = await browser.newContext();
  const sp = await ctx.newPage();
  await loginUI(sp, seller);
  await sp.goto('/messages', { waitUntil: 'load', timeout: 60_000 });
  await ready(sp);
  await expect(sp.locator('[data-nav="messages"]').first()).toHaveAttribute('data-unread-messages', '2', { timeout: 15_000 });
  const row = sp.locator(`[data-chat-row="${threadId}"]`);
  await expect(row).toHaveAttribute('data-unread', 'yes');
  await expect(row.locator('[data-chat-unread]')).toHaveAttribute('data-chat-unread', '2');
  await expect(row).toContainText('Your listing: Works messages backpack');

  await row.click();
  await expect(sp.locator('[data-messages-thread]')).toHaveAttribute('data-messages-thread', 'ready', { timeout: 30_000 });
  await expect(sp.locator('.chat-bubble[data-mine="no"]')).toHaveCount(2);
  await expect(row).toHaveAttribute('data-unread', 'no');
  await expect(sp.locator('[data-nav="messages"]').first()).toHaveAttribute('data-unread-messages', '0', { timeout: 15_000 });
  const t = await db().chatThread.findUnique({ where: { id: threadId } });
  expect(t.sellerReadAt).not.toBeNull();
  await ctx.close();

  // Not a party: refused, shown as a failed conversation.
  const other = await browser.newContext();
  const op = await other.newPage();
  const stranger = await (await api.post('/api/auth/register', { data: { email: `works-stranger-${Date.now()}@demo.uclm.edu.ph`, password: 'Works1234!', fullName: 'Works Stranger', role: 'BUYER' } })).json();
  try {
    await loginUI(op, { email: stranger.user.email, password: 'Works1234!' });
    await op.goto(`/messages?thread=${threadId}`, { waitUntil: 'load', timeout: 60_000 });
    await expect(op.locator('[data-messages-state="thread-failed"]')).toBeVisible({ timeout: 30_000 });
  } finally {
    await other.close();
    await db().user.delete({ where: { id: stranger.user.id } }).catch(() => {});
  }
});

test('a phone shows one pane at a time, with a way back', async ({ page, api, buyer, seller, world }) => {
  const item = await world.listItem(seller, { title: 'Works messages phone' });
  const threadId = (await (await api.post('/api/chat/threads', { headers: buyer.headers, data: { itemId: item.id } })).json()).thread.id;
  await api.post(`/api/chat/threads/${threadId}/messages`, { headers: buyer.headers, data: { body: 'Phone hello' } });

  await page.setViewportSize({ width: 390, height: 844 });
  await loginUI(page, buyer);
  await page.goto('/messages', { waitUntil: 'load', timeout: 60_000 });
  await ready(page);
  await expect(page.locator('[data-nav="messages"]').first()).toBeVisible();
  await expect(page.locator('.messages-list')).toBeVisible();
  await expect(page.locator('.messages-thread')).toBeHidden();

  await page.locator(`[data-chat-row="${threadId}"]`).click();
  await expect(page.locator('[data-messages-thread]')).toHaveAttribute('data-messages-thread', 'ready', { timeout: 30_000 });
  await expect(page.locator('.messages-list')).toBeHidden();
  const composer = await page.locator('[data-chat-composer]').boundingBox();
  const tabs = await page.locator('[data-site-nav="tabs"]').boundingBox();
  expect(composer!.y + composer!.height).toBeLessThanOrEqual(tabs!.y);

  await page.locator('[data-messages-back]').click();
  await page.waitForURL((u) => u.pathname === '/messages' && !u.searchParams.get('thread'));
  await expect(page.locator('.messages-list')).toBeVisible();
});
