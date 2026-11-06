import { test, expect } from '../_works';

/**
 * pages/kiosk-buy-success (Phase 5D): the open-your-locker screen on a real paid order, against the local API and DB.
 * Reference: design/references/pages/kiosk-buy-success/
 *
 *   1  a real paid order: the item, the locker and the 6-character code on screen are the DB's; nothing is sent to the board
 *   2  Open locker sends the real code with open:true; with no board here it answers unreachable, the order stays HELD
 *   3  when the board answers: the 5 s window, then Item taken and the countdown to /welcome
 *   4  a return (REFUND_REQUESTED): put it back, then Continue to photo carries the order to /return as unlocked
 *   5  no order in the URL: said so, nothing drawn about a locker
 *   6  Leave without opening goes to /welcome and leaves the order HELD
 *
 * Creates listings: serial, and never beside another listing-creating spec.
 */
test.describe.configure({ mode: 'serial' });

async function paidOrder(api: any, buyer: any, seller: any, world: any, title: string) {
  const item = await world.listItem(seller, { title, price: 100 });
  await world.fund(buyer, 300);
  const placed = await world.buy(buyer, item.id);
  const order = (await (await api.get(`/api/orders/${placed.id}`, { headers: buyer.headers })).json()).order;
  const q = new URLSearchParams({ orderId: order.id, slot: order.slotId, code: order.personalCode, status: order.status, item: title, new: '1' });
  return { item, order, url: `/buy/success?${q.toString()}` };
}

const status = async (api: any, buyer: any, id: string) => (await (await api.get(`/api/orders/${id}`, { headers: buyer.headers })).json()).order.status;

test('a real paid order: its item, locker and code on screen; nothing sent to the board', async ({ page, api, buyer, seller, world }) => {
  const { order, url } = await paidOrder(api, buyer, seller, world, `Works success show ${Date.now()}`);
  const sent: string[] = [];
  page.on('request', (r) => r.url().endsWith('/verify-personal-code') && sent.push(r.url()));
  await page.goto(url, { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-buy-success="ready"]').waitFor({ timeout: 30_000 });
  await expect(page.locator('[data-bs-slot]')).toHaveText(order.slotId);
  await expect(page.locator('[data-bs-code]')).toHaveAttribute('data-bs-code', order.personalCode);
  expect(order.personalCode).toMatch(/^[A-Z2-9]{6}$/);
  await expect(page.getByText('Payment done, order confirmed')).toBeVisible();
  expect(sent).toHaveLength(0);
  expect(await status(api, buyer, order.id)).toBe('HELD');
});

test('Open locker sends the real code; no board here, so unreachable and the order stays HELD', async ({ page, api, buyer, seller, world }) => {
  const { order, url } = await paidOrder(api, buyer, seller, world, `Works success open ${Date.now()}`);
  await page.goto(url, { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-buy-success="ready"]').waitFor({ timeout: 30_000 });
  const sent = page.waitForRequest((r) => r.url().endsWith('/api/orders/verify-personal-code') && r.method() === 'POST');
  await page.locator('[data-unlock-press]').click();
  expect((await sent).postDataJSON()).toEqual({ code: order.personalCode, open: true });
  await expect(page.locator('[data-unlock]')).toHaveAttribute('data-unlock', 'unreachable');
  await page.locator('[data-unlock-help]').click();
  await expect(page.locator('[data-bs-asked]')).toContainText(order.slotId);
  expect(await status(api, buyer, order.id)).toBe('HELD');
});

test('the board answers: the 5 s window, then Item taken and the countdown back to /welcome', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-11-06T04:00:00.000Z') });
  await page.clock.pauseAt(new Date('2026-11-06T04:00:01.000Z'));
  await page.route((u) => u.pathname === '/api/orders/verify-personal-code', (r) => r.fulfill({ json: { unlocked: true } }));
  await page.goto('/buy/success?orderId=o1&slot=S-02&code=K7M2QP&status=HELD&item=Tote&new=1', { waitUntil: 'load', timeout: 60_000 });
  await page.clock.runFor(2_000); // the paused clock holds the screen transition: let it finish before looking
  await page.locator('[data-buy-success="ready"]').waitFor({ timeout: 30_000 });
  await page.locator('[data-unlock-press]').click();
  await expect(page.locator('[data-unlock]')).toHaveAttribute('data-seconds', '5');
  await expect(page.locator('[data-buy-success="opened"]')).toBeVisible();
  await page.clock.runFor(6_000);
  await expect(page.locator('[data-buy-success="done"]')).toBeVisible();
  await expect(page.getByText('Item taken. Enjoy it.')).toBeVisible();
  await page.clock.runFor(13_000);
  await expect(page.locator('[data-success="goodbye"]')).toBeVisible();
  await page.clock.runFor(3_000);
  await page.waitForURL('**/welcome', { timeout: 20_000 });
});

test('a return: put it back, then Continue to photo carries the order to /return', async ({ page }) => {
  await page.route((u) => u.pathname === '/api/orders/verify-personal-code', (r) => r.fulfill({ json: { unlocked: true } }));
  await page.goto('/buy/success?orderId=o9&slot=S-03&code=K7M2QP&status=REFUND_REQUESTED&item=Tote', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-buy-success="return"]').waitFor({ timeout: 30_000 });
  await expect(page.getByText('Ready for your return')).toBeVisible();
  await expect(page.locator('[data-bs-photo]')).toHaveCount(0);
  await page.locator('[data-unlock-press]').click();
  await page.locator('[data-bs-photo]').click();
  await page.waitForURL(/\/return\?orderId=o9&slot=S-03&code=K7M2QP&unlocked=true/, { timeout: 20_000 });
});

test('no order in the URL: said so', async ({ page }) => {
  await page.goto('/buy/success', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-buy-success="unavailable"]').waitFor({ timeout: 30_000 });
  await expect(page.getByText('We could not find this order')).toBeVisible();
  await expect(page.locator('[data-unlock]')).toHaveCount(0);
});

test('Leave without opening goes to /welcome; the order stays HELD', async ({ page, api, buyer, seller, world }) => {
  const { order, url } = await paidOrder(api, buyer, seller, world, `Works success leave ${Date.now()}`);
  await page.goto(url, { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-buy-success="ready"]').waitFor({ timeout: 30_000 });
  await page.locator('[data-bs-leave]').click();
  await page.waitForURL('**/welcome', { timeout: 20_000 });
  expect(await status(api, buyer, order.id)).toBe('HELD');
});
