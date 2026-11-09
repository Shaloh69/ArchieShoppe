import type { Page } from '@playwright/test';
import { expect, test } from '../_works';

/**
 * sprites/icon-set works check (design/references/sprites/icon-set/NOTES.md). No backend. 1 the set is whole:
 * every meaning once, each drawn in every weight; 2 no two meanings share a glyph; 3 search narrows by name or
 * use, no match shows the filtered state, Clear restores; 4 the weight switch redraws every cell; 5 copy puts
 * the call on the clipboard and toasts; 6 the gated iconography harness still draws exactly its 40 + 3 glyphs.
 */

test.describe.configure({ mode: 'serial', timeout: 120_000 });

async function openLive(page: Page) {
  await page.goto('/harness/sprites/icon-set?live=icons', { waitUntil: 'load', timeout: 60_000 });
  await expect(page.locator('[data-live-icons]')).toBeVisible({ timeout: 30_000 });
}
const cells = (page: Page) => page.locator('[data-live-icons] [data-icon-cell]');
const names = (page: Page) => cells(page).evaluateAll((els) => els.map((e) => e.getAttribute('data-icon-cell')!));
const search = (page: Page) => page.locator('[data-live-icons] input[type="search"], [data-live-icons] input').first();

test.describe('icon set', () => {
  test('every meaning once, drawn in every weight, no glyph shared', async ({ page }) => {
    await openLive(page);
    const all = await names(page);
    expect(all.length).toBe(64);
    expect(new Set(all).size).toBe(all.length); // each meaning once
    await expect(page.locator('[data-icon-count]')).toHaveAttribute('data-icon-count', '64');

    for (const view of ['regular', 'bold', 'fill', 'duotone']) {
      await page.locator(`[data-weight-switch] input[value="${view}"]`).check({ force: true });
      await expect(page.locator('[data-catalogue="live"]')).toHaveAttribute('data-view', view);
      const drawn = await cells(page).evaluateAll((els) =>
        els.map((e) => {
          const svg = e.querySelector('svg')!;
          return { name: e.getAttribute('data-icon-cell'), weight: svg.getAttribute('data-weight'), paths: svg.querySelectorAll('path, rect, circle, line, polyline, polygon, ellipse').length, markup: svg.innerHTML };
        }),
      );
      for (const d of drawn) {
        expect(d.paths, `${d.name} ${view}`).toBeGreaterThan(0);
        expect(d.weight, `${d.name}`).toBe(view);
      }
      if (view === 'regular') {
        const seen = new Map<string, string>();
        for (const d of drawn) {
          expect(seen.get(d.markup), `${d.name} draws the same glyph as ${seen.get(d.markup)}`).toBeUndefined();
          seen.set(d.markup, d.name!);
        }
      }
    }
  });

  test('search narrows by name or use; no match shows the filtered state; Clear restores', async ({ page }) => {
    await openLive(page);
    await search(page).fill('pass');
    const pass = await names(page);
    expect(pass).toEqual(expect.arrayContaining(['show', 'hide', 'password']));
    expect(pass).not.toContain('wallet');
    await expect(page.locator('[data-icon-count]')).toHaveAttribute('data-icon-count', String(pass.length));
    await expect(page.locator('[data-icon-count]')).toContainText(`${pass.length} of 66 meanings match`);

    await search(page).fill('plan');
    expect(await names(page)).toEqual(['calendar']);
    await search(page).fill('locker slot');
    expect(await names(page)).toEqual(['locker']);

    await search(page).fill('zebra');
    await expect(cells(page)).toHaveCount(0);
    await expect(page.locator('[data-icon-empty]')).toContainText('Nothing matches');
    await page.locator('[data-icon-empty]').getByRole('button', { name: 'Clear' }).click();
    await expect(search(page)).toHaveValue('');
    await expect(cells(page)).toHaveCount(64);
  });

  test('copy puts the call on the clipboard and toasts', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await openLive(page);
    await page.locator('[data-copy="calendar"]').click();
    await expect(page.getByText('Copied', { exact: true })).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('<Icon name="calendar" />');
    // keyboard too
    await page.locator('[data-copy="qr"]').focus();
    await page.keyboard.press('Enter');
    await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe('<Icon name="qr" />');
  });

  test('a blocked clipboard says so', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.reject(new Error('blocked')) } });
    });
    await openLive(page);
    await page.locator('[data-copy="home"]').click();
    await expect(page.getByText('Could not copy', { exact: true })).toBeVisible();
  });

  test('the gated iconography map is unchanged', async ({ page }) => {
    await page.goto('/harness/theming/iconography', { waitUntil: 'load', timeout: 60_000 });
    await page.locator('[data-harness-ready]').waitFor();
    // its "One meaning, one glyph" frame draws map.ts only: 42 meanings
    const mapSection = page.locator('section[aria-labelledby="map"]');
    await expect(mapSection.locator('svg[data-icon]')).toHaveCount(42); // 40 + chat, report (E7.2, 079ddc5; theming/iconography re-gated 2026-11-09)
    await expect(mapSection.locator('svg[data-icon="home"]')).toHaveCount(0);
  });
});
