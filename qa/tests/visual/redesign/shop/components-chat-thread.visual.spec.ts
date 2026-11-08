import type { Page } from '@playwright/test';
import { shot, test } from '../_redesign';

/**
 * components/chat-thread (Phase 5E E7.2): the harness draws a conversation (the listing, day dividers, runs from each side, a
 * removed and a reported message), sending, an empty conversation as the seller, the composer (empty, typed, too long, sending,
 * refused, the code warning, closed for a block or a mute) and the list rows, at every shop viewport with the reduced-motion
 * twin. Reference: design/references/components/chat-thread/
 */

const open = async (page: Page) => {
  await page.goto('/harness/components/chat-thread', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-harness-ready]').waitFor();
  await page.locator('[data-frame="composer-code"] [data-chat-code-warning]').waitFor();
  await page.locator('[data-frame="composer-refused"]').getByText('You are sending messages too fast').first().waitFor();
  await page.evaluate(() => document.fonts.ready);
};

test('chat thread harness', { tag: '@components/chat-thread' }, async ({ page }) => {
  await open(page);
  await shot(page, 'shop-components-chat-thread');
});
