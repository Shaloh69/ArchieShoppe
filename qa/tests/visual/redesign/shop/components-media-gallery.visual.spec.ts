import type { Page } from '@playwright/test';
import { expect } from '@playwright/test';
import { elementStates, shot, test } from '../_redesign';

/**
 * components/media-gallery (Phase 5E E11.3): the harness draws the listing gallery with three photos, photos and a video (on the
 * video slide, its poster and play button), eight photos (the rail), on the last photo (next disabled), one photo, no photo and a
 * broken photo, at every shop viewport with the reduced-motion twin; then hover / focus-visible / active of a thumbnail, an arrow
 * and the play button. Auto-advance is off in QA mode, so every capture is still.
 * Reference: design/references/components/media-gallery/
 */

const open = async (page: Page) => {
  await page.goto('/harness/components/media-gallery', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-harness-ready]').waitFor();
  await expect(page.locator('[data-frame="broken"] [data-photo-state="broken"]')).toHaveCount(2); // the slide and its thumbnail
  await expect(page.locator('[data-photo-state="loading"]')).toHaveCount(0, { timeout: 20_000 });
  // The poster is the clip's frame at 0.1 s: wait until it is decoded, or the capture races the video.
  await page.locator('[data-frame="video"] video').evaluate(
    (v: HTMLVideoElement) =>
      new Promise<void>((done) => {
        if (v.readyState >= 2) return done();
        v.addEventListener('loadeddata', () => done(), { once: true });
      }),
  );
  await page.evaluate(() => document.fonts.ready);
};

test('media gallery harness', { tag: '@components/media-gallery' }, async ({ page }) => {
  await open(page);
  await shot(page, 'shop-components-media-gallery', { fullPage: true });
});

test('media gallery thumbnail states', { tag: '@components/media-gallery' }, async ({ page }) => {
  await open(page);
  await elementStates(page, page.locator('[data-frame="three"] [data-gallery-thumb="1"]'), 'shop-components-media-gallery-thumb', 10);
});

test('media gallery arrow states', { tag: '@components/media-gallery' }, async ({ page }) => {
  await open(page);
  await elementStates(page, page.locator('[data-frame="eight"] [data-gallery-prev]'), 'shop-components-media-gallery-arrow');
});

test('media gallery play button states', { tag: '@components/media-gallery' }, async ({ page }) => {
  await open(page);
  await elementStates(page, page.locator('[data-frame="video"] [data-gallery-play]'), 'shop-components-media-gallery-play', 8);
});
