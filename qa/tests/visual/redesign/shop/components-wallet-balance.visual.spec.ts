import type { Page } from '@playwright/test';
import { shot, test } from '../_redesign';

/**
 * components/wallet-balance (Phase 5D): the harness draws the card as balance only, ₱0 (Cash out
 * off with its reason), a very large balance, a waiting top-up, money on hold, both with plural
 * counts, loading, failed and failed offline, at every shop viewport with the reduced-motion twin.
 * Reference: design/references/components/wallet-balance/
 */

const open = async (page: Page) => {
  await page.goto('/harness/components/wallet-balance', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-harness-ready]').waitFor();
  await page.evaluate(() => document.fonts.ready);
};

test('wallet balance harness', { tag: '@components/wallet-balance' }, async ({ page }) => {
  await open(page);
  await shot(page, 'shop-components-wallet-balance');
});
