import type { Locator, Page } from '@playwright/test';
import { expect, settle, shot, tabTo, test } from '../_redesign';

/**
 * shop/elements/tooltip (Phase 5D): the harness draws the live controls, tooltips held open (above,
 * below, a long name wrapping, slid in at both edges), the ⓘ and text triggers, and toggletips held
 * open (title, text and a link; the fee breakdown; text only above its ⓘ; slid against both edges
 * with the caret on its trigger), at every shop viewport, with the reduced-motion twin. Then each
 * control's states: an icon button's rest, hover and focus-visible WITH its tooltip (waited for: it
 * comes 400 ms after the pointer), and active (a press hides it); each toggletip trigger's rest,
 * hover, focus-visible, active and open (the trigger and its card in one frame).
 * Reference: design/references/shop/elements/tooltip/
 */

const open = async (page: Page) => {
  await page.goto('/harness/elements/tooltip', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-harness-ready]').waitFor();
  await page.evaluate(() => document.fonts.ready);
  // Every held-open bubble placed (place.ts writes data-side when it has).
  await page.waitForFunction(() =>
    Array.from(document.querySelectorAll<HTMLElement>('.tooltip:popover-open, .toggletip:popover-open')).every((b) => b.dataset.side),
  );
};

test('tooltip harness', { tag: '@shop/elements/tooltip' }, async ({ page }) => {
  await open(page);
  await shot(page, 'shop-elements-tooltip');
});

type Clip = { x: number; y: number; width: number; height: number };
const around = (boxes: Clip[], margin: number): Clip => {
  const x = Math.min(...boxes.map((b) => b.x)) - margin;
  const y = Math.min(...boxes.map((b) => b.y)) - margin;
  const r = Math.max(...boxes.map((b) => b.x + b.width)) + margin;
  const btm = Math.max(...boxes.map((b) => b.y + b.height)) + margin;
  return { x: Math.max(0, x), y: Math.max(0, y), width: r - Math.max(0, x), height: btm - Math.max(0, y) };
};

/** Rest, hover, focus-visible and active of one control, its bubble waited for where it shows. */
async function controlStates(page: Page, el: Locator, name: string, margin: number, bubble?: Locator) {
  await settle(page);
  await el.scrollIntoViewIfNeeded();
  const b = (await el.boundingBox())!;
  const clip = around([b], margin);
  const scroll = await page.evaluate(() => [window.scrollX, window.scrollY]);
  const capture = async (state: string) => {
    await page.evaluate(([x, y]) => window.scrollTo(x, y), scroll);
    await expect(page).toHaveScreenshot(`${name}-${state}.png`, { clip, animations: 'disabled' });
  };
  await capture('default');
  await el.hover();
  if (bubble) await expect(bubble).toBeVisible();
  await capture('hover');
  await page.mouse.move(0, 0);
  if (bubble) await expect(bubble).toBeHidden();
  await tabTo(page, el);
  if (bubble) await expect(bubble).toBeVisible();
  await capture('focus-visible');
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  if (bubble) await expect(bubble).toBeHidden();
  await page.evaluate(([x, y]) => window.scrollTo(x, y), scroll);
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.down();
  if (bubble) await expect(bubble).toBeHidden();
  await capture('active');
  await page.mouse.up();
  await page.mouse.move(0, 0);
}

test('tooltip icon button states', { tag: '@shop/elements/tooltip' }, async ({ page }) => {
  await open(page);
  const save = page.locator('[data-rest="save"]');
  // 48 px around the 44 px button holds its tooltip above it (28 px + the 8 px gap).
  await controlStates(page, save, 'shop-elements-tooltip-save', 48, save.locator('xpath=..').locator(':scope > .tooltip'));
});

for (const kind of ['info', 'text']) {
  test(`toggletip ${kind} trigger states`, { tag: '@shop/elements/tooltip' }, async ({ page }) => {
    await open(page);
    const tip = page.locator(`[data-rest="${kind}"]`);
    const trigger = tip.locator('.toggletip-trigger');
    await controlStates(page, trigger, `shop-elements-tooltip-${kind}`, 12);
    // The active capture ends with the mouse let go on the trigger: a click, so the card opened.
    const card = tip.locator('.toggletip');
    await page.keyboard.press('Escape');
    await expect(card).toBeHidden();
    // A key pressed while the trigger has focus makes that focus keyboard focus (a ring); the open
    // frame is the mouse's, so let it go first.
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());

    // Open: the trigger and its card in one frame (centred first: the clip is in viewport terms).
    await trigger.evaluate((el) => el.scrollIntoView({ block: 'center' }));
    await trigger.click();
    await expect(card).toHaveAttribute('data-side', /top|bottom/);
    await page.mouse.move(0, 0);
    const clip = around([(await trigger.boundingBox())!, (await card.boundingBox())!], 12);
    await expect(page).toHaveScreenshot(`shop-elements-tooltip-${kind}-open.png`, { clip, animations: 'disabled' });
  });
}
