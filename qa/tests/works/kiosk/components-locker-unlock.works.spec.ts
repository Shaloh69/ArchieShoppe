import { expect, test } from '../_works';

/**
 * components/locker-unlock works check (kiosk): pressing Open locker with a real HELD order's pickup code calls the real API
 * (verify-personal-code, open:true); with no ESP32 on this machine the API reports unlocked:false and the unreachable state
 * shows Try again and Ask an attendant (counted). With a send that reaches the board, the window counts 5 to 0 and then
 * offers Open again, which opens it again. The solenoid itself is checked on the kiosk PC (NOTES.md).
 */

test('a real pickup code through the API: no board here, so the locker did not answer', async ({ page, api, buyer, seller, world }) => {
  const item = await world.listItem(seller, { title: 'Works unlock item', price: 110 });
  await world.fund(buyer, 300);
  const order = await world.buy(buyer, item.id);
  const code = (await (await api.get(`/api/orders/${order.id}`, { headers: buyer.headers })).json()).order.personalCode;
  await page.goto(`/harness/components/locker-unlock?view=real&slot=${item.slotId}&code=${code}`, { waitUntil: 'load', timeout: 60_000 });
  const unlock = page.locator('[data-unlock]');
  await expect(unlock).toHaveAttribute('data-unlock', 'ready');
  const sent = page.waitForRequest((r) => r.url().endsWith('/api/orders/verify-personal-code') && r.method() === 'POST');
  await page.locator('[data-unlock-press]').click();
  expect((await sent).postDataJSON()).toEqual({ code, open: true });
  await expect(unlock).toHaveAttribute('data-unlock', 'unreachable');
  await expect(page.locator('[data-unlock-press]')).toHaveText('Try again');
  await page.locator('[data-unlock-help]').click();
  await expect(page.locator('[data-unlock-help-count]')).toHaveAttribute('data-unlock-help-count', '1');
});

test('when the board answers, the window counts 5 to 0 and Open again opens again', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-11-06T04:00:00.000Z') });
  await page.clock.pauseAt(new Date('2026-11-06T04:00:01.000Z'));
  await page.goto('/harness/components/locker-unlock?view=stub', { waitUntil: 'load', timeout: 60_000 });
  const unlock = page.locator('[data-unlock]');
  await page.locator('[data-unlock-press]').click();
  await expect(unlock).toHaveAttribute('data-unlock', 'open');
  await expect(unlock).toHaveAttribute('data-seconds', '5');
  await expect(page.locator('[data-unlock-press]')).toBeDisabled();
  await page.clock.runFor(2_000);
  await expect(unlock).toHaveAttribute('data-seconds', '3');
  await page.clock.runFor(4_000);
  await expect(unlock).toHaveAttribute('data-unlock', 'ended');
  await expect(page.locator('[data-unlock-press]')).toHaveText('Open again (5 s)');
  await page.locator('[data-unlock-press]').click();
  await expect(unlock).toHaveAttribute('data-unlock', 'open');
  await expect(page.locator('[data-unlock-opens]')).toHaveAttribute('data-unlock-opens', '2');
});
