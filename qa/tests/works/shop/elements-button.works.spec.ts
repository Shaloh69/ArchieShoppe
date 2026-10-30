import type { Locator, Page } from '@playwright/test';
import { API_URL, db, expect, test } from '../_works';

/**
 * shop/elements/button works check (design/references/shop/elements/button/NOTES.md): the three
 * sizes, the radius and the label type; every variant's tokens and its contrast; the state layer
 * on hover and press and the bevelled drop; the ring by keyboard only; disabled and loading never
 * firing by mouse, Enter or Space, loading keeping its width, name and focus; the link navigating;
 * and the real one, a double-clicked top-up request through the real API that makes exactly one
 * request and exactly one row.
 */

const VARIANTS = ['primary', 'secondary', 'outline', 'ghost', 'danger'] as const;

// variant: [background token or null for none, text token, border token or null]
const TOKENS: Record<(typeof VARIANTS)[number], [string | null, string, string | null]> = {
  primary: ['--color-paper-12', '--color-on-paper', null],
  secondary: ['--color-paper-3', '--color-paper-12', null],
  outline: ['--color-paper-1', '--color-paper-12', '--color-paper-8'],
  ghost: [null, '--color-paper-12', null],
  danger: ['--color-critical-9', '--color-on-critical', null],
};

async function open(page: Page, query = '') {
  await page.goto(`/harness/elements/button${query}`, { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-harness-ready]').waitFor();
}

/** Any CSS colour to [r, g, b, a] through a canvas, so oklab, hex and rgb all compare alike. */
async function rgba(page: Page, colors: string[]): Promise<number[][]> {
  return page.evaluate((list) => {
    const ctx = document.createElement('canvas').getContext('2d')!;
    return list.map((c) => {
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = '#000';
      ctx.fillStyle = c;
      ctx.fillRect(0, 0, 1, 1);
      return Array.from(ctx.getImageData(0, 0, 1, 1).data);
    });
  }, colors);
}

function contrast(a: number[], b: number[]) {
  const lum = ([r, g, b]: number[]) =>
    [r, g, b]
      .map((v) => v / 255)
      .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
      .reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
  const [l1, l2] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}

const tokenValue = (page: Page, token: string) =>
  page.evaluate((t) => getComputedStyle(document.documentElement).getPropertyValue(t).trim(), token);

const layerOpacity = (el: Locator) => el.evaluate((n) => Number(getComputedStyle(n, '::before').opacity));

test('sizes: 36 / 44 / 52 px tall, 10 px radius, Figtree 600 at the body tokens', async ({ page }) => {
  await open(page);
  const want: Record<string, [number, string]> = { sm: [36, '--type-body-sm-size'], md: [44, '--type-body-size'], lg: [52, '--type-body-lg-size'] };
  for (const [size, [height, typeToken]] of Object.entries(want)) {
    const btn = page.locator(`[data-size-sample="${size}"]`);
    const box = (await btn.boundingBox())!;
    expect(box.height, `${size} height`).toBe(height);
    const s = await btn.evaluate((n) => {
      const c = getComputedStyle(n);
      return { radius: c.borderTopLeftRadius, family: c.fontFamily, weight: c.fontWeight, size: c.fontSize };
    });
    expect(s.radius, `${size} radius`).toBe('10px');
    expect(s.family, `${size} family`).toMatch(/Figtree/i);
    expect(s.weight, `${size} weight`).toBe('600');
    expect(s.size, `${size} label size`).toBe(await tokenValue(page, typeToken));
  }
});

test('every variant computes its tokens, label contrast >= 4.5:1, the outline edge >= 3:1 on paper-1 and paper-2', async ({ page }) => {
  await open(page);
  const [paper1, paper2] = await rgba(page, [await tokenValue(page, '--color-paper-1'), await tokenValue(page, '--color-paper-2')]);
  for (const variant of VARIANTS) {
    const [bgToken, textToken, borderToken] = TOKENS[variant];
    const c = await page.locator(`[data-rest="${variant}"]`).evaluate((n) => {
      const s = getComputedStyle(n);
      return { bg: s.backgroundColor, color: s.color, border: s.borderTopColor, borderWidth: s.borderTopWidth };
    });
    const [bg, color, border] = await rgba(page, [c.bg, c.color, c.border]);
    const [wantText] = await rgba(page, [await tokenValue(page, textToken)]);
    expect(color, `${variant} text`).toEqual(wantText);
    if (bgToken) {
      const [wantBg] = await rgba(page, [await tokenValue(page, bgToken)]);
      expect(bg, `${variant} background`).toEqual(wantBg);
    } else {
      expect(bg[3], `${variant} has no background`).toBe(0);
    }
    // A transparent button sits on the harness's raised paper-1 card.
    const ground = bgToken ? bg : paper1;
    expect(contrast(color, ground), `${variant} label contrast`).toBeGreaterThanOrEqual(4.5);
    if (borderToken) {
      const [wantBorder] = await rgba(page, [await tokenValue(page, borderToken)]);
      expect(border, `${variant} border`).toEqual(wantBorder);
      expect(c.borderWidth).toBe('1px');
      expect(contrast(border, paper1), 'outline edge on paper-1').toBeGreaterThanOrEqual(3);
      expect(contrast(border, paper2), 'outline edge on paper-2').toBeGreaterThanOrEqual(3);
    }
  }
});

test('hover lays an 8 % layer, press 14 % and a 1 px drop on the bevelled variants only', async ({ page }) => {
  await open(page);
  for (const variant of VARIANTS) {
    const btn = page.locator(`[data-rest="${variant}"]`);
    await page.mouse.move(0, 0);
    expect(await layerOpacity(btn), `${variant} at rest`).toBe(0);
    await btn.hover();
    expect(await layerOpacity(btn), `${variant} hover`).toBeCloseTo(0.08, 3);
    await page.mouse.down();
    expect(await layerOpacity(btn), `${variant} press`).toBeCloseTo(0.14, 3);
    const bevelled = variant === 'primary' || variant === 'danger';
    const drop = await btn.evaluate((n) => getComputedStyle(n).translate);
    expect(drop, `${variant} press drop`).toBe(bevelled ? '0px 1px' : 'none');
    const shadow = await btn.evaluate((n) => getComputedStyle(n).boxShadow);
    if (bevelled) expect(shadow, `${variant} bevel flattens to 1 px`).toContain('0px -1px 0px');
    await page.mouse.up();
  }
});

test('the ink ring shows by keyboard, not after a mouse click', async ({ page }) => {
  await open(page);
  const btn = page.locator('[data-rest="primary"]');
  await btn.click();
  expect(await btn.evaluate((n) => getComputedStyle(n).outlineStyle)).toBe('none');
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Tab');
  await expect(btn).toBeFocused();
  const ring = await btn.evaluate((n) => {
    const s = getComputedStyle(n);
    return { style: s.outlineStyle, width: s.outlineWidth, offset: s.outlineOffset, color: s.outlineColor };
  });
  expect(ring.style).toBe('solid');
  expect(ring.width).toBe('2px');
  expect(ring.offset).toBe('2px');
  const [ringColor, ink] = await rgba(page, [ring.color, await tokenValue(page, '--color-paper-12')]);
  expect(ringColor).toEqual(ink);
});

test('a live button fires on click, Enter and Space; disabled and loading never do', async ({ page }) => {
  await open(page);
  const live = page.locator('[data-press="live"]');
  await live.click();
  await live.focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Space');
  await expect(page.locator('[data-count="live"]')).toHaveText('3');

  const disabled = page.locator('[data-press="disabled"]');
  await expect(disabled).toBeDisabled();
  await disabled.click({ force: true });
  await expect(page.locator('[data-count="disabled"]')).toHaveText('0');

  const loading = page.locator('[data-press="loading"]');
  await loading.click({ force: true }); // aria-disabled: Playwright would otherwise wait for it
  await loading.focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Space');
  await expect(page.locator('[data-count="loading"]')).toHaveText('0');
  await expect(loading).toBeFocused(); // aria-disabled, so focus is not thrown to the page
});

test('loading keeps the exact width, aria-busy and the accessible name; disabled is not focusable', async ({ page }) => {
  await open(page);
  for (const variant of VARIANTS) {
    const rest = (await page.locator(`[data-cell="${variant}-rest"] button`).boundingBox())!;
    const cell = page.locator(`[data-cell="${variant}-loading"] button`);
    const loading = (await cell.boundingBox())!;
    expect(loading.width, `${variant} loading width`).toBe(rest.width);
    expect(loading.height, `${variant} loading height`).toBe(rest.height);
    await expect(cell).toHaveAttribute('aria-busy', 'true');
    await expect(cell).toHaveAttribute('aria-disabled', 'true');
    await expect(cell.locator('[data-spinner]')).toBeVisible();
    const name = await page.locator(`[data-cell="${variant}-rest"] button`).innerText();
    await expect(page.locator(`[data-cell="${variant}-loading"]`).getByRole('button', { name })).toHaveCount(1);
    await expect(page.locator(`[data-cell="${variant}-disabled"] button`)).toBeDisabled();
  }
});

test('ButtonLink is a real link and navigates', async ({ page }) => {
  await open(page);
  const link = page.locator('[data-link]');
  expect(await link.evaluate((n) => n.tagName)).toBe('A');
  await expect(link).toHaveAttribute('href', '/harness/theming/iconography');
  await link.click();
  await page.waitForURL('**/harness/theming/iconography');
  await page.locator('[data-harness-ready]').waitFor();
});

test('real: a double-clicked top-up request sends one request and makes one row', async ({ page, buyer }) => {
  // Sign in the way the app does: the API sets the refresh cookie, the page trades it for a token.
  const login = await page.request.post(`${API_URL}/api/auth/login`, { data: { email: buyer.email, password: buyer.password } });
  expect(login.status()).toBe(200);

  let sent = 0;
  let release!: () => void;
  const held = new Promise<void>((r) => (release = r));
  await page.route(
    (url) => url.href.startsWith(API_URL) && url.pathname === '/api/wallet/top-up',
    async (route) => {
      if (route.request().method() !== 'POST') return route.continue();
      sent++;
      await held;
      await route.continue();
    },
  );

  await open(page, '?live=topup');
  const button = page.locator('[data-live-button]');
  await expect(page.locator('[data-live-cell="ready"]')).toBeVisible({ timeout: 15_000 });
  await expect(button).toBeEnabled();

  await button.click();
  await expect(button).toHaveAttribute('aria-busy', 'true');
  // force: Playwright will not click an aria-disabled element and would wait until the app's own
  // 20 s request timeout frees the button; a person's second click lands at once.
  await button.click({ force: true });
  await button.press('Enter');
  expect(sent, 'requests while loading').toBe(1);
  await expect(button).toBeFocused();
  release();

  const reference = page.locator('[data-live-reference]');
  await expect(reference).toBeVisible({ timeout: 15_000 });
  const shown = await reference.getAttribute('data-live-reference');
  expect(sent, 'POST /api/wallet/top-up requests').toBe(1);

  const rows = await db().paymongoPayment.findMany({ where: { userId: buyer.id, paymentMethod: 'manual' } });
  expect(rows, 'top-up rows for the buyer').toHaveLength(1);
  expect(rows[0].status).toBe('pending');
  expect(Number(rows[0].amount)).toBe(100);
  expect(rows[0].checkoutSessionId).toBe(shown);
  await expect(button).not.toHaveAttribute('aria-busy', 'true');
});
