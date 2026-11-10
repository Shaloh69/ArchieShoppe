import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Page } from '@playwright/test';
import { expect, test, type Account } from '../_works';
import { listingPhotos, withPhotos } from '../../_listing-media';

/**
 * components/media-gallery works check (design/references/components/media-gallery/NOTES.md, Phase 5E E11.3):
 * a real listing made through the API with three photos and a real video shows exactly its own photos, in order, then the video;
 * next / previous / a thumbnail / the arrow keys / a swipe move the slide and the counter, the ends disable their arrow; the video
 * plays the uploaded file and stops auto-advance; auto-advance moves on its own when motion is allowed, stops on hover, and never
 * runs in reduced motion.
 */

test.describe.configure({ mode: 'serial', timeout: 120_000 });

const CLIP = readFileSync(resolve(__dirname, '../../../fixtures/media/turning-item.webm'));

async function listWithVideo(api: import('@playwright/test').APIRequestContext, seller: Account, world: any) {
  const plans = await (await api.get('/api/lockers/plans')).json();
  const plan = [...(Array.isArray(plans) ? plans : plans.plans)].sort((a: any, b: any) => Number(a.price) - Number(b.price))[0];
  await world.fund(seller, Number(plan.price));
  const res = await api.post('/api/items', {
    headers: seller.headers,
    multipart: withPhotos(
      {
        data: JSON.stringify({ title: 'Gallery works jacket', category: 'Clothing', condition: 'GOOD', price: 180, description: 'Made by the media-gallery works spec.', subscriptionPlanId: plan.id }),
      },
      { photos: listingPhotos(3), video: { name: 'turning-item.webm', mimeType: 'video/webm', buffer: CLIP } },
    ),
  });
  expect(res.status(), await res.text()).toBe(201);
  return (await res.json()).item as { id: string; imageUrls: string[]; videoUrl: string };
}

const current = (g: ReturnType<Page['locator']>) => g.getAttribute('data-gallery-current');

test('a real listing: its own photos in order, then its video, which plays the uploaded file', async ({ page, api, seller, world }) => {
  const item = await listWithVideo(api, seller, world);
  expect(item.imageUrls).toHaveLength(3);
  await page.goto(`/harness/components/media-gallery?live=item&id=${item.id}`, { waitUntil: 'load', timeout: 60_000 });
  await expect(page.locator('[data-live-gallery]')).toHaveAttribute('data-live-gallery', 'ready', { timeout: 20_000 });
  const g = page.locator('[data-live-gallery] .media-gallery');
  await expect(g).toHaveAttribute('data-gallery-slides', '4');

  // Each slide is the listing's own photo, in the API's order; the last is its video.
  for (const [i, url] of item.imageUrls.entries()) {
    await expect(g.locator(`[data-gallery-slide="${i}"] img`)).toHaveAttribute('src', url);
    await expect(g.locator(`[data-gallery-thumb="${i}"] img`)).toHaveAttribute('src', url);
  }
  await expect(g.locator('[data-gallery-slide="3"]')).toHaveAttribute('data-kind', 'video');
  expect(await g.locator('video').getAttribute('src')).toBe(`${item.videoUrl}#t=0.1`);

  // Next / previous, and the counter.
  await expect(g.locator('[data-gallery-prev]')).toBeDisabled();
  await g.locator('[data-gallery-next]').click();
  expect(await current(g)).toBe('1');
  await expect(g.locator('[data-gallery-count]')).toHaveText('2 / 4');
  await g.locator('[data-gallery-prev]').click();
  expect(await current(g)).toBe('0');

  // The video thumbnail, then play: the real file plays.
  await g.locator('[data-gallery-thumb="3"]').click();
  expect(await current(g)).toBe('3');
  await expect(g.locator('[data-gallery-thumb="3"]')).toHaveAttribute('aria-current', 'true');
  await expect(g.locator('[data-gallery-next]')).toBeDisabled();
  await g.locator('[data-gallery-play]').click();
  await expect(g).toHaveAttribute('data-gallery-video', 'playing', { timeout: 15_000 });
  await expect.poll(() => g.locator('video').evaluate((v: HTMLVideoElement) => !v.paused && v.currentTime > 0), { timeout: 15_000 }).toBe(true);
  expect(await g.locator('video').evaluate((v: HTMLVideoElement) => v.videoWidth)).toBeGreaterThan(0);
  await expect(g).toHaveAttribute('data-gallery-auto', 'off');

  // Leaving the video slide stops the clip.
  await g.locator('[data-gallery-thumb="0"]').click();
  await expect.poll(() => g.locator('video').evaluate((v: HTMLVideoElement) => v.paused)).toBe(true);
});

test('arrow keys, Home / End and a swipe move the slide; only the current slide is reachable', async ({ page }) => {
  await page.goto('/harness/components/media-gallery', { waitUntil: 'load', timeout: 60_000 });
  const g = page.locator('[data-frame="eight"] .media-gallery');
  expect(await current(g)).toBe('4');
  await g.locator('[data-gallery-thumb="4"]').focus();
  await page.keyboard.press('ArrowRight');
  expect(await current(g)).toBe('5');
  await page.keyboard.press('End');
  expect(await current(g)).toBe('7');
  await page.keyboard.press('Home');
  expect(await current(g)).toBe('0');
  await page.keyboard.press('ArrowLeft'); // already first: stays
  expect(await current(g)).toBe('0');
  // Hidden slides are inert and hidden from assistive tech.
  await expect(g.locator('[data-gallery-slide="1"]')).toHaveAttribute('aria-hidden', 'true');
  expect(await g.locator('[data-gallery-slide="1"]').evaluate((e) => e.hasAttribute('inert'))).toBe(true);

  // A swipe to the left shows the next slide; a mostly vertical drag does not.
  const stage = g.locator('.media-gallery-stage');
  await stage.scrollIntoViewIfNeeded();
  const box = (await stage.boundingBox())!;
  const y = box.y + box.height / 2;
  await page.mouse.move(box.x + box.width * 0.8, y);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.2, y + 10, { steps: 6 });
  await page.mouse.up();
  expect(await current(g)).toBe('1');
  await page.mouse.move(box.x + box.width / 2, box.y + 20);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 30, box.y + box.height - 20, { steps: 6 });
  await page.mouse.up();
  expect(await current(g)).toBe('1');
});

test('it moves on its own until the pointer is over it, and never in reduced motion', async ({ page }) => {
  await page.goto('/harness/components/media-gallery?motion=on&every=700', { waitUntil: 'load', timeout: 60_000 });
  const g = page.locator('[data-frame="three"] .media-gallery');
  await expect(g).toHaveAttribute('data-gallery-auto', 'on');
  await expect.poll(() => current(g), { timeout: 5_000 }).not.toBe('0');
  // The pointer over it: it holds still.
  await g.hover();
  await expect(g).toHaveAttribute('data-gallery-auto', 'off');
  const held = await current(g);
  await page.waitForTimeout(1_600);
  expect(await current(g)).toBe(held);
  // A press means the buyer took over: it stays off after the pointer leaves.
  await g.locator('[data-gallery-next]').click();
  await page.mouse.move(2, 2);
  await expect(g).toHaveAttribute('data-gallery-auto', 'off');

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/harness/components/media-gallery?motion=on&every=700', { waitUntil: 'load', timeout: 60_000 });
  const still = page.locator('[data-frame="three"] .media-gallery');
  await expect(still).toHaveAttribute('data-gallery-auto', 'off');
  await page.waitForTimeout(1_600);
  expect(await current(still)).toBe('0');
});

test('one photo or none shows no controls; a broken photo still lets the buyer move on', async ({ page }) => {
  await page.goto('/harness/components/media-gallery', { waitUntil: 'load', timeout: 60_000 });
  for (const id of ['one', 'none']) {
    const g = page.locator(`[data-frame="${id}"] .media-gallery`);
    await expect(g.locator('[data-gallery-next]')).toHaveCount(0);
    await expect(g.locator('[data-gallery-rail]')).toHaveCount(0);
  }
  await expect(page.locator('[data-frame="none"] [data-photo-state="none"]')).toBeVisible();
  const broken = page.locator('[data-frame="broken"] .media-gallery');
  await expect(broken.locator('[data-gallery-slide="0"] [data-photo-state="broken"]')).toBeVisible();
  await broken.locator('[data-gallery-next]').click();
  await expect(broken.locator('[data-gallery-slide="1"] [data-photo-state="loaded"]')).toBeVisible();
});
