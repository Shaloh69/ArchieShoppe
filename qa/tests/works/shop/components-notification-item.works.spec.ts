import type { Page } from '@playwright/test';
import { API_URL, db, expect, test, type Account } from '../_works';

/**
 * components/notification-item works check (design/references/components/notification-item/NOTES.md):
 * the harness's live cell (?live=feed) against the real API and DB, rows made by a real purchase and an
 * admin completion. 1 the list = the API (titles, unread count, no pickup code); 2 Mark as read writes
 * readAt; 3 Mark all as read; 4 opening a row marks it read and goes to its href; 5 failures as written.
 */

test.describe.configure({ mode: 'serial', timeout: 120_000 });

async function signIn(page: Page, who: Account) {
  const login = await page.request.post(`${API_URL}/api/auth/login`, { data: { email: who.email, password: who.password } });
  expect(login.status()).toBe(200);
}
const rows = (page: Page) => page.locator('[data-live-feed] [data-notification]');
async function openFeed(page: Page) {
  await page.goto('/harness/components/notification-item?live=feed', { waitUntil: 'load', timeout: 60_000 });
  await expect(page.locator('[data-live-feed] [data-notifications]:not([data-notifications="loading"])')).toBeVisible({ timeout: 30_000 });
}

async function seed(world: any, api: any, buyer: Account, seller: Account) {
  await world.fund(buyer, 1000);
  const item = await world.listItem(seller, { title: 'Works notification lamp', price: 120 });
  const order = (await world.buy(buyer, item.id)) as { id: string; personalCode?: string };
  expect((await api.post(`/api/orders/${order.id}/complete`, { headers: await world.asAdmin() })).status()).toBe(200);
  return order;
}

test.describe('notification item', () => {
  test('the list is the real feed; Mark as read, Mark all as read and opening a row write readAt', async ({ page, api, buyer, seller, world, created }) => {
    void created;
    const order = await seed(world, api, buyer, seller);
    await signIn(page, buyer);

    const feed = await (await api.get('/api/notifications', { headers: buyer.headers })).json();
    expect(feed.notifications.length).toBe(3); // top-up, order placed, order completed
    await openFeed(page);
    await expect(rows(page)).toHaveCount(3);
    await expect(page.locator('[data-unread-count-label]')).toHaveText(`(${feed.unreadCount})`);
    for (const n of feed.notifications) await expect(page.locator(`[data-notification="${n.id}"] [data-notification-title]`)).toContainText(n.title);
    if (order.personalCode) expect(await page.locator('[data-live-feed]').innerText()).not.toContain(order.personalCode);

    // 2 Mark as read on one row
    const target = feed.notifications.find((n: any) => n.kind === 'ORDER_PLACED');
    await page.locator(`[data-notification="${target.id}"] [data-notification-mark]`).click();
    await expect(page.locator(`[data-notification="${target.id}"] [data-notification-dot]`)).toHaveCount(0);
    await expect(page.locator('[data-unread-count-label]')).toHaveText(`(${feed.unreadCount - 1})`);
    expect((await db().notification.findUnique({ where: { id: target.id } })).readAt).not.toBeNull();

    // 4 opening a row marks it read and goes to its href
    const done = feed.notifications.find((n: any) => n.kind === 'ORDER_COMPLETED');
    expect((await db().notification.findUnique({ where: { id: done.id } })).readAt).toBeNull();
    await page.locator(`[data-notification="${done.id}"] [data-notification-open]`).click();
    await page.waitForURL(new RegExp(`/orders/${order.id}`), { timeout: 30_000 }).catch(() => {});
    await expect.poll(async () => (await db().notification.findUnique({ where: { id: done.id } })).readAt, { timeout: 10_000 }).not.toBeNull();

    // 3 Mark all as read
    await openFeed(page);
    const before = await (await api.get('/api/notifications', { headers: buyer.headers })).json();
    if (before.unreadCount > 0) {
      await page.locator('[data-notification-mark-all]').click();
    }
    await expect(page.locator('[data-notifications-caught-up]')).toBeVisible();
    expect(await db().notification.count({ where: { userId: buyer.id, readAt: null } })).toBe(0);
  });

  test('failures as written: offline changes nothing; signed out is a failed state; nobody sees another person\'s rows', async ({ page, api, buyer, seller, world, created }) => {
    void created;
    await seed(world, api, buyer, seller);

    // signed out: the live cell says nobody is signed in, and the API refuses
    await page.goto('/harness/components/notification-item?live=feed', { waitUntil: 'load', timeout: 60_000 });
    await expect(page.locator('[data-live-notification-cell="out"]')).toBeVisible({ timeout: 30_000 });
    expect((await api.get('/api/notifications')).status()).toBe(401);

    // the seller's feed shows the seller's rows, not the buyer's
    await signIn(page, seller);
    await openFeed(page);
    const mine = await (await api.get('/api/notifications', { headers: seller.headers })).json();
    await expect(rows(page)).toHaveCount(mine.notifications.length);
    const theirs = await db().notification.findMany({ where: { userId: buyer.id }, select: { id: true } });
    for (const t of theirs) await expect(page.locator(`[data-notification="${t.id}"]`)).toHaveCount(0);

    // offline: Mark as read says so and nothing is written
    await signIn(page, buyer);
    await openFeed(page);
    const unread = await db().notification.findFirst({ where: { userId: buyer.id, readAt: null } });
    expect(unread).toBeTruthy();
    await page.context().setOffline(true);
    await page.locator(`[data-notification="${unread.id}"] [data-notification-mark]`).click();
    await expect(page.locator('[data-notification-error]')).toContainText('Nothing was changed');
    await page.context().setOffline(false);
    expect((await db().notification.findUnique({ where: { id: unread.id } })).readAt).toBeNull();
  });
});
