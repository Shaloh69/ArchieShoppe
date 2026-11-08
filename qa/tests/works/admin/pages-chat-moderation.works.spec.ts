import { db, expect, loginUI, test } from '../_works';

/**
 * pages/admin-chat-moderation works check (design/references/pages/admin-chat-moderation/NOTES.md), Phase 5E E7.3, against the
 * real local API and DB: a real reported message is listed with its reason and the conversation around it; "Remove message"
 * hides it (hiddenAt in the DB, the buyer's next read has no body) and it moves to Done; another report is dismissed; the sender
 * is muted for a day (chatMutedUntil about 24 h ahead, the API then refuses their message) and unmuted; non-admins never reach it.
 */

test.describe.configure({ mode: 'serial', timeout: 180_000 });

const ADMIN = { email: process.env.ADMIN_EMAIL ?? 'admin@unithrift.edu.ph', password: process.env.ADMIN_PASSWORD ?? 'AdminPassword123!' };

test('remove, dismiss, mute and unmute a real report', async ({ page, api, buyer, seller, world }) => {
  const item = await world.listItem(seller, { title: 'Works moderation lamp' });
  const thread = (await (await api.post('/api/chat/threads', { headers: buyer.headers, data: { itemId: item.id } })).json()).thread;
  const say = async (body: string) =>
    (await (await api.post(`/api/chat/threads/${thread.id}/messages`, { headers: seller.headers, data: { body } })).json()).message;
  await api.post(`/api/chat/threads/${thread.id}/messages`, { headers: buyer.headers, data: { body: 'Is it available?' } });
  const rude = await say('Pay me outside the app instead.');
  const fine = await say('It is in the locker now.');
  for (const [m, reason] of [[rude, 'Asking to pay outside the app'], [fine, 'Spam, works spec']] as const) {
    expect((await api.post(`/api/chat/messages/${m.id}/report`, { headers: buyer.headers, data: { reason } })).status()).toBe(200);
  }

  await loginUI(page, ADMIN);
  await page.goto('/chat-moderation', { waitUntil: 'load', timeout: 60_000 });
  await expect(page.locator('[data-chatmod="ready"]')).toBeVisible({ timeout: 30_000 });
  const row = page.locator(`[data-report="${rude.id}"]`);
  await expect(row.locator('[data-chatmod-body]')).toHaveText('Pay me outside the app instead.');
  await expect(row.locator('[data-chatmod-reason]')).toContainText('Asking to pay outside the app');

  // The conversation around it, the reported one marked.
  await row.locator('[data-chatmod-show]').click();
  await expect(row.locator('[data-chatmod-thread] li')).toHaveCount(3);
  await expect(row.locator('[data-chatmod-thread] li[data-focus="yes"]')).toContainText('Pay me outside the app instead.');

  // Remove: hidden in the DB, gone for the buyer, listed under Done.
  await row.locator('[data-chatmod-hide]').click();
  await page.locator('[data-chatmod-hide-dialog]').getByRole('button', { name: 'Remove' }).click();
  await expect(row).toHaveCount(0);
  expect((await db().chatMessage.findUnique({ where: { id: rude.id } })).hiddenAt).not.toBeNull();
  const seen = await (await api.get(`/api/chat/threads/${thread.id}/messages`, { headers: buyer.headers })).json();
  expect(seen.messages.find((m: any) => m.id === rude.id).body).toBe('');

  // Dismiss the other: the message stays.
  await page.locator(`[data-report="${fine.id}"] [data-chatmod-dismiss]`).click();
  await page.locator('[data-chatmod-dismiss-dialog]').getByRole('button', { name: 'Dismiss' }).click();
  await expect(page.locator(`[data-report="${fine.id}"]`)).toHaveCount(0);
  const kept = await db().chatMessage.findUnique({ where: { id: fine.id } });
  expect(kept.reportDismissedAt).not.toBeNull();
  expect(kept.hiddenAt).toBeNull();

  await page.goto('/chat-moderation?status=done', { waitUntil: 'load', timeout: 60_000 });
  await expect(page.locator(`[data-report="${rude.id}"] [data-chatmod-state]`)).toHaveText('Removed');
  await expect(page.locator(`[data-report="${fine.id}"] [data-chatmod-state]`)).toHaveText('Dismissed');

  // Mute the sender for a day: the API refuses them; then unmute.
  await page.locator(`[data-report="${rude.id}"] [data-chatmod-mute]`).click();
  await page.locator('[data-chatmod-mute-dialog]').getByRole('button', { name: 'Mute' }).click();
  await expect(page.locator(`[data-report="${rude.id}"] [data-chatmod-muted]`)).toBeVisible();
  const until = (await db().user.findUnique({ where: { id: seller.id } })).chatMutedUntil as Date;
  expect(Math.abs(until.getTime() - Date.now() - 24 * 3_600_000)).toBeLessThan(5 * 60_000);
  expect((await api.post(`/api/chat/threads/${thread.id}/messages`, { headers: seller.headers, data: { body: 'Hello?' } })).status()).toBe(403);

  await page.locator(`[data-report="${rude.id}"] [data-chatmod-unmute]`).click();
  await page.locator('[data-chatmod-unmute-dialog]').getByRole('button', { name: 'Unmute' }).click();
  await expect(page.locator(`[data-report="${rude.id}"] [data-chatmod-mute]`)).toBeVisible();
  expect((await db().user.findUnique({ where: { id: seller.id } })).chatMutedUntil).toBeNull();
});

test('without an admin session the page is not reachable', async ({ page }) => {
  await page.goto('/chat-moderation', { waitUntil: 'load', timeout: 60_000 });
  await page.waitForURL((u) => u.pathname.startsWith('/auth/login'), { timeout: 30_000 });
});
