import type { Page } from '@playwright/test';
import { expect, settle, shot, test } from '../_redesign';

/**
 * components/keypad (kiosk, Phase 5D): every state of the keypad and its code slots at the kiosk's 1080x1920 portrait, with the
 * reduced-motion twin; then one key at rest, pressed (active) and disabled, and the slots after typing on the live cell.
 * Reference: design/references/components/keypad/
 */

const open = async (page: Page) => {
  await page.goto('/harness/components/keypad', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-harness-ready]').waitFor();
  await page.evaluate(() => document.fonts.ready);
};

test('keypad harness', { tag: '@components/keypad' }, async ({ page }) => {
  await open(page);
  await shot(page, 'kiosk-components-keypad');
});

test('keypad key states and typing', { tag: '@components/keypad' }, async ({ page }) => {
  await open(page);
  const live = page.locator('[data-cell="live"]');
  await live.evaluate((el) => el.scrollIntoView({ block: 'start' }));
  await settle(page);
  const key = live.locator('[data-key="K"]');
  const box = (await key.boundingBox())!;
  const clip = { x: box.x - 12, y: box.y - 12, width: box.width + 24, height: box.height + 24 };
  await expect(page).toHaveScreenshot('kiosk-components-keypad-key-default.png', { clip, animations: 'disabled' });
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await expect(page).toHaveScreenshot('kiosk-components-keypad-key-active.png', { clip, animations: 'disabled' });
  await page.mouse.up();
  for (const ch of 'Q2MXA') await live.locator(`[data-key="${ch}"]`).click();
  await page.mouse.move(0, 0);
  await expect(live.locator('[data-code-slots]')).toHaveAttribute('data-code-value', 'KQ2MXA');
  await expect(page).toHaveScreenshot('kiosk-components-keypad-key-disabled.png', { clip, animations: 'disabled' });
  const slots = live.locator('[data-code-slots]');
  await expect(slots).toHaveScreenshot('kiosk-components-keypad-slots-full.png', { animations: 'disabled' });
});
