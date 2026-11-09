import type { Page } from '@playwright/test';
import { expect, test } from '../_works';

/**
 * theming/iconography works check (design/references/theming/iconography/NOTES.md):
 * the size tokens and the rendered size, the rendered stroke of each size's default weight, our
 * glyphs' stroke, caps and live area, the outline to fill switch on a tab and a toggle, the
 * duotone ink, the tones' 3:1 on every paper, the a11y rules of icons and icon buttons, the
 * scrapped icons untouched, and the layer shop-only.
 */

const ADMIN_URL = process.env.ADMIN_URL ?? 'http://localhost:3002';
const SHOP_URL = process.env.SHOP_URL ?? 'http://localhost:3000';

// size: [px, default weight, rendered stroke in px]
const SIZES: Record<string, [number, string, number]> = {
  xs: [16, 'bold', 1.5],
  sm: [20, 'regular', 1.25],
  md: [24, 'regular', 1.5],
  lg: [32, 'regular', 2],
  xl: [48, 'duotone', 3],
};

async function open(page: Page) {
  await page.goto('/harness/theming/iconography', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-harness-ready]').waitFor();
}

test('every size token computes its value, and the icon renders at it with its default weight', async ({ page }) => {
  await open(page);
  for (const [size, [px, weight]] of Object.entries(SIZES)) {
    const token = await page.evaluate((s) => getComputedStyle(document.documentElement).getPropertyValue(`--spacing-icon-${s}`).trim(), size);
    expect(token, `--spacing-icon-${size}`).toBe(`${px}px`);
    const svg = page.locator(`[data-size-cell="${size}"] svg`);
    const box = (await svg.boundingBox())!;
    expect(box.width, `icon-${size} width`).toBe(px);
    expect(box.height, `icon-${size} height`).toBe(px);
    await expect(svg).toHaveAttribute('data-weight', weight);
  }
});

test('the rendered stroke is 1.5 / 1.25 / 1.5 / 2 / 3 px at xs..xl, never under 1.25', async ({ page }) => {
  await open(page);
  for (const [size, [px, , stroke]] of Object.entries(SIZES)) {
    // Minus is a single bar; in duotone the bar is the path without the back layer's opacity.
    const units = await page
      .locator(`[data-size-cell="${size}"] svg path:not([opacity])`)
      .evaluate((p) => (p as SVGPathElement).getBBox().height);
    const rendered = (units * px) / 256;
    expect(rendered, `icon-${size} stroke`).toBeCloseTo(stroke, 2);
    expect(rendered).toBeGreaterThanOrEqual(1.25);
  }
});

test("our glyphs: Phosphor's stroke, round caps and joins, ink inside the 24..232 live area", async ({ page }) => {
  await open(page);
  const glyphs = await page.locator('[data-ours]').evaluateAll((svgs) =>
    svgs.map((svg) => {
      const shapes = Array.from(svg.querySelectorAll('path, rect')) as SVGGraphicsElement[];
      let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
      const strokes = new Set<string>();
      const caps = new Set<string>();
      for (const el of shapes) {
        const c = getComputedStyle(el);
        const b = el.getBBox();
        const half = c.stroke !== 'none' ? parseFloat(c.strokeWidth) / 2 : 0;
        if (c.stroke !== 'none') {
          strokes.add(c.strokeWidth);
          caps.add(`${c.strokeLinecap}/${c.strokeLinejoin}`);
        }
        x0 = Math.min(x0, b.x - half);
        y0 = Math.min(y0, b.y - half);
        x1 = Math.max(x1, b.x + b.width + half);
        y1 = Math.max(y1, b.y + b.height + half);
      }
      return {
        name: svg.getAttribute('data-ours'),
        weight: svg.getAttribute('data-ours-weight'),
        box: [x0, y0, x1, y1],
        strokes: [...strokes],
        caps: [...caps],
      };
    }),
  );
  expect(glyphs.length, 'three glyphs in four weights').toBe(12);
  for (const g of glyphs) {
    const id = `${g.name} ${g.weight}`;
    for (const v of g.box) {
      expect(v, `${id} ink box ${g.box.join(', ')}`).toBeGreaterThanOrEqual(24);
      expect(v, `${id} ink box ${g.box.join(', ')}`).toBeLessThanOrEqual(232);
    }
    if (g.weight === 'regular' || g.weight === 'duotone') expect(g.strokes, id).toEqual(['16px']);
    if (g.weight === 'bold') expect(g.strokes, id).toEqual(['24px']);
    for (const c of g.caps) expect(c, `${id} caps/joins`).toBe('round/round');
  }
});

test('outline to fill: a tab and the saved toggle swap their glyph, not only their colour', async ({ page }) => {
  await open(page);
  const d = (sel: string) => page.locator(`${sel} svg path`).first().getAttribute('d');

  const saved = page.locator('[data-tab="saved"]');
  const browse = page.locator('[data-tab="browse"]');
  await expect(browse).toHaveAttribute('aria-selected', 'true');
  await expect(browse.locator('svg')).toHaveAttribute('data-weight', 'fill');
  await expect(saved.locator('svg')).toHaveAttribute('data-weight', 'regular');
  const before = await d('[data-tab="saved"]');
  await saved.click();
  await expect(saved).toHaveAttribute('aria-selected', 'true');
  await expect(browse).toHaveAttribute('aria-selected', 'false');
  await expect(saved.locator('svg')).toHaveAttribute('data-weight', 'fill');
  await expect(browse.locator('svg')).toHaveAttribute('data-weight', 'regular');
  expect(await d('[data-tab="saved"]'), 'the Saved glyph changed shape').not.toBe(before);

  const toggle = page.locator('[data-toggle="saved"]');
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  const rest = await d('[data-toggle="saved"]');
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await expect(toggle.locator('svg')).toHaveAttribute('data-weight', 'fill');
  await expect(page.getByText('Saved', { exact: true }).last()).toBeVisible();
  expect(await d('[data-toggle="saved"]')).not.toBe(rest);
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  await expect(toggle.locator('svg')).toHaveAttribute('data-weight', 'regular');
  expect(await d('[data-toggle="saved"]')).toBe(rest);
});

test('duotone: the back layer is marigold tag-9 at 0.45, the front the text colour', async ({ page }) => {
  await open(page);
  const tag9 = await page.evaluate(() => {
    const p = document.createElement('div');
    p.style.color = 'var(--color-tag-9)';
    document.body.append(p);
    const c = getComputedStyle(p).color;
    p.remove();
    return c;
  });
  for (const sel of ['[data-size-cell="xl"] svg', '[data-ours="LockerDoor"][data-ours-weight="duotone"]']) {
    const r = await page.locator(sel).evaluate((svg) => {
      const back = svg.querySelector('[opacity]')!;
      const front = Array.from(svg.querySelectorAll('path, rect')).find((e) => !e.closest('[opacity]'))!;
      const f = getComputedStyle(front);
      return {
        backFill: getComputedStyle(back).fill,
        backOpacity: getComputedStyle(back).opacity,
        front: f.stroke !== 'none' ? f.stroke : f.fill,
        color: getComputedStyle(svg).color,
      };
    });
    expect(r.backFill, `${sel} back layer`).toBe(tag9);
    expect(r.backOpacity).toBe('0.45');
    expect(r.front, `${sel} front`).toBe(r.color);
  }
});

test('every tone keeps 3:1 against paper-1, paper-2 and paper-3', async ({ page }) => {
  await open(page);
  const rows = await page.locator('[data-paper]').evaluateAll((papers) => {
    const lum = (c: string) => {
      const [r, g, b] = c.match(/[\d.]+/g)!.slice(0, 3).map((n) => {
        const v = parseFloat(n) / 255;
        return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    return papers.flatMap((p) => {
      const bg = lum(getComputedStyle(p).backgroundColor);
      return Array.from(p.querySelectorAll('[data-tone]')).map((i) => {
        const fg = lum(getComputedStyle(i).color);
        const [hi, lo] = fg > bg ? [fg, bg] : [bg, fg];
        return { paper: p.getAttribute('data-paper'), tone: i.getAttribute('data-tone'), ratio: (hi + 0.05) / (lo + 0.05) };
      });
    });
  });
  expect(rows.length).toBe(18);
  for (const r of rows) expect(r.ratio, `${r.tone} on ${r.paper}`).toBeGreaterThanOrEqual(3);
});

test('a11y: decorative icons are hidden, a labelled one is an img with its name', async ({ page }) => {
  await open(page);
  const deco = page.locator('[data-decorative] svg');
  await expect(deco).toHaveAttribute('aria-hidden', 'true');
  await expect(deco).toHaveAttribute('focusable', 'false');
  // The label beside it carries the meaning, so the icon adds nothing to the text read out.
  await expect(page.locator('[data-decorative]')).toHaveText('Photographed on drop-off');
  const labelled = page.getByRole('img', { name: 'Held for you' });
  await expect(labelled).toHaveCount(1);
  await expect(labelled).toHaveAttribute('data-labelled', 'true');
  // Every icon on the page is either hidden or named.
  const unnamed = await page.locator('main svg').evaluateAll((svgs) =>
    svgs.filter((s) => !s.closest('[aria-hidden="true"]') && s.getAttribute('aria-hidden') !== 'true' && !s.getAttribute('aria-label')).length,
  );
  expect(unnamed, 'svgs that are neither hidden nor named').toBe(0);
});

test('icon buttons: named, 44px, reached by Tab in order with a focus ring; disabled is skipped', async ({ page }) => {
  await open(page);
  const live = ['search', 'filter', 'sort', 'notifications', 'close'];
  for (const name of live) {
    const b = page.locator(`[data-live="${name}"]`);
    const box = (await b.boundingBox())!;
    expect(box.width, `${name} width`).toBeGreaterThanOrEqual(44);
    expect(box.height, `${name} height`).toBeGreaterThanOrEqual(44);
    await expect(b).toHaveAccessibleName(name[0].toUpperCase() + name.slice(1));
    await expect(b.locator('svg')).toHaveAttribute('aria-hidden', 'true');
  }
  await expect(page.locator('[data-live="notifications"]')).toBeDisabled();

  await page.locator('[data-toggle="saved"]').focus();
  const order: string[] = [];
  for (let i = 0; i < 4; i++) {
    await page.keyboard.press('Tab');
    order.push((await page.evaluate(() => document.activeElement?.getAttribute('data-live'))) ?? '?');
    const ring = await page.evaluate(() => {
      const c = getComputedStyle(document.activeElement!);
      return `${c.outlineStyle} ${c.outlineWidth}`;
    });
    expect(ring, `focus ring on ${order[i]}`).toBe('solid 2px');
  }
  expect(order, 'Tab order skips the state demos and the disabled button').toEqual(['search', 'filter', 'sort', 'close']);
});

test('additive: the scrapped icons still render', async ({ page }) => {
  await open(page);
  const legacy = await page.locator('[data-legacy] svg').evaluate((s) => ({
    w: s.getBoundingClientRect().width,
    paths: s.querySelectorAll('path').length,
  }));
  expect(legacy.w).toBeGreaterThan(0);
  expect(legacy.paths).toBeGreaterThan(0);
});

test('the layer is ONE template: admin carries the shop icon layer with the same values (rule 2a, 2026-11-08)', async ({ page }) => {
  // Was "admin does not define it" (2026-11-04: admin kept its own look). Superseded 2026-11-08 by CLAUDE.md §1 rule 2a: admin's
  // NEW pages are built from the template, so client/admin/styles/globals.css imports themes/shop-icon.css (e56cf6b). Admin's
  // existing pages use none of these names; the admin visual suite guards their pixels. What must hold now is that the layer
  // is the same one: admin's values equal the shop's, so the template cannot drift between apps.
  const read = async (url: string) => {
    await page.goto(`${url}/harness`, { waitUntil: 'load', timeout: 60_000 });
    return page.evaluate(() =>
      ['--spacing-icon-xs', '--spacing-icon-sm', '--spacing-icon-md', '--spacing-icon-lg', '--spacing-icon-xl'].map((n) =>
        getComputedStyle(document.documentElement).getPropertyValue(n).trim(),
      ),
    );
  };
  const shop = await read(SHOP_URL);
  expect(shop.every(Boolean), `the shop defines the icon layer: ${shop.join(', ')}`).toBe(true);
  expect(await read(ADMIN_URL), 'admin carries the same icon layer as the shop').toEqual(shop);
});
