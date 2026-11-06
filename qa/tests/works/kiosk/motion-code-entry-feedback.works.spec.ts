import { expect, test } from '../_works';
import { animationsOf, motionOn } from './_motion';

/**
 * motion/code-entry-feedback works check (kiosk), on the real Keypad and CodeSlots against the real pickup-code check
 * (verify-personal-code with open:false, so no locker opens): each typed character pops its box (code-slot-pop, 180 ms); a
 * code the API refuses shakes the row (code-slots-shake, 360 ms), tints every box red (code-slot-wrong, 160 ms) and clears
 * after WRONG_CLEAR_MS; a real HELD order's code turns the boxes green one after another (code-slot-accept, 220 ms, 50 ms
 * apart) and the API names its locker; under reduced motion the states change without moving.
 * Creates one listing and one order (serial with every other works spec that lists: only S-01..S-03 are free locally).
 * design/references/motion/code-entry-feedback/NOTES.md
 */

test('typed pops, a refused code shakes and clears, a real code turns green', async ({ page, api, buyer, seller, world }) => {
  test.slow();
  const item = await world.listItem(seller, { title: 'Works code motion', price: 95 });
  await world.fund(buyer, 300);
  const order = await world.buy(buyer, item.id);
  const code: string = (await (await api.get(`/api/orders/${order.id}`, { headers: buyer.headers })).json()).order.personalCode;

  await motionOn(page);
  await page.goto('/harness/motion/code-entry-feedback?live=1', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-live-mounted]').waitFor({ state: 'attached' });
  const slots = page.locator('[data-code-slots]');
  const slot = (i: number) => slots.locator('.code-slot').nth(i);

  // A code that cannot exist (a real order's code with its last character changed).
  const wrong = code.slice(0, 5) + (code[5] === 'Z' ? 'Y' : 'Z');
  for (let i = 0; i < 6; i++) {
    await page.locator(`[data-key="${wrong[i]}"]`).click();
    expect(await animationsOf(slot(i)), `box ${i + 1} pops`).toEqual(['code-slot-pop:180']);
  }
  const sent = page.waitForRequest((r) => r.url().endsWith('/api/orders/verify-personal-code') && r.method() === 'POST');
  await page.locator('[data-live-check]').click();
  expect((await sent).postDataJSON()).toEqual({ code: wrong, open: false });
  await expect(slots).toHaveAttribute('data-code-slots', 'wrong');
  expect(await animationsOf(slots)).toEqual(['code-slots-shake:360']);
  expect(await animationsOf(slot(0))).toEqual(['code-slot-wrong:160']);
  await expect(page.locator('[data-live-result]')).not.toHaveAttribute('data-live-result', '');
  await expect(slots).toHaveAttribute('data-code-value', '', { timeout: 3_000 });
  await expect(slots).toHaveAttribute('data-code-slots', 'typing');

  await page.keyboard.type(code);
  await expect(slots).toHaveAttribute('data-code-value', code);
  await page.locator('[data-live-check]').click();
  await expect(slots).toHaveAttribute('data-code-slots', 'accepted');
  await expect(page.locator('[data-live-result]')).toHaveAttribute('data-live-result', `Order for locker ${item.slotId}`);
  const accepts = await slots.locator('.code-slot').evaluateAll((els) =>
    els.map((el) => el.getAnimations().map((a) => `${(a as CSSAnimation).animationName}:${Math.round((a.effect as KeyframeEffect).getTiming().delay as number)}`).join()),
  );
  expect(accepts).toEqual([0, 50, 100, 150, 200, 250].map((d) => `code-slot-accept:${d}`));
  // The rest frame: green boxes.
  await page.waitForTimeout(700);
  expect(await slot(5).evaluate((n) => getComputedStyle(n).transform.replace('matrix(1, 0, 0, 1, 0, 0)', 'none'))).toBe('none');
});

test('reduced motion: the states change, nothing moves', async ({ page }) => {
  await motionOn(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/harness/motion/code-entry-feedback?live=1', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-live-mounted]').waitFor({ state: 'attached' });
  await page.keyboard.type('ZZZZZZ');
  const slots = page.locator('[data-code-slots]');
  await expect(slots).toHaveAttribute('data-code-value', 'ZZZZZZ');
  expect(await animationsOf(slots.locator('.code-slot').nth(5))).toEqual([]);
  await page.locator('[data-live-check]').click();
  await expect(slots).toHaveAttribute('data-code-slots', 'wrong');
  expect(await animationsOf(slots)).toEqual([]);
});
