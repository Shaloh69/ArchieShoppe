import { db, expect, test } from '../_works';
import { motionOn } from './_motion';

/**
 * motion/capture-countdown works check (kiosk), with Chromium's fake camera against the real local API and DB: Take photo
 * counts 3, 2, 1, each number a new element that drops in (cam-count-in, 300 ms) with its ring sweeping once (cam-ring-sweep,
 * 900 ms); at zero the shutter flash runs (cam-flash, 450 ms) and the real upload lands one CameraCapture row for the
 * listing's slot; under reduced motion the same count and upload happen with no animation.
 * Creates one listing (serial with every other works spec that lists). design/references/motion/capture-countdown/NOTES.md
 */

test.use({ launchOptions: { args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] }, permissions: ['camera'] });

/** Records every countdown number and flash as it is added, with the animations it starts with. */
async function watch(page: import('@playwright/test').Page) {
  await page.evaluate(() => {
    const w = window as unknown as { seen: string[] };
    w.seen = [];
    const note = (el: Element) => {
      const anims = [el, ...Array.from(el.querySelectorAll('svg, circle'))].flatMap((n) => n.getAnimations().map((a: Animation) => `${(a as CSSAnimation).animationName}:${(a.effect as KeyframeEffect).getTiming().duration}`));
      w.seen.push(`${el.getAttribute('data-cam-count') ?? 'flash'}=${anims.join(',')}`);
    };
    new MutationObserver((ms) => {
      for (const m of ms) for (const n of Array.from(m.addedNodes)) {
        if (!(n instanceof Element)) continue;
        if (n.matches('[data-cam-count], [data-cam-flash]')) note(n);
        n.querySelectorAll?.('[data-cam-count], [data-cam-flash]').forEach(note);
      }
    }).observe(document.body, { subtree: true, childList: true });
  });
}

test('3, 2, 1 each arrive with their ring, the shutter flashes, the photo is saved', async ({ page, seller, world }) => {
  test.slow();
  const item = await world.listItem(seller, { title: 'Works capture motion', price: 90 });
  const before = await db().cameraCapture.count({ where: { slotId: item.slotId } });
  await motionOn(page);
  await page.goto(`/harness/motion/capture-countdown?live=1&slot=${item.slotId}&code=${item.sellerCode}`, { waitUntil: 'load', timeout: 60_000 });
  await expect(page.locator('[data-capture]')).toHaveAttribute('data-capture', 'live', { timeout: 30_000 });
  await watch(page);
  await page.locator('[data-cam-shoot]').click();
  await expect(page.locator('[data-cam-result]')).toHaveAttribute('data-cam-result', 'captured', { timeout: 45_000 });
  const seen = await page.evaluate(() => (window as unknown as { seen: string[] }).seen);
  expect(seen).toEqual([
    '3=cam-count-in:300,cam-ring-fade:1000,cam-ring-sweep:900',
    '2=cam-count-in:300,cam-ring-fade:1000,cam-ring-sweep:900',
    '1=cam-count-in:300,cam-ring-fade:1000,cam-ring-sweep:900',
    'flash=cam-flash:450',
  ]);
  await expect.poll(() => db().cameraCapture.count({ where: { slotId: item.slotId } }), { timeout: 15_000 }).toBe(before + 1);
});

test('reduced motion: the same count, no animation', async ({ page }) => {
  await motionOn(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  // A code no listing has: the count and the flash still run, the API refuses the upload (nothing is saved).
  await page.goto('/harness/motion/capture-countdown?live=1&slot=S-02&code=ZZZZZZ', { waitUntil: 'load', timeout: 60_000 });
  await expect(page.locator('[data-capture]')).toHaveAttribute('data-capture', 'live', { timeout: 30_000 });
  await watch(page);
  await page.locator('[data-cam-shoot]').click();
  await expect(page.locator('[data-capture]')).toHaveAttribute('data-capture', 'failed', { timeout: 45_000 });
  const seen = await page.evaluate(() => (window as unknown as { seen: string[] }).seen);
  expect(seen).toEqual(['3=', '2=', '1=', 'flash=']);
});
