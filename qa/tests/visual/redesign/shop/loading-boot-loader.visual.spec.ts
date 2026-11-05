import { elementStates, shot, test } from '../_redesign';

/**
 * loading/boot-loader (Phase 5D): the harness draws opening, slow, unreachable and offline in place, at every shop
 * viewport with the reduced-motion twin (QA mode holds the first category), plus Try again's states.
 * Reference: design/references/loading/boot-loader/
 */

test('boot loader harness', { tag: '@loading/boot-loader' }, async ({ page }) => {
  await page.goto('/harness/loading/boot-loader', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-frame="offline"] [data-boot-retry]').waitFor();
  await shot(page, 'shop-loading-boot-loader');
});

test('boot loader try again states', { tag: '@loading/boot-loader' }, async ({ page }) => {
  await page.goto('/harness/loading/boot-loader', { waitUntil: 'load', timeout: 60_000 });
  const retry = page.locator('[data-frame="unreachable"] [data-boot-retry]');
  await retry.waitFor();
  await elementStates(page, retry, 'shop-loading-boot-loader-retry');
});
