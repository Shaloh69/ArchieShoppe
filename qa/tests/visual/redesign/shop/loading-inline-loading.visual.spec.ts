import { elementStates, shot, test } from '../_redesign';

/**
 * loading/inline-loading (Phase 5D): the harness draws AsyncButton idle / busy / done / failed (primary and outline) and
 * InlineStatus in each state, at every shop viewport with the reduced-motion twin; the idle button's interaction states.
 * Reference: design/references/loading/inline-loading/
 */

test('inline loading harness', { tag: '@loading/inline-loading' }, async ({ page }) => {
  await page.goto('/harness/loading/inline-loading', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-frame="line-failed"] [data-inline-status="failed"]').waitFor();
  await shot(page, 'shop-loading-inline-loading');
});

test('inline loading button states', { tag: '@loading/inline-loading' }, async ({ page }) => {
  await page.goto('/harness/loading/inline-loading', { waitUntil: 'load', timeout: 60_000 });
  const b = page.locator('[data-frame="button-idle"] button');
  await b.waitFor();
  await elementStates(page, b, 'shop-loading-inline-loading-button');
});
