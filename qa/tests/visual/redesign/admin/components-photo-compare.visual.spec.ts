import type { Page } from '@playwright/test';
import { elementStates, shot, test } from '../_redesign';

/**
 * components/photo-compare (Phase 5E, admin-only, drawn from the template): every verdict (same item, different, unsure,
 * photo unusable, none), the missing photos (returned without one, not returned, no drop-off photo, one that fails to load),
 * several return photos, and the slider; the slider handle and a thumbnail in hover, focus-visible and active.
 * Reference: design/references/components/photo-compare/
 */

const open = async (page: Page) => {
  await page.goto('/harness/components/photo-compare', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-harness-ready]').waitFor();
  await page.locator('[data-frame="broken"] [data-print-state="broken"]').waitFor();
  // Every fixture photo decoded, so no frame is captured half-loaded.
  await page.waitForFunction(() => Array.from(document.images).every((i) => i.complete));
};

test('photo compare harness', { tag: '@components/photo-compare' }, async ({ page }) => {
  await open(page);
  await shot(page, 'admin-components-photo-compare');
});

test('photo compare slider handle and thumbnail states', { tag: '@components/photo-compare' }, async ({ page }) => {
  await open(page);
  await elementStates(page, page.locator('[data-frame="slider"] [data-slider-handle]'), 'admin-photo-compare-handle', 28);
  await elementStates(page, page.locator('[data-frame="several"] [data-thumb="1"]'), 'admin-photo-compare-thumb');
});
