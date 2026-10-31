import type { Locator, Page } from '@playwright/test';
import { API_URL, db, expect, test, type Account } from '../_works';

/**
 * shop/elements/tooltip works check (design/references/shop/elements/tooltip/NOTES.md): a tooltip
 * names its icon-only control (its text is the control's name), waits 400 ms on hover, shows at
 * once on keyboard focus, survives the pointer moving onto it, goes on Escape with focus kept, one
 * at a time, never on a disabled control, on a long-press by touch, and stays on screen at the
 * edges (flipping below at the top). A toggletip opens and closes on its trigger, on Escape (focus
 * back on the trigger) and on a click elsewhere, one at a time, Tab reaches its link, it stays on
 * screen with its caret on its trigger, and flips above near the bottom. The real ones: the fee
 * card's numbers are the API's and the DB's, follow an admin's fee change, and are what the buyer
 * is charged and the seller paid; and the save button's tooltip follows the wishlist row.
 *
 * Serial: the fee test lists an item (a locker slot) and changes the global fee (restored).
 */

test.describe.configure({ mode: 'serial' });

async function open(page: Page, query = '') {
  await page.goto(`/harness/elements/tooltip${query}`, { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-harness-ready]').waitFor();
  await page.evaluate(() => document.fonts.ready);
}

/** The bubble that belongs to a control (its sibling inside the tooltip's anchor). */
const bubbleOf = (_page: Page, control: Locator) => control.locator('xpath=..').locator(':scope > .tooltip');
const cardOf = (tip: Locator) => tip.locator('.toggletip');
const triggerOf = (tip: Locator) => tip.locator('.toggletip-trigger');

const box = async (el: Locator) => (await el.boundingBox())!;

async function signIn(page: Page, who: Account) {
  const login = await page.request.post(`${API_URL}/api/auth/login`, { data: { email: who.email, password: who.password } });
  expect(login.status()).toBe(200);
}

const PESO = (n: number) => `₱${n.toFixed(2)}`;

test.describe('tooltip', () => {
  test('hover waits 400 ms; the pointer may move onto it; leaving both hides it', async ({ page }) => {
    await open(page);
    const save = page.locator('[data-rest="save"]');
    const tip = bubbleOf(page, save);
    await save.hover();
    await page.waitForTimeout(200);
    await expect(tip).toBeHidden();
    await expect(tip).toBeVisible({ timeout: 600 });
    await expect(tip).toHaveText('Save');
    await expect(tip).toHaveAttribute('aria-hidden', 'true');

    // Through the 8 px gap and onto the bubble: still there (WCAG 1.4.13, hoverable).
    const t = await box(tip);
    await page.mouse.move(t.x + t.width / 2, t.y + t.height / 2, { steps: 6 });
    await page.waitForTimeout(300);
    await expect(tip).toBeVisible();
    await page.mouse.move(5, 5);
    await expect(tip).toBeHidden({ timeout: 500 });
  });

  test("every tooltip's text is its control's accessible name; a disabled control has none", async ({ page }) => {
    await open(page);
    const pairs = await page.locator('.tooltip-anchor').evaluateAll((anchors) =>
      anchors.map((a) => [a.firstElementChild?.getAttribute('aria-label'), a.querySelector('.tooltip')?.textContent]),
    );
    expect(pairs.length).toBeGreaterThan(10);
    for (const [name, text] of pairs) expect(text, `tooltip for "${name}"`).toBe(name);

    const disabled = page.locator('[data-disabled-save]');
    await disabled.hover({ force: true });
    await page.waitForTimeout(800);
    await expect(bubbleOf(page, disabled)).toBeHidden();
  });

  test('keyboard focus shows it at once; Escape hides it and focus stays; one at a time', async ({ page }) => {
    await open(page);
    const save = page.locator('[data-rest="save"]');
    const filter = page.locator('[data-cell="toolbar"]').getByRole('button', { name: 'Filter', exact: true });
    await save.focus();
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Tab'); // keyboard focus, so :focus-visible
    await expect(save).toBeFocused();
    await expect(bubbleOf(page, save)).toBeVisible({ timeout: 150 });

    await page.keyboard.press('Escape');
    await expect(bubbleOf(page, save)).toBeHidden();
    await expect(save).toBeFocused();

    await page.keyboard.press('Tab');
    await expect(filter).toBeFocused();
    await expect(bubbleOf(page, filter)).toBeVisible({ timeout: 150 });
    await expect(page.locator('[data-cell="toolbar"] .tooltip:popover-open')).toHaveCount(1);

    // Hover a neighbour while one shows: the next comes at once (warm), the first goes.
    await page.locator('body').click({ position: { x: 5, y: 5 } });
    const sort = page.locator('[data-cell="toolbar"]').getByRole('button', { name: 'Sort', exact: true });
    await save.hover();
    await expect(bubbleOf(page, save)).toBeVisible({ timeout: 700 });
    await sort.hover();
    await expect(bubbleOf(page, sort)).toBeVisible({ timeout: 150 });
    await expect(page.locator('[data-cell="toolbar"] .tooltip:popover-open')).toHaveCount(1);
  });

  test('a long-press by touch shows it; it lingers, then goes', async ({ page }) => {
    await open(page);
    const save = page.locator('[data-rest="save"]');
    const tip = bubbleOf(page, save);
    // Timed on the page's own clock: hidden 300 ms into the press, shown by 700 ms.
    const seen = await save.evaluate(async (el) => {
      const bubble = el.parentElement!.querySelector('.tooltip')!;
      el.dispatchEvent(new PointerEvent('pointerdown', { pointerType: 'touch', bubbles: true, isPrimary: true }));
      const at = (ms: number) => new Promise<boolean>((r) => setTimeout(() => r(bubble.matches(':popover-open')), ms));
      return [await at(300), await at(400)];
    });
    expect(seen).toEqual([false, true]);
    await expect(tip).toBeVisible();
    await save.dispatchEvent('pointerup', { pointerType: 'touch', bubbles: true, isPrimary: true });
    await page.waitForTimeout(800);
    await expect(tip).toBeVisible();
    await expect(tip).toBeHidden({ timeout: 1500 });
  });

  test('at 390 px: slid in at both edges, and below when its button is at the top of the screen', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await open(page);
    for (const edge of ['tooltip-left', 'tooltip-right']) {
      const control = page.locator(`[data-edge="${edge}"]`);
      await control.hover();
      const tip = bubbleOf(page, control);
      await expect(tip).toBeVisible({ timeout: 700 });
      const t = await box(tip);
      expect(t.x, edge).toBeGreaterThanOrEqual(8 - 0.5);
      expect(t.x + t.width, edge).toBeLessThanOrEqual(390 - 8 + 0.5);
      await page.mouse.move(195, 5);
      await expect(tip).toBeHidden({ timeout: 500 });
    }

    const top = page.locator('[data-edge="tooltip-left"]');
    await top.evaluate((el) => window.scrollBy(0, el.getBoundingClientRect().top - 4));
    await top.hover();
    const tip = bubbleOf(page, top);
    await expect(tip).toBeVisible({ timeout: 700 });
    await expect(tip).toHaveAttribute('data-side', 'bottom');
    expect((await box(tip)).y).toBeGreaterThan((await box(top)).y + (await box(top)).height);
  });
});

test.describe('toggletip', () => {
  test('the trigger opens and closes it; Escape and a click elsewhere close it; one at a time', async ({ page }) => {
    await open(page);
    const fee = page.locator('[data-try="fee"]');
    const hold = page.locator('[data-try="hold"]');

    await triggerOf(fee).click();
    await expect(triggerOf(fee)).toHaveAttribute('aria-expanded', 'true');
    await expect(cardOf(fee)).toBeVisible();
    await expect(cardOf(fee)).toContainText("What's in this price");
    await triggerOf(fee).click();
    await expect(cardOf(fee)).toBeHidden();
    await expect(triggerOf(fee)).toHaveAttribute('aria-expanded', 'false');

    // Keyboard: Enter opens, Escape closes, focus is on the trigger.
    await triggerOf(hold).focus();
    await page.keyboard.press('Enter');
    await expect(cardOf(hold)).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(cardOf(hold)).toBeHidden();
    await expect(triggerOf(hold)).toBeFocused();

    // A click elsewhere.
    await triggerOf(fee).click();
    await expect(cardOf(fee)).toBeVisible();
    await page.getByRole('heading', { name: 'Tooltips and toggletips' }).click();
    await expect(cardOf(fee)).toBeHidden();

    // Opening a second closes the first.
    await triggerOf(fee).click();
    await triggerOf(hold).click();
    await expect(cardOf(hold)).toBeVisible();
    await expect(cardOf(fee)).toBeHidden();
    await expect(page.locator('[data-try] .toggletip:popover-open')).toHaveCount(1);
  });

  test("Tab goes from the trigger into the card's link", async ({ page }) => {
    await open(page);
    const photo = page.locator('[data-try="photo"]');
    await triggerOf(photo).focus();
    await page.keyboard.press('Enter');
    await expect(cardOf(photo)).toBeVisible();
    await page.keyboard.press('Tab');
    await expect(page.getByRole('link', { name: 'How lockers work' }).first()).toBeFocused();
  });

  test('at 390 px: on screen at both edges with the caret on its ⓘ; above its trigger near the bottom', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await open(page);
    for (const edge of ['tip-left', 'tip-right']) {
      const tip = page.locator(`[data-edge="${edge}"]`);
      await triggerOf(tip).click();
      const card = cardOf(tip);
      await expect(card).toBeVisible();
      // Placed in the frame after it opens (before the first paint): wait for that frame.
      await expect(card).toHaveAttribute('data-side', /top|bottom/);
      const c = await box(card);
      expect(c.x, edge).toBeGreaterThanOrEqual(16 - 0.5);
      expect(c.x + c.width, edge).toBeLessThanOrEqual(390 - 16 + 0.5);
      const icon = await box(tip.locator('.toggletip-icon'));
      const caret = await box(card.locator('.toggletip-caret'));
      expect(Math.abs(caret.x + caret.width / 2 - (icon.x + icon.width / 2)), `${edge}: caret on the ⓘ`).toBeLessThanOrEqual(1);
      await expect(card).toHaveAttribute('data-side', 'bottom');
      expect(c.y).toBeGreaterThan(icon.y + icon.height);
      await page.keyboard.press('Escape');
      await expect(card).toBeHidden();
    }

    // Its trigger 40 px above the bottom of the screen: no room below, so the card goes above.
    const tip = page.locator('[data-edge="tip-left"]');
    await page.evaluate(() => window.scrollTo(0, 0));
    const bottom = await triggerOf(tip).evaluate((el) => el.getBoundingClientRect().bottom);
    await page.setViewportSize({ width: 390, height: Math.round(bottom + 40) });
    await triggerOf(tip).click();
    const card = cardOf(tip);
    await expect(card).toBeVisible();
    await expect(card).toHaveAttribute('data-side', 'top');
    const c = await box(card);
    expect(c.y + c.height).toBeLessThan((await box(triggerOf(tip))).y);
    expect(c.y).toBeGreaterThanOrEqual(0);
  });
});

test.describe('real', () => {
  test('the fee card: the API and the DB, an admin fee change, the order charged and the seller paid', async ({ page, api, buyer, seller, world }) => {
    test.slow();
    const admin = await world.asAdmin();
    const before = (await (await api.get('/api/config/platform-fee')).json()).feePct;
    const setFee = async (feePct: number) =>
      expect((await api.patch('/api/config/platform-fee', { headers: admin, data: { feePct } })).status()).toBe(200);
    try {
      await setFee(8);
      const item = await world.listItem(seller, { title: 'Works tooltip lamp', price: 200 });
      expect(Number((await db().item.findUnique({ where: { id: item.id } })).price)).toBe(200);

      await open(page, `?live=fee&item=${item.id}`);
      const cell = page.locator('[data-live-fee]');
      await expect(cell).toHaveAttribute('data-live-fee', 'ready', { timeout: 15_000 });
      const tip = cell.locator('[data-live-tip]');
      const rows = (name: string) => cardOf(tip).locator(`[data-fee-row="${name}"]`);

      await expect(triggerOf(tip)).toHaveText(`incl. ${PESO(16)} service fee`);
      await expect(cell.locator('[data-live-total]')).toHaveText(PESO(216));
      await triggerOf(tip).click();
      await expect(rows('price')).toHaveText(`Item price, to Works Seller${PESO(200)}`);
      await expect(rows('fee')).toHaveText(`Service fee, 8 %${PESO(16)}`);
      await expect(rows('total')).toHaveText(`You pay${PESO(216)}`);
      const served = (await (await api.get(`/api/items/${item.id}`)).json()).item;
      expect([Number(served.price), served.serviceFee, served.displayPrice]).toEqual([200, 16, 216]);

      // An admin changes the fee: the next read says so.
      await setFee(10);
      await page.keyboard.press('Escape');
      await cell.locator('[data-live-reread]').click();
      await expect(cell).toHaveAttribute('data-live-reads', '2');
      await expect(triggerOf(tip)).toHaveText(`incl. ${PESO(20)} service fee`);
      await triggerOf(tip).click();
      await expect(rows('fee')).toHaveText(`Service fee, 10 %${PESO(20)}`);
      await expect(rows('total')).toHaveText(`You pay${PESO(220)}`);

      // What the card says is what happens: the buyer is charged its total, the seller paid its price.
      await world.fund(buyer, 300);
      const order = await world.buy(buyer, item.id);
      expect(Number(order.amount)).toBe(220);
      await setFee(5); // the fee moving again before the sale completes changes nothing
      const done = await api.post(`/api/orders/${order.id}/complete`, { headers: admin });
      expect(done.status(), await done.text()).toBe(200);
      const payout = await db().walletTransaction.findFirst({ where: { referenceId: order.id, type: 'SELLER_PAYOUT' } });
      expect(Number(payout.amount)).toBe(200);
    } finally {
      await setFee(before);
    }
  });

  test("save: the button's tooltip and name follow the wishlist row", async ({ page, buyer }) => {
    const active = await db().item.findFirst({ where: { status: 'ACTIVE' }, select: { id: true } });
    expect(active, 'an ACTIVE item in the local DB').toBeTruthy();
    await signIn(page, buyer);
    const posts: string[] = [];
    page.on('request', (r) => {
      if (r.url().includes(`/api/wishlist/${active.id}`)) posts.push(r.method());
    });
    await open(page, `?live=save&item=${active.id}`);
    const cell = page.locator('[data-live-save]');
    await expect(cell).toHaveAttribute('data-live-save', 'ready', { timeout: 15_000 });
    const button = cell.locator('[data-live-button]');
    const tip = bubbleOf(page, button);

    await expect(button).toHaveAccessibleName('Save');
    await button.hover();
    await expect(tip).toHaveText('Save');
    await expect(tip).toBeVisible({ timeout: 700 });

    await button.click();
    await expect(cell.locator('[data-live-saved]')).toHaveAttribute('data-live-saved', 'yes');
    expect(posts).toEqual(['POST']);
    expect(await db().wishlist.count({ where: { userId: buyer.id, itemId: active.id } })).toBe(1);
    await expect(button).toHaveAttribute('aria-pressed', 'true');
    await expect(button).toHaveAccessibleName('Remove from saved');
    await expect(tip).toHaveText('Remove from saved');

    await button.click();
    await expect(cell.locator('[data-live-saved]')).toHaveAttribute('data-live-saved', 'no');
    expect(posts).toEqual(['POST', 'DELETE']);
    expect(await db().wishlist.count({ where: { userId: buyer.id, itemId: active.id } })).toBe(0);
    await expect(button).toHaveAccessibleName('Save');
  });
});
