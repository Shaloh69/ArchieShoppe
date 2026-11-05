import type { Page } from '@playwright/test';
import { expect, test } from '../_works';

/**
 * sprites/onboarding-art works check (design/references/sprites/onboarding-art/NOTES.md). No backend. The live cell
 * (?live=tour) opens the real illustrated tour and, beside it, the plain one. 1 every step of Buying and Selling shows
 * its own art, matching data-tutorial-step, through Next, Back and the Stepper; 2 registers: marigold on every step but
 * paid, green on paid; 3 the plain tour still draws the glyph tile and no art; 4 eight distinct drawings at their sizes;
 * 5 closing the illustrated tour writes ut_tutorial_seen.
 */

test.describe.configure({ mode: 'serial', timeout: 120_000 });

const KEY = 'ut_tutorial_seen';
const dialog = (page: Page, which: string) => page.locator(`dialog[data-live-dialog="${which}"][open]`);

async function open(page: Page, which: 'illustrated' | 'plain') {
  await page.goto('/harness/sprites/onboarding-art?live=tour', { waitUntil: 'load', timeout: 60_000 });
  await expect(page.locator('[data-tour-seen]')).toBeVisible({ timeout: 30_000 });
  await page.evaluate((k) => localStorage.removeItem(k), KEY);
  await page.locator(`[data-tour-open="${which}"]`).click();
  await expect(dialog(page, which)).toBeVisible();
  return dialog(page, which);
}

async function stepArt(d: ReturnType<typeof dialog>) {
  const step = await d.locator('[data-tutorial-step]').getAttribute('data-tutorial-step');
  const art = d.locator('[data-tutorial-art] [data-onboarding-art]');
  return { step, art: await art.getAttribute('data-onboarding-art'), register: await art.getAttribute('data-register'), accent: await d.locator('[data-tutorial-art] [data-ink="accent"]').count(), cheer: await d.locator('[data-tutorial-art] [data-ink="cheer"]').count() };
}

test.describe('onboarding art', () => {
  test('every step of both tracks shows its own art, in its register', async ({ page }) => {
    const d = await open(page, 'illustrated');
    const seen: string[] = [];
    for (let i = 0; i < 4; i++) {
      const s = await stepArt(d);
      expect(s.art, `buy step ${i}`).toBe(s.step);
      expect(s.accent, s.step!).toBeGreaterThan(0);
      seen.push(s.art!);
      if (i < 3) await d.locator('[data-tutorial-next]').click();
    }
    expect(seen).toEqual(['browse', 'pay', 'code', 'unlock']);
    await d.locator('[data-tutorial-back]').click();
    expect((await stepArt(d)).art).toBe('code');
    await d.locator('[data-step-button="browse"]').click();
    expect((await stepArt(d)).art).toBe('browse');

    await d.locator('[data-segment="sell"]').click();
    const sell: string[] = [];
    for (let i = 0; i < 5; i++) {
      const s = await stepArt(d);
      expect(s.art, `sell step ${i}`).toBe(s.step);
      if (s.art === 'paid') {
        expect(s.register).toBe('celebrate');
        expect(s.cheer).toBeGreaterThan(0);
        expect(s.accent).toBe(0);
      } else {
        expect(s.register).toBe('encourage');
        expect(s.accent).toBeGreaterThan(0);
      }
      sell.push(s.art!);
      if (i < 4) await d.locator('[data-tutorial-next]').click();
    }
    expect(sell).toEqual(['list', 'slot', 'code', 'drop', 'paid']);

    // closing writes the seen flag, as the plain tour does
    await d.locator('[data-tutorial-next]').click(); // Got it
    await expect(page.locator('dialog[data-live-dialog="illustrated"]')).not.toHaveAttribute('open', '');
    expect(await page.evaluate((k) => localStorage.getItem(k), KEY)).toBe('1');
  });

  test('the plain tour still draws the glyph tile and no art', async ({ page }) => {
    const d = await open(page, 'plain');
    await expect(d.locator('.tutorial-tile svg')).toBeVisible();
    await expect(d.locator('[data-tutorial-art]')).toHaveCount(0);
    await d.locator('[data-tutorial-next]').click();
    await expect(d.locator('[data-tutorial-art]')).toHaveCount(0);
  });

  test('eight distinct drawings at their sizes', async ({ page }) => {
    await page.goto('/harness/sprites/onboarding-art', { waitUntil: 'load', timeout: 60_000 });
    await page.locator('[data-frame="size-lg"] svg').waitFor();
    const arts = await page.locator('[data-frame^="art-"] svg').evaluateAll((els) => els.map((s) => ({ m: s.innerHTML, w: Math.round(s.getBoundingClientRect().width) })));
    expect(arts).toHaveLength(8);
    expect(new Set(arts.map((a) => a.m)).size).toBe(8);
    for (const a of arts) expect(a.w).toBe(160);
    for (const [s, px] of [['sm', 112], ['md', 160], ['lg', 224]] as const) {
      expect(Math.round((await page.locator(`[data-frame="size-${s}"] svg`).boundingBox())!.width), s).toBe(px);
    }
  });
});
