import type { Page } from '@playwright/test';
import { expect, test } from '../_works';

/**
 * theming/spacing-radius-shadow works check
 * (design/references/theming/spacing-radius-shadow/NOTES.md): every spacing step computes
 * its column at 390 / 768 / 1440, every radius its value, the three shadows their layers, light
 * from above, a warm tint and a growing reach, the surfaces their paper colours; the scrapped
 * layer's tokens are untouched and the layer is shop-only.
 */

const ADMIN_URL = process.env.ADMIN_URL ?? 'http://localhost:3002';

// step: [small, large]
const SPACING: Record<string, [number, number]> = {
  'sp-0': [0, 0], 'sp-1': [4, 4], 'sp-2': [8, 8], 'sp-3': [12, 12], 'sp-4': [16, 20],
  'sp-5': [20, 24], 'sp-6': [24, 32], 'sp-7': [32, 48], 'sp-8': [40, 64], 'sp-9': [48, 96],
};
const RADII: Record<string, string> = {
  square: '0px', tight: '4px', control: '10px', card: '14px', panel: '20px', sheet: '28px', pill: '9999px',
};
const LAYERS: Record<string, number> = { raised: 3, lifted: 4, overlay: 7 };

async function open(page: Page) {
  await page.goto('/harness/theming/spacing-radius-shadow', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-harness-ready]').waitFor();
}

/**
 * A computed box-shadow as layers: [r, g, b, a, x, y, blur, spread]. Tailwind's shadow-* utility
 * always emits four empty slots (inset shadow, inset ring, ring offset, ring) as
 * `rgba(0, 0, 0, 0) 0px 0px 0px 0px`; those draw nothing and are dropped.
 */
function layers(shadow: string): number[][] {
  return shadow
    .split(/,(?![^(]*\))/)
    .map((l) => {
      const c = l.match(/rgba?\(([^)]+)\)/)![1].split(',').map((n) => parseFloat(n));
      const px = l.replace(/rgba?\([^)]+\)/, '').trim().split(/\s+/).map((n) => parseFloat(n));
      return [c[0], c[1], c[2], c[3] ?? 1, ...px];
    })
    .filter(([, , , a, ...px]) => a > 0 || px.some((n) => n !== 0));
}

for (const [width, height, large] of [[390, 844, false], [768, 1024, true], [1440, 900, true]] as const) {
  test(`every spacing step computes its ${large ? 'large' : 'small'}-screen value at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await open(page);
    for (const [step, [s, l]] of Object.entries(SPACING)) {
      const pad = await page.locator(`[data-space="${step}"]`).evaluate((el) => getComputedStyle(el).paddingTop);
      expect(pad, `${step} padding`).toBe(`${large ? l : s}px`);
      const bar = await page.locator(`[data-bar="${step}"]`).evaluate((el) => el.getBoundingClientRect().width);
      expect(bar, `${step} bar width`).toBeCloseTo(large ? l : s, 0);
    }
  });
}

test('every radius computes its value, and pill rounds a 40px box into a circle', async ({ page }) => {
  await open(page);
  for (const [token, value] of Object.entries(RADII)) {
    const r = await page.locator(`[data-radius="${token}"]`).evaluate((el) => getComputedStyle(el).borderTopLeftRadius);
    expect(r, `rounded-${token}`).toBe(value);
  }
  const probe = page.locator('[data-radius-probe="pill"]');
  expect((await probe.boundingBox())!.width).toBe(40);
  // On a fully round 40px box, a point 2px in from the corner is outside the shape.
  const inCorner = await probe.evaluate((el) => {
    const r = el.getBoundingClientRect();
    return document.elementsFromPoint(r.left + 2, r.top + 2).includes(el);
  });
  expect(inCorner, 'the corner of a pill is not part of it').toBe(false);
});

test('shadows: layer counts, light from above, a warm tint, and a growing reach', async ({ page }) => {
  await open(page);
  const reach: Record<string, number> = {};
  for (const [role, count] of Object.entries(LAYERS)) {
    const shadow = await page.locator(`[data-shadow="${role}"]`).evaluate((el) => getComputedStyle(el).boxShadow);
    const ls = layers(shadow);
    expect(ls.length, `shadow-${role} layers (${shadow})`).toBe(count);
    for (const [r, g, b, a, x] of ls) {
      expect(x, `shadow-${role} x offset`).toBe(0);
      expect(r > g && g > b, `shadow-${role} tint rgb(${r}, ${g}, ${b}) is warm, not grey`).toBe(true);
      expect(a).toBeGreaterThan(0);
    }
    reach[role] = Math.max(...ls.map(([, , , , , y, blur]) => y + blur));
  }
  expect(reach.raised).toBeLessThan(reach.lifted);
  expect(reach.lifted).toBeLessThan(reach.overlay);
});

test('surfaces compute their paper backgrounds; sunken has no shadow, raised has its hairline', async ({ page }) => {
  await open(page);
  const paper = await page.evaluate(() => {
    const probe = document.createElement('div');
    document.body.append(probe);
    const out: Record<string, string> = {};
    for (const n of [1, 2, 3]) {
      probe.style.backgroundColor = `var(--color-paper-${n})`;
      out[n] = getComputedStyle(probe).backgroundColor;
    }
    probe.remove();
    return out;
  });
  const surface = (role: string) =>
    page.locator(`[data-surface="${role}"]`).evaluate((el) => {
      const c = getComputedStyle(el);
      return { bg: c.backgroundColor, shadow: c.boxShadow };
    });
  const sunken = await surface('sunken');
  expect(sunken.bg).toBe(paper[3]);
  expect(sunken.shadow).toBe('none');
  for (const role of ['raised', 'lifted']) {
    const s = await surface(role);
    expect(s.bg, `${role} background`).toBe(paper[1]);
    expect(layers(s.shadow).length, `${role}: hairline + ${LAYERS[role]} layers`).toBe(LAYERS[role] + 1);
  }
  const overlay = await surface('overlay');
  expect(overlay.bg).toBe(paper[1]);
  expect(layers(overlay.shadow).length).toBe(LAYERS.overlay);
  const main = await page.locator('main[data-harness-ready]').evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(main, 'the page is the default surface').toBe(paper[2]);
});

test('additive: the scrapped layer still computes its own shadow-md, rounded-lg and --space-base', async ({ page }) => {
  await open(page);
  const legacy = await page.locator('[data-legacy]').evaluate((el) => {
    const c = getComputedStyle(el);
    return { radius: c.borderTopLeftRadius, padding: c.paddingTop, shadow: c.boxShadow };
  });
  expect(legacy.radius).toBe('14px');
  expect(legacy.padding).toBe('16px');
  expect(legacy.shadow).toContain('rgba(46, 42, 36, 0.08) 0px 4px 10px -2px');
});

test('the layer is the shop template: admin does not define it (the kiosk shares it since 2026-11-04)', async ({ page }) => {
  // Admin only: since 2026-11-04 the kiosk uses the shop's tokens on purpose (one overall template), admin keeps its own look.
  for (const url of [ADMIN_URL]) {
    await page.goto(`${url}/harness`, { waitUntil: 'load', timeout: 60_000 });
    const v = await page.evaluate(() => {
      const s = getComputedStyle(document.documentElement);
      return [s.getPropertyValue('--radius-card'), s.getPropertyValue('--shadow-raised'), s.getPropertyValue('--spacing-sp-4')].join('').trim();
    });
    expect(v, `${url} must not carry the shop spacing/radius/shadow layer`).toBe('');
  }
});
