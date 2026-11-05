import type { Page, Route } from '@playwright/test';
import { db, expect, loginUI, test } from '../_works';

/**
 * loading/inline-loading works check (design/references/loading/inline-loading/NOTES.md). The live cell
 * (?live=save&item=<id>) saves a real listed item to the signed-in buyer's wishlist. 1 AsyncButton: one POST, busy
 * while it runs, "Saved" with the check, the DB row, then back to its label; 2 pressing while busy sends nothing more;
 * 3 a 404 (no such item) and offline show their reason under the button and write nothing; 4 InlineStatus says Saving…
 * then Saved and keeps its height; 5 reduced motion: the spinner does not rotate.
 */

test.describe.configure({ mode: 'serial', timeout: 180_000 });

const WISH = /\/api\/wishlist\/[^/?]+$/;
const button = (page: Page) => page.locator('[data-live-button]');

function countPosts(page: Page) {
  const seen = { n: 0 };
  page.on('request', (r) => {
    if (r.method() === 'POST' && WISH.test(new URL(r.url()).pathname)) seen.n += 1;
  });
  return seen;
}

async function open(page: Page, item: string) {
  await page.goto(`/harness/loading/inline-loading?live=save&item=${item}`, { waitUntil: 'load', timeout: 60_000 });
  await expect(page.locator('[data-live-save]')).toBeVisible({ timeout: 30_000 });
}

test.describe('inline loading', () => {
  test('save: one request, busy, Saved with the check, the DB row, then the label; no double request', async ({ page, buyer, seller, world }) => {
    const item = await world.listItem(seller, { title: 'Inline-loading fixture' });
    await loginUI(page, buyer);
    const posts = countPosts(page);
    let held: Route | null = null;
    await page.route(WISH, (r) => {
      held = r;
    });
    await open(page, item.id);
    await expect(button(page)).toHaveText('Save item');

    await button(page).click();
    await expect(button(page)).toHaveAttribute('aria-busy', 'true');
    await expect(page.locator('[data-async-state]')).toHaveAttribute('data-async-state', 'busy');
    await button(page).click({ force: true }); // pressed again while busy
    await button(page).click({ force: true });
    await expect.poll(() => held !== null).toBe(true);
    expect(posts.n).toBe(1);

    await held!.continue(); // before unroute, which would release it itself
    await page.unroute(WISH);
    await expect(page.locator('[data-async-state]')).toHaveAttribute('data-async-state', 'done', { timeout: 10_000 });
    await expect(button(page)).toContainText('Saved');
    await expect(button(page).locator('svg[data-icon="success"]')).toBeVisible();
    expect(await db().wishlist.count({ where: { userId: buyer.id, itemId: item.id } })).toBe(1);
    await expect(page.locator('[data-live-saved]')).toHaveAttribute('data-live-saved', 'true');
    // back to its label after the hold
    await expect(button(page)).toHaveText('Remove from saved', { timeout: 3_000 });
    await expect(page.locator('[data-async-state]')).toHaveAttribute('data-async-state', 'idle');
    expect(posts.n).toBe(1);
  });

  test('a 404 and offline show their reason under the button and write nothing', async ({ page, buyer, context }) => {
    await loginUI(page, buyer);
    const missing = 'no-such-item-000000';
    await open(page, missing);
    await button(page).click();
    await expect(page.locator('[data-async-state]')).toHaveAttribute('data-async-state', 'failed', { timeout: 10_000 });
    await expect(page.locator('[data-inline-reason]')).toHaveText('Item not found'); // the API's own message
    await expect(button(page)).toHaveText('Save item'); // the label is back and it can be pressed again
    await expect(button(page)).not.toHaveAttribute('aria-busy', 'true');
    expect(await db().wishlist.count({ where: { userId: buyer.id } })).toBe(0);

    await context.setOffline(true);
    await button(page).click();
    await expect(page.locator('[data-inline-reason]')).toHaveText("You're offline. Nothing was changed.", { timeout: 10_000 });
    await context.setOffline(false);
  });

  test('InlineStatus says Saving then Saved and keeps its height', async ({ page, buyer, seller, world }) => {
    const item = await world.listItem(seller, { title: 'Inline-line fixture' });
    await loginUI(page, buyer);
    let held: Route | null = null;
    await page.route(WISH, (r) => {
      held = r;
    });
    await open(page, item.id);
    const line = page.locator('[data-live-line] [data-inline-status]');
    const h0 = (await line.boundingBox())!.height;
    await page.locator('[data-live-line-button]').click();
    await expect(line).toHaveAttribute('data-inline-status', 'busy');
    await expect(line).toContainText('Saving…');
    const h1 = (await line.boundingBox())!.height;
    await expect.poll(() => held !== null).toBe(true);
    await held!.continue(); // before unroute, which would release it itself
    await page.unroute(WISH);
    await expect(line).toHaveAttribute('data-inline-status', 'done', { timeout: 10_000 });
    await expect(line).toContainText('Saved');
    const h2 = (await line.boundingBox())!.height;
    expect(h1).toBe(h0);
    expect(h2).toBe(h0);
    expect(await db().wishlist.count({ where: { userId: buyer.id, itemId: item.id } })).toBe(1);
  });

  test('reduced motion: the spinner does not rotate', async ({ page, buyer }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await loginUI(page, buyer);
    await page.route(WISH, () => {}); // held for good
    await open(page, 'any');
    await page.evaluate(() => document.documentElement.removeAttribute('data-qa-mode'));
    await button(page).click();
    const spinner = button(page).locator('[data-spinner]');
    await expect(spinner).toBeVisible();
    expect(await spinner.evaluate((e) => e.getAnimations().filter((a) => a.playState === 'running').length)).toBe(0);
  });
});
