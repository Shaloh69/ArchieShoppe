import { elementStates, shot, test } from '../_redesign';

/**
 * shop/elements/status-pill (Phase 5D): the harness draws every status of every kind (order,
 * listing, refund, top-up, cash-out, the seller's reading of a held order, an unmapped value),
 * each role at sm, md, lg and bold, pills in a list of order rows, a bold pill on a detail title,
 * a status changing in place and each paper, at every shop viewport, with the reduced-motion twin.
 * A pill is not a control, so it has no hover or focus of its own: those states belong to the row
 * that carries it, captured here (default, hover, focus-visible, active) on the first order row.
 * Reference: design/references/shop/elements/status-pill/
 */

const open = async (page: import('@playwright/test').Page) => {
  await page.goto('/harness/elements/status-pill', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-harness-ready]').waitFor();
};

test('status-pill harness', { tag: '@shop/elements/status-pill' }, async ({ page }) => {
  await open(page);
  await shot(page, 'shop-elements-status-pill');
});

test('status-pill row states', { tag: '@shop/elements/status-pill' }, async ({ page }) => {
  await open(page);
  await elementStates(page, page.locator('[data-rest="row"]'), 'shop-elements-status-pill-row');
});
