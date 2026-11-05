import type { Page } from '@playwright/test';
import { db, expect, loginUI, test } from '../_works';

/**
 * sprites/empty-state-art works check (design/references/sprites/empty-state-art/NOTES.md). The live cell
 * (?live=empty) reads the signed-in user's saved items, purchases and notifications from the real API and draws
 * each art only when that list is empty. 1 a fresh BUYER: three empty states, each with its own art; 2 after a
 * real save (POST /api/wishlist/:id, the DB row), saved shows its count and no art, the others stay empty;
 * 3 offline: the offline art and state, not empty lists; Try again recovers; 4 every art is its own drawing in
 * its register, at its size; 5 StateBlock without art keeps the glyph circle.
 */

test.describe.configure({ mode: 'serial', timeout: 180_000 });

const LIVE = '/harness/sprites/empty-state-art?live=empty';
const list = (page: Page, id: string) => page.locator(`[data-live-list="${id}"]`);

async function openAs(page: Page, who: { email: string; password: string }) {
  await loginUI(page, who);
  await page.goto(LIVE, { waitUntil: 'load', timeout: 60_000 });
  await expect(page.locator('[data-live-empty]')).toBeVisible({ timeout: 30_000 });
  for (const id of ['saved', 'orders', 'notifications']) await expect(list(page, id)).not.toHaveAttribute('data-live-state', 'loading', { timeout: 30_000 });
}

test.describe('empty-state art', () => {
  test('a fresh buyer sees three empty states, each with its own art', async ({ page, buyer, api }) => {
    for (const [path, key] of [['/api/wishlist', 'items'], ['/api/orders/my/purchases', 'orders'], ['/api/notifications', 'notifications']] as const) {
      const body = await (await api.get(path, { headers: buyer.headers })).json();
      expect(body[key], path).toEqual([]);
    }
    await openAs(page, buyer);
    for (const [id, art] of [['saved', 'saved'], ['orders', 'orders'], ['notifications', 'notifications']]) {
      await expect(list(page, id)).toHaveAttribute('data-live-count', '0');
      await expect(list(page, id).locator(`[data-state-art] [data-empty-art="${art}"]`)).toBeVisible();
      await expect(list(page, id).locator('[data-state-block="empty"]')).toBeVisible();
    }
  });

  test('after a real save, saved shows its count and no art; the others stay empty', async ({ page, buyer, seller, world, api }) => {
    const item = await world.listItem(seller, { title: 'Empty-art fixture' });
    const saved = await api.post(`/api/wishlist/${item.id}`, { headers: buyer.headers });
    expect(saved.status()).toBeLessThan(300);
    expect(await db().wishlist.count({ where: { userId: buyer.id, itemId: item.id } })).toBe(1);

    await openAs(page, buyer);
    await expect(list(page, 'saved')).toHaveAttribute('data-live-count', '1');
    await expect(list(page, 'saved').locator('[data-empty-art]')).toHaveCount(0);
    await expect(list(page, 'saved')).toContainText('1 in saved');
    await expect(list(page, 'orders').locator('[data-empty-art="orders"]')).toBeVisible();
    await expect(list(page, 'notifications').locator('[data-empty-art="notifications"]')).toBeVisible();
  });

  test('offline shows the offline art, never an empty list; Try again recovers', async ({ page, buyer }) => {
    await loginUI(page, buyer);
    // the three lists' requests fail the way a lost connection does (a fetch TypeError)
    await page.route(/\/api\/(wishlist|orders\/my\/purchases|notifications)/, (r) => r.abort('internetdisconnected'));
    await page.goto(LIVE, { waitUntil: 'load', timeout: 60_000 });
    await expect(page.locator('[data-live-empty]')).toBeVisible({ timeout: 30_000 });
    for (const id of ['saved', 'orders', 'notifications']) {
      await expect(list(page, id)).toHaveAttribute('data-live-state', 'failed', { timeout: 30_000 });
      await expect(list(page, id).locator('[data-empty-art="offline"]')).toBeVisible();
      await expect(list(page, id).locator('[data-state-block="offline"]')).toBeVisible();
      await expect(list(page, id).locator('[data-state-block="empty"]')).toHaveCount(0);
    }
    await page.unrouteAll({ behavior: 'wait' });
    await list(page, 'saved').getByRole('button', { name: 'Try again' }).click();
    await expect(list(page, 'saved')).toHaveAttribute('data-live-count', '0', { timeout: 30_000 });
    await expect(list(page, 'saved').locator('[data-empty-art="saved"]')).toBeVisible();
  });

  test('every art is its own drawing, in its register, at its size; StateBlock without art keeps its glyph', async ({ page }) => {
    await page.goto('/harness/sprites/empty-state-art', { waitUntil: 'load', timeout: 60_000 });
    await page.locator('[data-frame="size-lg"] svg').waitFor();
    const arts = await page.locator('[data-frame^="art-"]').evaluateAll((els) =>
      els.map((e) => {
        const svg = e.querySelector('svg')!;
        const r = svg.getBoundingClientRect();
        return {
          name: e.getAttribute('data-frame')!.slice(4),
          register: svg.getAttribute('data-register'),
          accent: svg.querySelectorAll('[data-ink="accent"]').length,
          markup: svg.innerHTML,
          w: Math.round(r.width),
        };
      }),
    );
    expect(arts.map((a) => a.name)).toEqual(['saved', 'orders', 'listings', 'notifications', 'search', 'wallet', 'reviews', 'offline', 'error', 'not-found']);
    expect(new Set(arts.map((a) => a.markup)).size).toBe(10);
    for (const a of arts) {
      expect(a.w, a.name).toBe(160);
      expect(a.accent > 0, `${a.name} accent`).toBe(a.register === 'encourage');
    }
    for (const [s, px] of [['sm', 112], ['md', 160], ['lg', 224]] as const) {
      const b = (await page.locator(`[data-frame="size-${s}"] svg`).boundingBox())!;
      expect(Math.round(b.width), s).toBe(px);
    }
    // the gated StateBlock harness: no art slot, glyph circle as before
    await page.goto('/harness/components/state-block', { waitUntil: 'load', timeout: 60_000 });
    await expect(page.locator('.state-glyph').first()).toBeVisible({ timeout: 30_000 });
    await expect(page.locator('[data-state-art]')).toHaveCount(0);
    expect(await page.locator('.state-glyph').count()).toBeGreaterThan(0);
  });
});
