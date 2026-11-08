import type { Page } from '@playwright/test';
import { db, expect, loginUI, test, type Account } from '../_works';

/**
 * components/chat-thread works check (design/references/components/chat-thread/NOTES.md), Phase 5E E7.2, on the real /messages
 * page against the real local API, DB and /ws/chat: a buyer sends (a DB row, shown as mine); an empty message cannot be sent; a
 * code-shaped word opens the warning, "Don't send" stores nothing, "Send anyway" stores it; the seller, with the page open, sees
 * a buyer's message arrive live without reloading; the recipient reports a message (reportedAt set); a block closes the
 * composer and the API then refuses the buyer (403).
 */

test.describe.configure({ mode: 'serial', timeout: 180_000 });

const rows = (threadId: string) => db().chatMessage.findMany({ where: { threadId }, orderBy: { createdAt: 'asc' } });

async function openThread(api: any, buyer: Account, itemId: string): Promise<string> {
  const res = await api.post('/api/chat/threads', { headers: buyer.headers, data: { itemId } });
  expect([200, 201]).toContain(res.status());
  return (await res.json()).thread.id;
}

async function openPage(page: Page, threadId: string) {
  await page.goto(`/messages?thread=${threadId}`, { waitUntil: 'load', timeout: 60_000 });
  await expect(page.locator('[data-messages-thread]')).toHaveAttribute('data-messages-thread', 'ready', { timeout: 30_000 });
}

test('send, the empty guard and the code warning', async ({ page, api, buyer, seller, world }) => {
  const item = await world.listItem(seller, { title: 'Works chat lamp' });
  const threadId = await openThread(api, buyer, item.id);
  await loginUI(page, buyer);
  await openPage(page, threadId);

  const input = page.locator('[data-chat-composer="open"] textarea');
  const send = page.locator('[data-chat-send]');
  await expect(send).toBeDisabled();
  await input.fill('   ');
  await expect(send).toBeDisabled();

  await input.fill('Is the lamp still available?');
  await send.click();
  await expect(page.locator('.chat-bubble[data-mine="yes"]:not([data-sending])', { hasText: 'Is the lamp still available?' })).toBeVisible();
  await expect(input).toHaveValue('');
  const stored = await rows(threadId);
  expect(stored.map((m: any) => [m.senderId, m.body])).toEqual([[buyer.id, 'Is the lamp still available?']]);

  // Enter sends too; a code-shaped word is held for a warning.
  await input.fill('My code is K7Q4MX');
  await input.press('Enter');
  const warning = page.locator('[data-chat-code-warning]');
  await expect(warning).toBeVisible();
  await expect(warning).toContainText('Anyone with the code can open the locker');
  await warning.getByRole('button', { name: "Don't send" }).click();
  await expect(warning).toBeHidden();
  expect((await rows(threadId)).length).toBe(1);
  await expect(input).toHaveValue('My code is K7Q4MX');

  await send.click();
  await page.locator('[data-chat-code-warning]').getByRole('button', { name: 'Send anyway' }).click();
  // Stored, then shown as sent (not the faded "sending" bubble).
  await expect.poll(async () => (await rows(threadId)).map((m: any) => m.body)).toEqual(['Is the lamp still available?', 'My code is K7Q4MX']);
  await expect(page.locator('.chat-bubble[data-mine="yes"]:not([data-sending])', { hasText: 'My code is K7Q4MX' })).toBeVisible();
});

test('live delivery, report and block', async ({ page, api, buyer, seller, world }) => {
  const item = await world.listItem(seller, { title: 'Works chat calculator' });
  const threadId = await openThread(api, buyer, item.id);
  await api.post(`/api/chat/threads/${threadId}/messages`, { headers: buyer.headers, data: { body: 'Hello, first question.' } });

  await loginUI(page, seller);
  await openPage(page, threadId);
  await expect(page.locator('.messages')).toHaveAttribute('data-chat-live', 'yes', { timeout: 15_000 });
  await expect(page.locator('.chat-bubble[data-mine="no"]')).toHaveCount(1);

  // The buyer sends while the seller looks: it arrives over /ws/chat, no reload.
  const res = await api.post(`/api/chat/threads/${threadId}/messages`, { headers: buyer.headers, data: { body: 'Buy it from me outside the app?' } });
  expect(res.status()).toBe(201);
  const arrived = page.locator('.chat-bubble[data-mine="no"]', { hasText: 'Buy it from me outside the app?' });
  await expect(arrived).toBeVisible({ timeout: 10_000 });

  // Report it: a reason is required, then the DB marks it and the row says Reported.
  const messageId = (await res.json()).message.id;
  await page.locator(`[data-chat-report="${messageId}"]`).click();
  const dialog = page.locator('[data-chat-report-dialog]');
  await dialog.getByRole('button', { name: 'Report' }).click();
  await expect(dialog).toContainText('Say what is wrong');
  await dialog.getByLabel('What is wrong?').fill('Asking to trade outside the app');
  await dialog.getByRole('button', { name: 'Report' }).click();
  await expect(page.locator(`[data-chat-message="${messageId}"] [data-chat-reported]`)).toBeVisible();
  const reported = await db().chatMessage.findUnique({ where: { id: messageId } });
  expect(reported.reportedById).toBe(seller.id);
  expect(reported.reportReason).toBe('Asking to trade outside the app');

  // Block: the composer closes and the API refuses the buyer.
  await page.locator('[data-chat-block]').click();
  await page.locator('[data-chat-block-dialog]').getByRole('button', { name: 'Block' }).click();
  await expect(page.locator('[data-chat-blocked="me"]')).toBeVisible();
  expect(await db().chatBlock.count({ where: { blockerId: seller.id, blockedId: buyer.id } })).toBe(1);
  const refused = await api.post(`/api/chat/threads/${threadId}/messages`, { headers: buyer.headers, data: { body: 'Hello?' } });
  expect(refused.status()).toBe(403);

  // Unblock restores it.
  await page.locator('[data-chat-unblock]').click();
  await expect(page.locator('[data-chat-composer="open"]')).toBeVisible();
  expect(await db().chatBlock.count({ where: { blockerId: seller.id } })).toBe(0);
});
