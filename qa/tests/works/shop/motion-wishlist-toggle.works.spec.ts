import type { Page } from '@playwright/test';
import { db, expect, loginUI, test } from '../_works';

/**
 * motion/wishlist-toggle works check (design/references/motion/wishlist-toggle/NOTES.md). The live cell
 * (?live=item&item=<id>) is the real ItemCard for a real listed item, its heart toggling the signed-in buyer's wishlist.
 * 1 save: one POST, the DB row, ws-pop + ws-burst + ws-dots run once; 2 unsave: the row gone, only ws-unpop; 3 a failed
 * save: state kept, no animation, the error toast; 4 an already saved item draws with no animation; 5 reduced motion:
 * nothing animates, the state still changes.
 */

test.describe.configure({ mode: 'serial', timeout: 180_000 });

async function motionOn(page: Page) {
  await page.addInitScript(() => {
    const strip = () => document.documentElement?.removeAttribute('data-qa-mode');
    new MutationObserver(strip).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-qa-mode'] });
    strip();
  });
}
const heart = (page: Page) => page.locator('[data-live-item] button[data-card-save]');
const anims = (page: Page) =>
  // running or about to run: a finished animation with fill "both" stays listed, so it is filtered out
  heart(page).evaluate((b) =>
    b
      .getAnimations({ subtree: true })
      .filter((a) => a.playState !== 'finished')
      .map((a) => (a as CSSAnimation).animationName)
      .sort(),
  );

async function open(page: Page, id: string) {
  await page.goto(`/harness/motion/wishlist-toggle?live=item&item=${id}`, { waitUntil: 'load', timeout: 60_000 });
  await expect(heart(page)).toBeVisible({ timeout: 30_000 });
}

test.describe('wishlist toggle', () => {
  test('save then unsave: the real rows, and the motion for each', async ({ page, buyer, seller, world }) => {
    const item = await world.listItem(seller, { title: 'Wishlist motion fixture' });
    await loginUI(page, buyer);
    await motionOn(page);
    await open(page, item.id);
    expect(await anims(page)).toEqual([]); // first draw: nothing

    await heart(page).click();
    await expect(heart(page)).toHaveAttribute('aria-pressed', 'true', { timeout: 10_000 });
    expect(await anims(page)).toEqual(['ws-burst', 'ws-dots', 'ws-pop']);
    expect(await db().wishlist.count({ where: { userId: buyer.id, itemId: item.id } })).toBe(1);
    await page.waitForTimeout(700);
    expect(await anims(page)).toEqual([]); // ran once, finished

    await heart(page).click();
    await expect(heart(page)).toHaveAttribute('aria-pressed', 'false', { timeout: 10_000 });
    expect(await anims(page)).toEqual(['ws-unpop']);
    expect(await db().wishlist.count({ where: { userId: buyer.id, itemId: item.id } })).toBe(0);

    // 4 an already saved item draws with no animation
    await heart(page).click();
    await expect(heart(page)).toHaveAttribute('aria-pressed', 'true', { timeout: 10_000 });
    await page.reload({ waitUntil: 'load' });
    await expect(heart(page)).toHaveAttribute('aria-pressed', 'true', { timeout: 30_000 });
    expect(await anims(page)).toEqual([]);
  });

  test('a failed save keeps the state, plays nothing, says so', async ({ page, buyer, seller, world }) => {
    const item = await world.listItem(seller, { title: 'Wishlist fail fixture' });
    await loginUI(page, buyer);
    await motionOn(page);
    await open(page, item.id);
    await page.route(/\/api\/wishlist\//, (r) => r.fulfill({ status: 500, json: { message: 'Internal server error' } }));
    await heart(page).click();
    await expect(page.getByText("Couldn't save", { exact: true })).toBeVisible({ timeout: 10_000 });
    await expect(heart(page)).toHaveAttribute('aria-pressed', 'false');
    expect(await anims(page)).toEqual([]);
    expect(await db().wishlist.count({ where: { userId: buyer.id, itemId: item.id } })).toBe(0);
  });

  test('reduced motion: the state changes, nothing animates', async ({ page, buyer, seller, world }) => {
    const item = await world.listItem(seller, { title: 'Wishlist still fixture' });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await loginUI(page, buyer);
    await motionOn(page);
    await open(page, item.id);
    await heart(page).click();
    await expect(heart(page)).toHaveAttribute('aria-pressed', 'true', { timeout: 10_000 });
    expect(await anims(page)).toEqual([]);
    expect(await db().wishlist.count({ where: { userId: buyer.id, itemId: item.id } })).toBe(1);
  });
});
