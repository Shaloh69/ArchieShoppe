import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, test } from '../_works';

/**
 * theming/palette works check (design/references/theming/palette/NOTES.md):
 * the generator's own AA gate passes, the running shop really serves every token at its
 * generated value, the promised pairs pass AA again when measured from computed colours in
 * the browser, and the layer is shop-only. (The live pages being unchanged is the gate's
 * suite step: the old visual-shop project.)
 */

const REPO = resolve(__dirname, '../../../..');
const TOKENS = JSON.parse(readFileSync(resolve(REPO, 'packages/design-system/themes/shop.tokens.json'), 'utf8'));
const ADMIN_URL = process.env.ADMIN_URL ?? 'http://localhost:3002';

const hex = (rgb: string) => {
  const m = rgb.match(/\d+(\.\d+)?/g)!.slice(0, 3).map(Number);
  return '#' + m.map((c) => Math.round(c).toString(16).padStart(2, '0')).join('');
};

/** Tailwind's CSS minifier writes #ffffff as #fff: the same colour, so compare long form. */
const longHex = (h: string) => (/^#[0-9a-f]{3}$/i.test(h) ? '#' + [...h.slice(1)].map((c) => c + c).join('') : h).toLowerCase();

function ratio(a: string, b: string) {
  const lum = (h: string) => {
    const [r, g, bl] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [lo, hi] = [lum(a), lum(b)].sort((x, y) => x - y);
  return (hi + 0.05) / (lo + 0.05);
}

test('the generator passes its own WCAG AA gate for the emitted set', () => {
  const out = execFileSync('python', ['packages/design-system/themes/build_shop_palette.py', '--check'], { cwd: REPO, encoding: 'utf8' });
  expect(out).toContain('PASSED: every pair meets WCAG AA.');
  // The committed CSS is what the generator emits now (nobody hand-edited it).
  const css = readFileSync(resolve(REPO, 'packages/design-system/themes/shop.css'), 'utf8');
  for (const [name, steps] of Object.entries<Record<string, string>>(TOKENS.scales)) {
    for (const [step, value] of Object.entries(steps)) expect(css).toContain(`--color-${name}-${step}: ${value};`);
  }
});

test('the shop serves every token at its generated value', async ({ page }) => {
  await page.goto('/harness/theming/palette', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-harness-ready]').waitFor();

  const swatches = await page.locator('[data-token]').evaluateAll((els) =>
    els.map((el) => ({
      token: el.getAttribute('data-token')!,
      expected: el.getAttribute('data-expected')!,
      bg: getComputedStyle(el).backgroundColor,
      color: getComputedStyle(el).color,
      variable: getComputedStyle(document.documentElement).getPropertyValue(`--color-${el.getAttribute('data-token')}`).trim(),
    })),
  );
  const steps = Object.values<Record<string, string>>(TOKENS.scales).reduce((n, s) => n + Object.keys(s).length, 0);
  expect(swatches.length, 'one swatch per step plus one on-* sample per scale').toBe(steps + Object.keys(TOKENS.on).length);

  for (const s of swatches) {
    expect(longHex(s.variable), `--color-${s.token} is defined in the running shop`).toBe(s.expected);
    const painted = s.token.startsWith('on-') ? hex(s.color) : hex(s.bg);
    expect(painted, `${s.token} paints its generated value`).toBe(s.expected);
  }
});

test('every promised pair passes AA, measured from computed colours', async ({ page }) => {
  await page.goto('/harness/theming/palette', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-harness-ready]').waitFor();

  const pairs = await page.locator('[data-pair]').evaluateAll((els) =>
    els.map((el) => {
      const [fg, bg, min] = el.getAttribute('data-pair')!.split('|');
      const fgEl = el.querySelector('[data-pair-fg]') as HTMLElement;
      const cs = getComputedStyle(fgEl);
      // Text pairs paint the fg as text colour; boundary pairs as the sample box's border.
      const fgColor = Number(min) === 3 ? cs.borderTopColor : cs.color;
      return { fg, bg, min: Number(min), fgColor, bgColor: getComputedStyle(el).backgroundColor };
    }),
  );
  expect(pairs.length).toBe(TOKENS.pairs.length);
  for (const p of pairs) {
    const r = ratio(hex(p.fgColor), hex(p.bgColor));
    expect(r, `${p.fg} on ${p.bg}: ${r.toFixed(2)}`).toBeGreaterThanOrEqual(p.min);
  }
});

test('the palette is the shop template: admin does not define it (the kiosk shares it since 2026-11-04)', async ({ page }) => {
  // Admin only: since 2026-11-04 the kiosk uses the shop's tokens on purpose (one overall template), admin keeps its own look.
  for (const url of [ADMIN_URL]) {
    await page.goto(`${url}/harness`, { waitUntil: 'load', timeout: 60_000 });
    const value = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--color-tag-9').trim());
    expect(value, `${url} must not carry the shop palette`).toBe('');
  }
});
