import type { Page } from '@playwright/test';
import { expect, settle, shot, test } from '../_redesign';

/**
 * components/screen-header (kiosk, Phase 5D): every position of the header at 1080x1920 portrait with the reduced-motion twin;
 * then the Back button at rest, pressed and focus-visible. Reference: design/references/components/screen-header/
 */

const open = async (page: Page) => {
  await page.goto('/harness/components/screen-header', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-harness-ready]').waitFor();
  await page.evaluate(() => document.fonts.ready);
};

test('screen header harness', { tag: '@components/screen-header' }, async ({ page }) => {
  await open(page);
  await shot(page, 'kiosk-components-screen-header');
});

test('screen header back button states', { tag: '@components/screen-header' }, async ({ page }) => {
  await open(page);
  const back = page.locator('[data-cell="buy-3"] [data-sh-back]');
  await back.evaluate((el) => el.scrollIntoView({ block: 'center' }));
  await settle(page);
  const box = (await back.boundingBox())!;
  const clip = { x: box.x - 12, y: box.y - 12, width: box.width + 24, height: box.height + 24 };
  await expect(page).toHaveScreenshot('kiosk-components-screen-header-back-default.png', { clip, animations: 'disabled' });
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await expect(page).toHaveScreenshot('kiosk-components-screen-header-back-active.png', { clip, animations: 'disabled' });
  await page.mouse.up();
  await page.mouse.move(0, 0);
  await back.focus();
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Tab');
  await expect(page).toHaveScreenshot('kiosk-components-screen-header-back-focus-visible.png', { clip, animations: 'disabled' });
});
