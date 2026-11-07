import type { Page } from '@playwright/test';
import { expect, test } from '../_works';

/**
 * theming/typography works check (design/references/theming/typography/NOTES.md):
 * both families really load in the running shop, every token computes the size and line
 * height of its column at 390 / 768 / 1440, nothing is under 12px, inputs are >= 16px, prices
 * are tabular, and the layer is shop-only.
 */

const ADMIN_URL = process.env.ADMIN_URL ?? 'http://localhost:3002';

// token: [family, weight, small size, small lh, large size, large lh]
const SCALE: Record<string, [string, string, number, number, number, number]> = {
  display: ['Bricolage', '800', 40, 42, 64, 64],
  'title-1': ['Bricolage', '800', 32, 36, 44, 48],
  'title-2': ['Bricolage', '700', 26, 30, 32, 36],
  'title-3': ['Bricolage', '700', 21, 26, 24, 30],
  'title-4': ['Figtree', '700', 18, 24, 19, 25],
  'body-lg': ['Figtree', '400', 18, 27, 19, 29],
  body: ['Figtree', '400', 16, 24, 16, 24],
  'body-sm': ['Figtree', '400', 14, 20, 14, 20],
  caption: ['Figtree', '500', 12, 16, 12, 16],
};

async function open(page: Page) {
  await page.goto('/harness/theming/typography', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-harness-ready]').waitFor();
  await page.evaluate(() => document.fonts.ready);
}

for (const [width, height, large] of [[390, 844, false], [768, 1024, true], [1440, 900, true]] as const) {
  test(`every token computes its ${large ? 'large' : 'small'}-screen size at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await open(page);
    for (const [token, [family, weight, s, sl, l, ll]] of Object.entries(SCALE)) {
      const cs = await page.locator(`[data-type="${token}"]`).first().evaluate((el) => {
        const c = getComputedStyle(el);
        return { size: c.fontSize, lh: c.lineHeight, weight: c.fontWeight, family: c.fontFamily };
      });
      expect(cs.size, `${token} font-size`).toBe(`${large ? l : s}px`);
      expect(cs.lh, `${token} line-height`).toBe(`${large ? ll : sl}px`);
      expect(cs.weight, `${token} weight`).toBe(weight);
      expect(cs.family, `${token} family`).toMatch(new RegExp(family, 'i'));
    }
  });
}

test('both families really load, with no silent fallback', async ({ page }) => {
  await open(page);
  const loaded = await page.evaluate(async () => {
    await Promise.all([
      document.fonts.load('800 40px "Bricolage Grotesque"', 'Thrifted'),
      document.fonts.load('400 16px Figtree', 'Pickup'),
    ]);
    const faces: string[] = [];
    document.fonts.forEach((f) => f.status === 'loaded' && faces.push(f.family));
    return { faces };
  });
  expect(loaded.faces.some((f) => /Bricolage/i.test(f)), `loaded faces: ${loaded.faces.join(', ')}`).toBe(true);
  expect(loaded.faces.some((f) => /Figtree/i.test(f)), `loaded faces: ${loaded.faces.join(', ')}`).toBe(true);
});

test('nothing computes under 12px and inputs are at least 16px at every viewport', async ({ page }) => {
  for (const [w, h] of [[390, 844], [768, 1024], [1440, 900]]) {
    await page.setViewportSize({ width: w, height: h });
    await open(page);
    const sizes = await page.locator('[data-type]').evaluateAll((els) => els.map((e) => parseFloat(getComputedStyle(e).fontSize)));
    expect(Math.min(...sizes), `smallest text at ${w}px`).toBeGreaterThanOrEqual(12);
    const input = await page.locator('[data-input]').evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
    expect(input, `input at ${w}px`).toBeGreaterThanOrEqual(16);
  }
});

test('prices are tabular: different digits share one advance width, proportional ones do not', async ({ page }) => {
  await open(page);
  const w = await page.evaluate(() => {
    const width = (k: string) => (document.querySelector(`[data-digits="${k}"]`) as HTMLElement).getBoundingClientRect().width;
    return { t1: width('tabular-1'), t8: width('tabular-8'), p1: width('prop-1'), p8: width('prop-8') };
  });
  expect(Math.abs(w.t1 - w.t8), 'tabular 1111 vs 8888').toBeLessThan(0.5);
  expect(Math.abs(w.p1 - w.p8), 'proportional 1111 vs 8888 differ').toBeGreaterThan(1);
  const tab = await page.locator('[data-price="tabular"]').first().evaluate((e) => getComputedStyle(e).fontVariantNumeric);
  expect(tab).toContain('tabular-nums');
});

test('the type layer is the shop template: admin does not define the scale (the kiosk shares it since 2026-11-04)', async ({ page }) => {
  // Admin only: since 2026-11-04 the kiosk uses the shop's tokens on purpose (one overall template), admin keeps its own look.
  for (const url of [ADMIN_URL]) {
    await page.goto(`${url}/harness`, { waitUntil: 'load', timeout: 60_000 });
    const v = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--type-title-1-size').trim());
    expect(v, `${url} must not carry the shop type scale`).toBe('');
  }
});
