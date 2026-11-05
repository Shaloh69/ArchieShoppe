import type { Page, Route } from '@playwright/test';
import { expect, test } from '../_works';

/**
 * loading/skeletons works check (design/references/loading/skeletons/NOTES.md). The live cell (?live=grid[&search=])
 * loads the real browse list (GET /api/items?limit=8) through the skeleton. 1 while held: 8 skeleton cards in a group
 * with role=status, aria-busy and its label, the heading already real; 2 answered: no skeleton left, exactly the items
 * the API returned, the first card in the box its skeleton held (no layout shift); 3 an empty answer shows the filtered
 * state and an error the error state, no skeleton left; 4 one shimmer animation for the group, none under reduced motion.
 */

test.describe.configure({ mode: 'serial', timeout: 120_000 });

const ITEMS = /\/api\/items\?/;
const box = (page: Page, sel: string) => page.locator(sel).first().boundingBox();

async function openHeld(page: Page, search = '') {
  const held: Route[] = [];
  await page.route(ITEMS, (r) => {
    held.push(r);
  });
  await page.goto(`/harness/loading/skeletons?live=grid${search ? `&search=${search}` : ''}`, { waitUntil: 'load', timeout: 60_000 });
  await expect(page.locator('[data-live-skeleton]')).toBeVisible({ timeout: 30_000 });
  await expect.poll(() => held.length, { timeout: 10_000 }).toBeGreaterThan(0);
  return async (fulfil?: (r: Route) => Promise<void>) => {
    for (const r of held) await (fulfil ? fulfil(r) : r.continue()).catch(() => {});
    await page.unroute(ITEMS);
  };
}

test.describe('skeletons', () => {
  test('held: 8 skeleton cards in a busy status group; answered: the real items in the same boxes', async ({ page, api }) => {
    const { items } = await (await api.get('/api/items?limit=8')).json();
    const release = await openHeld(page);
    const group = page.locator('[data-live-skeleton]');
    await expect(group).toHaveAttribute('role', 'status');
    await expect(group).toHaveAttribute('aria-busy', 'true');
    await expect(group).toHaveAttribute('aria-label', 'Loading items');
    await expect(group.locator('[data-card-skeleton]')).toHaveCount(8);
    await expect(page.getByRole('heading', { name: 'Browse' })).toBeVisible(); // the page frame is real

    const skelCard = (await box(page, '[data-card-skeleton]'))!;
    const skelPhoto = (await box(page, '[data-card-skeleton] .item-card-photo'))!;
    await release();

    await expect(page.locator('[data-live-skeleton]')).toHaveCount(0, { timeout: 10_000 });
    if (items.length === 0) {
      await expect(page.locator('[data-state-block="filtered"]')).toBeVisible();
      return;
    }
    await expect(page.locator('[data-live-cards]')).toHaveAttribute('data-live-cards', String(items.length));
    const realCard = (await box(page, '[data-live-cards] .item-card'))!;
    const realPhoto = (await box(page, '[data-live-cards] .item-card-photo'))!;
    expect(Math.abs(realCard.x - skelCard.x)).toBeLessThanOrEqual(1);
    expect(Math.abs(realCard.y - skelCard.y)).toBeLessThanOrEqual(1);
    expect(Math.abs(realCard.width - skelCard.width)).toBeLessThanOrEqual(1);
    expect(Math.abs(realPhoto.height - skelPhoto.height)).toBeLessThanOrEqual(1);
  });

  test('an empty answer shows the filtered state; an error shows the error state; no skeleton left', async ({ page }) => {
    const release = await openHeld(page, 'zzzz-no-such-item-qq');
    await release();
    await expect(page.locator('[data-live-skeleton]')).toHaveCount(0, { timeout: 10_000 });
    await expect(page.locator('[data-state-block="filtered"]')).toBeVisible();
    await expect(page.locator('[data-live-count]')).toHaveAttribute('data-live-count', '0');

    const release2 = await openHeld(page);
    await release2((r) => r.fulfill({ status: 500, json: { message: 'Internal server error' } }));
    await expect(page.locator('[data-live-skeleton]')).toHaveCount(0, { timeout: 10_000 });
    await expect(page.locator('[data-state-block="error"]')).toBeVisible();
    await expect(page.locator('[data-state-block="empty"], [data-state-block="filtered"]')).toHaveCount(0);
  });

  test('one shimmer for the group, in step across its bones; none under reduced motion', async ({ page }) => {
    const release = await openHeld(page);
    await page.evaluate(() => document.documentElement.removeAttribute('data-qa-mode'));
    const group = page.locator('[data-live-skeleton]');
    await expect.poll(() => group.evaluate((g) => g.getAnimations().filter((a) => (a as CSSAnimation).animationName === 'skeleton-sweep' && a.playState === 'running').length)).toBe(1);
    // every bone reads the same position at the same moment (one sweep, not one per bone)
    const bones = page.locator('[data-live-skeleton] :is(.bone, .item-card-bone)');
    expect(await bones.count()).toBeGreaterThanOrEqual(32); // 8 cards x photo + 3 lines
    const positions = await bones.evaluateAll((els) => [...new Set(els.map((e) => getComputedStyle(e).backgroundPositionX))]);
    expect(positions.length).toBe(1);
    const later = await page.waitForTimeout(300).then(() => bones.first().evaluate((e) => getComputedStyle(e).backgroundPositionX));
    expect(later).not.toBe(positions[0]); // it moves
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect.poll(() => group.evaluate((g) => g.getAnimations().length)).toBe(0);
    await release();
  });
});
