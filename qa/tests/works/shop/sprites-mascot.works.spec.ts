import type { Page } from '@playwright/test';
import { expect, test } from '../_works';

/**
 * sprites/mascot works check (design/references/sprites/mascot/NOTES.md). No backend: the mascot only draws
 * what it is asked. 1 every pose draws its own parts; 2 switching pose from the live cell swaps the drawing;
 * 3 wave and celebrate run once, finish, and call onDone exactly once per play (Replay plays again);
 * 4 idle breathes and blinks with motion on, nothing moves under reduced motion and a wave reports done at
 * once; 5 decorative by default, an image with its name when labelled; 6 each size's box equals its token,
 * and no console errors.
 */

test.describe.configure({ mode: 'serial', timeout: 120_000 });

const POSES = ['idle', 'wave', 'point', 'search', 'carry', 'celebrate', 'oops', 'rest'] as const;
const PARTS: Record<string, string | null> = {
  idle: null,
  wave: 'raised-arm',
  point: 'pointing-arm',
  search: 'magnifier',
  carry: 'parcel',
  celebrate: 'burst',
  oops: 'drop',
  rest: 'z',
};

/** The shop runs in QA mode (every animation frozen): the motion checks turn it off for the page. */
async function openLive(page: Page, motion = true) {
  await page.goto('/harness/sprites/mascot?live=mascot', { waitUntil: 'load', timeout: 60_000 });
  await expect(page.locator('[data-live-mascot]')).toBeVisible({ timeout: 30_000 });
  if (motion) await page.evaluate(() => document.documentElement.removeAttribute('data-qa-mode'));
}

const live = (page: Page) => page.locator('[data-live-mascot] [data-mascot]');
const doneCount = (page: Page) => page.locator('[data-mascot-done]').getAttribute('data-mascot-done').then(Number);
const running = (page: Page, cls: string) =>
  page.evaluate(
    (c) =>
      document
        .querySelector('[data-live-mascot] [data-mascot]')!
        .getAnimations({ subtree: true })
        .filter((a) => (a as CSSAnimation).animationName === c && a.playState === 'running').length,
    cls,
  );

test.describe('mascot', () => {
  test('every pose draws its own parts', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    // The layout's signed-out session check answers 401 (a network line, not the mascot's).
    page.on('console', (m) => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && errors.push(m.text()));
    await page.goto('/harness/sprites/mascot', { waitUntil: 'load', timeout: 60_000 });
    await page.locator('[data-harness-ready]').waitFor();
    for (const p of POSES) {
      const m = page.locator(`[data-frame="${p}"] [data-mascot]`);
      await expect(m).toHaveAttribute('data-mascot-pose', p);
      await expect(m.locator('svg [data-part="body"]')).toHaveCount(1);
      await expect(m.locator('svg [data-part="face"]')).toHaveCount(1);
      for (const [other, part] of Object.entries(PARTS)) {
        if (!part) continue;
        const own = other === p || (p === 'celebrate' && part === 'raised-arm');
        await expect(m.locator(`[data-part="${part}"]`), `${p} / ${part}`).toHaveCount(own ? 1 : 0);
      }
    }
    // idle and oops differ in the face, not only the arms: oops has brows, rest closes the eyes
    await expect(page.locator('[data-frame="idle"] .mascot-eyes circle')).toHaveCount(2);
    await expect(page.locator('[data-frame="rest"] .mascot-eyes')).toHaveCount(0);
    await expect(page.locator('[data-frame="celebrate"] [data-part="cheer"]')).toHaveCount(1);
    expect(errors).toEqual([]);
  });

  test('switching pose swaps the drawing; one-shots finish once per play and Replay plays again', async ({ page }) => {
    await openLive(page);
    const m = live(page);
    await expect(m).toHaveAttribute('data-mascot-pose', 'idle');
    expect(await doneCount(page)).toBe(0);

    for (const p of ['point', 'search', 'carry', 'oops', 'rest'] as const) {
      await page.locator(`[data-pose-button="${p}"]`).click();
      await expect(m).toHaveAttribute('data-mascot-pose', p);
      await expect(page.locator(`[data-pose-button="${p}"]`)).toHaveAttribute('aria-pressed', 'true');
      await expect(m.locator(`[data-part="${PARTS[p]}"]`)).toHaveCount(1);
    }
    expect(await doneCount(page)).toBe(0); // no gesture in those poses

    await page.locator('[data-pose-button="wave"]').click();
    await expect.poll(() => running(page, 'mascot-wave')).toBe(1);
    await expect.poll(() => doneCount(page), { timeout: 5_000 }).toBe(1);
    expect(await running(page, 'mascot-wave')).toBe(0); // played once, stopped
    await page.waitForTimeout(1500);
    expect(await doneCount(page)).toBe(1); // exactly once

    await page.locator('[data-replay]').click();
    await expect.poll(() => doneCount(page), { timeout: 5_000 }).toBe(2);

    await page.locator('[data-pose-button="celebrate"]').click();
    await expect.poll(() => running(page, 'mascot-hop')).toBe(1);
    await expect.poll(() => doneCount(page), { timeout: 5_000 }).toBe(3);
    await expect(page.locator('[data-mascot-done]')).toHaveAttribute('data-mascot-done-list', 'wave,wave,celebrate');
  });

  test('idle breathes and blinks; reduced motion stops everything and reports done at once', async ({ page }) => {
    await openLive(page);
    await expect.poll(() => running(page, 'mascot-breath')).toBe(1);
    await expect.poll(() => running(page, 'mascot-blink')).toBe(2);

    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect.poll(() => running(page, 'mascot-breath')).toBe(0);
    expect(await running(page, 'mascot-blink')).toBe(0);
    await page.locator('[data-pose-button="wave"]').click();
    await expect.poll(() => doneCount(page), { timeout: 1_000 }).toBe(1);
    expect(await running(page, 'mascot-wave')).toBe(0);
  });

  test('decorative by default; labelled it is an image with its name', async ({ page }) => {
    await openLive(page, false);
    const m = live(page);
    await expect(m).toHaveAttribute('aria-hidden', 'true');
    await expect(page.getByRole('img', { name: /Tote the mascot/ })).toHaveCount(0);
    await page.locator('[data-label-toggle]').click();
    await expect(page.getByRole('img', { name: 'Tote the mascot, idle' })).toBeVisible();
    await page.locator('[data-pose-button="search"]').click();
    await expect(page.getByRole('img', { name: 'Tote the mascot, search' })).toBeVisible();
    await expect(m).not.toHaveAttribute('aria-hidden', 'true');
  });

  test('each size is its token, still and moving', async ({ page }) => {
    await page.goto('/harness/sprites/mascot', { waitUntil: 'load', timeout: 60_000 });
    await page.locator('[data-harness-ready]').waitFor();
    const want = { xs: 48, sm: 72, md: 112, lg: 160, xl: 224 };
    const measure = async () => {
      const out: Record<string, [number, number]> = {};
      for (const s of Object.keys(want)) {
        const b = (await page.locator(`[data-frame="size-${s}"] [data-mascot]`).boundingBox())!;
        out[s] = [Math.round(b.width), Math.round(b.height)];
      }
      return out;
    };
    const still = await measure();
    for (const [s, px] of Object.entries(want)) expect(still[s], s).toEqual([px, px]);
    await page.evaluate(() => document.documentElement.removeAttribute('data-qa-mode'));
    await page.waitForTimeout(1600); // mid-breath
    expect(await measure()).toEqual(still);
  });
});
