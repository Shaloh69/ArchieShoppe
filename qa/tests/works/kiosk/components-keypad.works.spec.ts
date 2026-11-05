import { expect, test } from '../_works';

/**
 * components/keypad works check (kiosk), against the real local API and DB (design/references/components/keypad/NOTES.md):
 * the real pickup code of a HELD order typed on the keypad is accepted by POST /api/orders/verify-personal-code (open:false, so
 * no locker opens here; the page specs and the hardware check open it); a wrong code shows the API's refusal and keeps the
 * code; Delete and Clear edit; only the code alphabet can be typed, on screen or on a USB keyboard; six is the maximum.
 */

const HARNESS = '/harness/components/keypad';

test.describe('keypad', () => {
  test("the real pickup code typed on the keys is the API's order", async ({ page, api, buyer, seller, world }) => {
    const item = await world.listItem(seller, { title: 'Works keypad item', price: 120 });
    await world.fund(buyer, 300);
    const order = await world.buy(buyer, item.id);
    const real = (await (await api.get(`/api/orders/${order.id}`, { headers: buyer.headers })).json()).order;
    const code: string = real.personalCode;
    expect(code).toMatch(/^[A-HJ-NP-Z2-9]{6}$/);

    await page.goto(HARNESS, { waitUntil: 'load', timeout: 60_000 });
    const live = page.locator('[data-cell="live"]');
    for (const ch of code) await live.locator(`[data-key="${ch}"]`).click();
    await expect(live.locator('[data-code-slots]')).toHaveAttribute('data-code-value', code);
    await expect(live.locator('[data-keypad]')).toHaveAttribute('data-keypad', 'full');
    await live.locator('[data-live-check]').click();
    await expect(live.locator('[data-live-result]')).toHaveAttribute('data-live-result', `Order for locker ${real.slotId}`);
    // open:false: the order is untouched (still HELD, nothing collected).
    const after = (await (await api.get(`/api/orders/${order.id}`, { headers: buyer.headers })).json()).order;
    expect(after.status).toBe('HELD');
  });

  test("a wrong code is refused with the API's message and kept to correct", async ({ page }) => {
    await page.goto(HARNESS, { waitUntil: 'load', timeout: 60_000 });
    const live = page.locator('[data-cell="live"]');
    for (const ch of 'ZZZZZZ') await live.locator(`[data-key="${ch}"]`).click();
    await live.locator('[data-live-check]').click();
    await expect(live.locator('[data-code-slots]')).toHaveAttribute('data-code-slots', 'wrong');
    await expect(live.locator('[data-live-result]')).not.toHaveAttribute('data-live-result', '');
    await expect(live.locator('[data-code-slots]')).toHaveAttribute('data-code-value', 'ZZZZZZ');
  });

  test('Delete and Clear edit; six is the most', async ({ page }) => {
    await page.goto(HARNESS, { waitUntil: 'load', timeout: 60_000 });
    const live = page.locator('[data-cell="live"]');
    const value = live.locator('[data-code-slots]');
    for (const ch of 'ABCDEFGH') await live.locator(`[data-key="${ch}"]`).click({ force: true });
    await expect(value).toHaveAttribute('data-code-value', 'ABCDEF');
    await expect(live.locator('[data-key="G"]')).toBeDisabled();
    await live.locator('[data-keypad-backspace]').click();
    await expect(value).toHaveAttribute('data-code-value', 'ABCDE');
    await live.locator('[data-keypad-clear]').click();
    await expect(value).toHaveAttribute('data-code-value', '');
    await expect(live.locator('[data-keypad-clear]')).toBeDisabled();
  });

  test('a USB keyboard types only the code alphabet; Backspace, Escape and Enter work', async ({ page }) => {
    await page.goto(HARNESS, { waitUntil: 'load', timeout: 60_000 });
    const live = page.locator('[data-cell="live"]');
    const value = live.locator('[data-code-slots]');
    await live.locator('[data-live-mounted]').waitFor({ state: 'attached' });
    await page.keyboard.type('a1io0b');
    await expect(value).toHaveAttribute('data-code-value', 'AB');
    await page.keyboard.press('Backspace');
    await expect(value).toHaveAttribute('data-code-value', 'A');
    await page.keyboard.press('Escape');
    await expect(value).toHaveAttribute('data-code-value', '');
    await page.keyboard.type('zzzzzz');
    await page.keyboard.press('Enter');
    await expect(value).toHaveAttribute('data-code-slots', 'wrong');
  });
});
