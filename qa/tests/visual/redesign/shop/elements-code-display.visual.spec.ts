import type { Page } from '@playwright/test';
import { expect, settle, shot, tabTo, test } from '../_redesign';

/**
 * shop/elements/code-display (Phase 5D): the harness draws the buyer's ticket (pickup, past its
 * time, return, closed after completion and after a refund), the seller's (drop-off, a draft
 * waiting, closed when sold, md in a list), the copy button at rest, copied and refused, the code in
 * a row, the characters alone and loading, at every shop viewport with the reduced-motion twin.
 * Then the copy button on a ticket: rest, hover, focus-visible, active, and copied after a click.
 * Reference: design/references/shop/elements/code-display/
 */

const open = async (page: Page) => {
  await page.goto('/harness/elements/code-display', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-harness-ready]').waitFor();
  await page.evaluate(() => document.fonts.ready);
};

test('code display harness', { tag: '@shop/elements/code-display' }, async ({ page }) => {
  await open(page);
  await shot(page, 'shop-elements-code-display');
});

test('code display copy button states', { tag: '@shop/elements/code-display' }, async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await open(page);
  const ticket = page.locator('[data-cell="pickup"] [data-code-ticket]');
  const button = ticket.locator('[data-copy-state]');
  await settle(page);
  await ticket.evaluate((el) => el.scrollIntoView({ block: 'center' }));
  const box = (await ticket.boundingBox())!;
  const clip = { x: box.x - 8, y: box.y - 8, width: box.width + 16, height: box.height + 16 };
  const capture = (state: string) => expect(page).toHaveScreenshot(`shop-elements-code-display-copy-${state}.png`, { clip, animations: 'disabled' });

  await capture('default');
  await button.hover();
  await capture('hover');
  await page.mouse.move(0, 0);
  await tabTo(page, button);
  await capture('focus-visible');
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  const b = (await button.boundingBox())!;
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.down();
  await capture('active');
  await page.mouse.up();
  await expect(button).toHaveAttribute('data-copy-state', 'copied');
  await page.mouse.move(0, 0);
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await capture('copied');
});
