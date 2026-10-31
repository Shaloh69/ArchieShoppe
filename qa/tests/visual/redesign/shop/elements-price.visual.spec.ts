import type { Page } from '@playwright/test';
import { expect, settle, shot, tabTo, test } from '../_redesign';

/**
 * shop/elements/price (Phase 5D): the harness draws the three sizes, a paid amount, the most a
 * listing can cost and the formats; the buyer's tag with its fee line as text, as a toggletip and
 * none, with centavos and at 0 %, and the fee card held open; the breakdown's rows (before buying,
 * centavos, 0 %, paid); the seller's view; loading at each size; and prices in their tiles, at every
 * shop viewport with the reduced-motion twin. Then the fee line's toggletip trigger: rest, hover,
 * focus-visible, active and open (the tag and its card in one frame).
 * Reference: design/references/shop/elements/price/
 */

const open = async (page: Page) => {
  await page.goto('/harness/elements/price', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-harness-ready]').waitFor();
  await page.evaluate(() => document.fonts.ready);
  await page.waitForFunction(() =>
    Array.from(document.querySelectorAll<HTMLElement>('.toggletip:popover-open')).every((b) => b.dataset.side),
  );
};

test('price harness', { tag: '@shop/elements/price' }, async ({ page }) => {
  await open(page);
  await shot(page, 'shop-elements-price');
});

test('price fee line trigger states', { tag: '@shop/elements/price' }, async ({ page }) => {
  await open(page);
  const tag = page.locator('[data-rest="tip"]');
  const trigger = tag.locator('.toggletip-trigger');
  const card = tag.locator('.toggletip');
  await settle(page);
  await trigger.evaluate((el) => el.scrollIntoView({ block: 'center' }));
  const box = (await tag.boundingBox())!;
  const clip = { x: box.x - 12, y: box.y - 12, width: box.width + 24, height: box.height + 24 };
  const capture = (state: string) => expect(page).toHaveScreenshot(`shop-elements-price-tip-${state}.png`, { clip, animations: 'disabled' });

  await capture('default');
  await trigger.hover();
  await capture('hover');
  await page.mouse.move(0, 0);
  await tabTo(page, trigger);
  await capture('focus-visible');
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  const t = (await trigger.boundingBox())!;
  await page.mouse.move(t.x + t.width / 2, t.y + t.height / 2);
  await page.mouse.down();
  await capture('active');
  await page.mouse.up(); // a click: the card opens
  await page.keyboard.press('Escape');
  await expect(card).toBeHidden();
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());

  await trigger.click();
  await expect(card).toHaveAttribute('data-side', /top|bottom/);
  await page.mouse.move(0, 0);
  const c = (await card.boundingBox())!;
  const x = Math.max(0, Math.min(box.x, c.x) - 12);
  const y = Math.max(0, Math.min(box.y, c.y) - 12);
  const r = Math.max(box.x + box.width, c.x + c.width) + 12;
  const b = Math.max(box.y + box.height, c.y + c.height) + 12;
  await expect(page).toHaveScreenshot('shop-elements-price-tip-open.png', { clip: { x, y, width: r - x, height: b - y }, animations: 'disabled' });
});
