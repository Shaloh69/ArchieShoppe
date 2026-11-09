import { existsSync, readFileSync, unlinkSync } from 'node:fs';
import { join, resolve } from 'node:path';
import type { Page } from '@playwright/test';
import { expect, test, expectSameTemplateLayer } from '../_works';

/**
 * theming/imagery works check (design/references/theming/imagery/NOTES.md): a real photo
 * uploaded through the real API lands in the frame untouched; a real item without a photo gets its
 * category plate; a broken link and a held request end in the right states without layout shift;
 * contain shows the whole photo; the tokens and frames measure their ratios; captions and glyphs
 * keep their contrast; the spot inks keep to their registers; reduced motion drops the fade; the
 * layer is shop-only.
 */

const ADMIN_URL = process.env.ADMIN_URL ?? 'http://localhost:3002';
const REPO = resolve(__dirname, '../../../..');
const UPLOAD = join(REPO, 'qa/fixtures/imagery/upload-3x4.jpg');
// server/src/config/env.ts MEDIA_DIR default; the local API stores /media/items/<file> here.
const MEDIA_DIR = join(REPO, 'server/uploads');

async function open(page: Page, query = '', waitUntil: 'load' | 'domcontentloaded' = 'load') {
  await page.goto(`/harness/theming/imagery${query}`, { waitUntil, timeout: 60_000 });
  await page.locator('[data-harness-ready]').waitFor();
}

/** Width / height of an element's box. */
async function ratioOf(page: Page, selector: string) {
  const box = (await page.locator(selector).first().boundingBox())!;
  return box.width / box.height;
}

test('tokens compute, and every frame measures its ratio', async ({ page }) => {
  await open(page);
  const tokens = await page.evaluate(() => {
    const s = getComputedStyle(document.documentElement);
    return ['--aspect-item', '--aspect-thumb', '--aspect-capture', '--spacing-spot-sm', '--spacing-spot-md', '--spacing-spot-lg'].map((t) =>
      s.getPropertyValue(t).trim(),
    );
  });
  expect(tokens).toEqual(['3 / 4', '1 / 1', '4 / 3', '112px', '160px', '224px']);

  expect(await ratioOf(page, '[data-ratio-frame="aspect-item"]')).toBeCloseTo(3 / 4, 2);
  expect(await ratioOf(page, '[data-ratio-frame="aspect-thumb"]')).toBeCloseTo(1, 2);
  expect(await ratioOf(page, '[data-ratio-frame="aspect-capture"]')).toBeCloseTo(4 / 3, 2);
  // Real photos of every shape still sit in a 3:4 frame; the thumbs are square.
  for (const cell of await page.locator('[data-fit-cell] [data-photo-state]').all()) {
    const b = (await cell.boundingBox())!;
    expect(b.width / b.height).toBeCloseTo(3 / 4, 2);
  }
  for (const cell of await page.locator('[data-thumb-row] [data-photo-state]').all()) {
    const b = (await cell.boundingBox())!;
    expect(b.width).toBe(56);
    expect(b.height).toBe(56);
  }
  const print = (await page.locator('[data-capture-print] img').boundingBox())!;
  expect(print.width / print.height).toBeCloseTo(4 / 3, 2);
  for (const [size, px] of [['sm', 112], ['md', 160], ['lg', 224]] as const) {
    const spot = (await page.locator(`[data-register-row="clarify"] svg.size-spot-${size}`).boundingBox())!;
    expect(spot.width, `spot-${size}`).toBe(px);
  }
});

test('a real photo, uploaded through the API, renders in the frame untouched', async ({ page, api, seller, world }) => {
  const title = `Works imagery jacket ${Date.now()}`;
  const item = await world.listItem(seller, {
    title,
    category: 'Clothing',
    image: { name: 'jacket.jpg', mimeType: 'image/jpeg', buffer: readFileSync(UPLOAD) },
  });
  try {
    const got = (await (await api.get(`/api/items/${item.id}`)).json()).item;
    expect(got.imageUrl).toMatch(/^\/media\/items\/[0-9a-f]{24}\.jpg$/);

    await open(page, `?item=${item.id}`);
    const frame = page.locator(`[data-live-item="${item.id}"] [data-photo-state]`);
    await expect(frame).toHaveAttribute('data-photo-state', 'loaded', { timeout: 15_000 });
    const img = frame.locator('img');
    await expect(img).toHaveAttribute('alt', title);
    const seen = await img.evaluate((i: HTMLImageElement) => {
      const s = getComputedStyle(i);
      return { nw: i.naturalWidth, nh: i.naturalHeight, fit: s.objectFit, filter: s.filter, mix: s.mixBlendMode, src: i.currentSrc };
    });
    // Same-origin through the shop's /media proxy, never cross-origin from the API (CORP same-origin).
    expect(seen.src).toBe(`${new URL(page.url()).origin}${got.imageUrl}`);
    expect([seen.nw, seen.nh]).toEqual([1200, 1600]);
    expect(seen.fit).toBe('cover');
    expect(seen.filter, 'a seller photo is never filtered').toBe('none');
    expect(seen.mix).toBe('normal');
    const b = (await frame.boundingBox())!;
    expect(b.width / b.height).toBeCloseTo(3 / 4, 2);
  } finally {
    const file = join(MEDIA_DIR, String(item.imageUrl ?? '').replace(/^\/media\//, ''));
    if (item.imageUrl && file.startsWith(join(MEDIA_DIR, 'items')) && existsSync(file)) unlinkSync(file);
  }
});

test('a real item without a photo gets its category plate and a name', async ({ page, seller, world }) => {
  const title = `Works imagery sneakers ${Date.now()}`;
  const item = await world.listItem(seller, { title, category: 'Shoes' });
  expect(item.imageUrl ?? null).toBeNull();

  await open(page, `?item=${item.id}`);
  const frame = page.locator(`[data-live-item="${item.id}"] [data-photo-state]`);
  await expect(frame).toHaveAttribute('data-photo-state', 'none');
  await expect(frame).toHaveAttribute('role', 'img');
  await expect(frame).toHaveAccessibleName(`${title}, no photo yet`);
  await expect(frame.locator('img')).toHaveCount(0);
  await expect(frame.locator('svg')).toHaveAttribute('data-icon', 'shoes');
  await expect(frame.locator('[data-photo-caption]')).toHaveText('No photo yet');
});

test('a broken link ends in "Photo unavailable", with no broken-image icon', async ({ page, request }) => {
  // A /media link to a file the API does not have, through the shop's own /media proxy.
  expect((await request.get(`/media/items/${'0'.repeat(24)}.jpg`)).status()).toBe(404);
  await open(page);
  const frame = page.locator('[data-cell="broken"] [data-photo-state]');
  await expect(frame).toHaveAttribute('data-photo-state', 'broken');
  await expect(frame.locator('img')).toHaveCount(0);
  await expect(frame.locator('[data-photo-caption]')).toHaveText('Photo unavailable');
  await expect(frame).toHaveAccessibleName('Denim jacket, photo unavailable');
});

test('loading holds the final frame, then the photo arrives without a layout shift', async ({ page }) => {
  let release!: () => void;
  const held = new Promise<void>((r) => (release = r));
  await page.route('**/harness/imagery/jacket-3x4.jpg', async (route) => {
    await held;
    await route.continue();
  });
  // Not 'load': the load event waits for the very image being held.
  await open(page, '', 'domcontentloaded');
  const frame = page.locator('[data-cell="loaded"] [data-photo-state]');
  await expect(frame).toHaveAttribute('data-photo-state', 'loading');
  await expect(frame).toHaveAttribute('aria-busy', 'true');
  await expect(frame.locator('img')).toHaveCSS('opacity', '0');
  const before = (await frame.boundingBox())!;
  expect(before.width / before.height).toBeCloseTo(3 / 4, 2);

  release();
  await expect(frame).toHaveAttribute('data-photo-state', 'loaded');
  await expect(frame).not.toHaveAttribute('aria-busy', /.*/);
  const after = (await frame.boundingBox())!;
  expect(after).toEqual(before);
});

test('contain shows the whole photo; cover fills the frame', async ({ page }) => {
  await open(page);
  // The drawn image box from object-fit and the natural size, against the frame.
  const rows = await page.locator('[data-fit-cell] img').evaluateAll((imgs) =>
    (imgs as HTMLImageElement[]).map((i) => {
      const f = i.getBoundingClientRect();
      const fit = getComputedStyle(i).objectFit;
      const scale = (fit === 'contain' ? Math.min : Math.max)(f.width / i.naturalWidth, f.height / i.naturalHeight);
      return { cell: i.closest('[data-fit-cell]')!.getAttribute('data-fit-cell')!, fit, w: i.naturalWidth * scale, h: i.naturalHeight * scale, fw: f.width, fh: f.height };
    }),
  );
  expect(rows).toHaveLength(8);
  for (const r of rows) {
    if (r.fit === 'contain') {
      expect(r.w, r.cell).toBeLessThanOrEqual(r.fw + 0.5);
      expect(r.h, r.cell).toBeLessThanOrEqual(r.fh + 0.5);
    } else {
      expect(r.fit, r.cell).toBe('cover');
      expect(r.w, r.cell).toBeGreaterThanOrEqual(r.fw - 0.5);
      expect(r.h, r.cell).toBeGreaterThanOrEqual(r.fh - 0.5);
    }
  }
});

test('the hairline is an overlay over a loaded photo, and only when asked for', async ({ page }) => {
  await open(page);
  const on = page.locator('[data-hairline-cell="bg-paper-1-on"] [data-photo-state]');
  const off = page.locator('[data-hairline-cell="bg-paper-1-off"] [data-photo-state]');
  await expect(on).toHaveAttribute('data-photo-state', 'loaded');
  const shadow = await on.evaluate((el) => {
    const a = getComputedStyle(el, '::after');
    return { shadow: a.boxShadow, events: a.pointerEvents };
  });
  expect(shadow.shadow).toMatch(/inset/);
  expect(shadow.events).toBe('none');
  expect(await off.evaluate((el) => getComputedStyle(el, '::after').content)).toBe('none');
});

test('captions keep 4.5:1 and the fallback glyph 3:1 on the plate', async ({ page }) => {
  await open(page);
  // A "broken" frame exists only once its image has failed to load; count after they have all settled (2026-11-09: 7 of 8).
  await expect.poll(() => page.locator('[data-photo-state="none"], [data-photo-state="broken"]').count(), { timeout: 30_000 }).toBeGreaterThanOrEqual(8);
  const rows = await page.locator('[data-photo-state="none"], [data-photo-state="broken"]').evaluateAll((frames) => {
    const lum = (c: string) => {
      const [r, g, b] = c.match(/[\d.]+/g)!.slice(0, 3).map((n) => {
        const v = parseFloat(n) / 255;
        return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const ratio = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    return frames.map((f) => {
      const bg = lum(getComputedStyle(f).backgroundColor);
      const cap = f.querySelector('[data-photo-caption]');
      const glyph = f.querySelector('svg')!;
      return {
        caption: cap ? ratio(lum(getComputedStyle(cap).color), bg) : null,
        glyph: ratio(lum(getComputedStyle(glyph).color), bg),
      };
    });
  });
  expect(rows.length).toBeGreaterThanOrEqual(8);
  for (const r of rows) {
    if (r.caption !== null) expect(r.caption).toBeGreaterThanOrEqual(4.5);
    expect(r.glyph).toBeGreaterThanOrEqual(3);
  }
});

test('spot inks keep to their registers; the line is 3 units with round caps', async ({ page }) => {
  await open(page);
  const inks = await page.evaluate(() => {
    const probe = document.createElement('div');
    document.body.append(probe);
    const colour = (v: string) => {
      probe.style.color = `var(${v})`;
      return getComputedStyle(probe).color;
    };
    const accent = colour('--color-tag-9');
    const cheer = colour('--color-positive-9');
    probe.remove();
    const spots = Array.from(document.querySelectorAll('[data-register-row] svg[data-spot]'));
    return spots.map((s) => {
      const fills = Array.from(s.querySelectorAll('[data-ink]:not([data-ink="line"])')).map((e) => getComputedStyle(e).fill);
      const line = s.querySelector('[data-ink="line"]')!;
      const ls = getComputedStyle(line);
      return {
        register: s.getAttribute('data-register'),
        accent: fills.includes(accent),
        cheer: fills.includes(cheer),
        stroke: line.getAttribute('stroke-width'),
        cap: ls.strokeLinecap,
        join: ls.strokeLinejoin,
        hidden: s.getAttribute('aria-hidden'),
      };
    });
  });
  expect(inks).toHaveLength(9);
  for (const s of inks) {
    expect(s.stroke).toBe('3');
    expect(s.cap).toBe('round');
    expect(s.join).toBe('round');
    expect(s.hidden).toBe('true');
    if (s.register === 'clarify') expect([s.accent, s.cheer], 'clarify: paper inks only').toEqual([false, false]);
    if (s.register === 'encourage') expect([s.accent, s.cheer]).toEqual([true, false]);
    if (s.register === 'celebrate') expect([s.accent, s.cheer]).toEqual([true, true]);
  }
});

test('the drop-off print says what it is and never "verified"', async ({ page }) => {
  await open(page);
  const print = page.locator('[data-capture-print]');
  await expect(print.locator('figcaption')).toContainText('Photographed on drop-off');
  await expect(print.locator('time')).toHaveAttribute('datetime', '2026-10-28T01:14:00.000Z');
  await expect(print.locator('time')).toHaveText('Oct 28, 2026');
  expect(await print.innerText()).not.toMatch(/verif/i);
  expect(await print.locator('img').evaluate((i: HTMLImageElement) => i.naturalWidth)).toBe(1280);
});

test('the photo fades in over 240 ms, and appears at once under reduced motion', async ({ page }) => {
  await open(page);
  const img = page.locator('[data-cell="loaded"] img');
  // The shop runs in QA mode (transition: none); take the flag off to read the real motion.
  await page.evaluate(() => document.documentElement.removeAttribute('data-qa-mode'));
  expect(await img.evaluate((i) => getComputedStyle(i).transitionDuration)).toBe('0.24s');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const reduced = await img.evaluate((i) => parseFloat(getComputedStyle(i).transitionDuration));
  expect(reduced).toBeLessThan(0.001);
});

test('the layer is ONE template: admin carries the shop imagery layer with the same values (rule 2a, 2026-11-08)', async ({ page }) => {
  // Was "admin does not define it" (2026-11-04); superseded by rule 2a (2026-11-08): see expectSameTemplateLayer in _works.ts.
  await expectSameTemplateLayer(page, ['--aspect-item']);
});
