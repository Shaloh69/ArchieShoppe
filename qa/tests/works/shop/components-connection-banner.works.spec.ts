import type { Page } from '@playwright/test';
import { expect, test } from '../_works';

/**
 * components/connection-banner works check (design/references/components/connection-banner/NOTES.md): the harness's
 * live cell (?live=connection&every=<ms>) mounts the real banner polling GET /api/health on the local API.
 * 1 online draws nothing and records when the shop was reached; 2 a device offline shows "You're offline" at once and
 * "Back online" after, which hides by itself; 3 a health check that fails (aborted, or a 500) shows "Can't reach
 * UniThrift" only after two failures; 4 Try again sends a real request, is busy, keeps the banner while still down
 * and clears it without waiting for the poll once the shop answers; 5 the banner pushes the content down and Try again
 * is reachable by Tab.
 */

test.describe.configure({ mode: 'serial', timeout: 120_000 });

const HEALTH = '**/api/health';
const state = (page: Page) => page.locator('[data-connection-state]');
const banner = (page: Page) => page.locator('[data-connection-banner]');

async function openLive(page: Page, every: number) {
  await page.goto(`/harness/components/connection-banner?live=connection&every=${every}`, { waitUntil: 'load', timeout: 60_000 });
  await expect(state(page)).toHaveAttribute('data-connection-state', 'online', { timeout: 30_000 });
  // the first real GET /api/health has answered ok
  await expect(state(page)).toHaveAttribute('data-connection-last', /\d{4}-\d\d-\d\dT/, { timeout: 30_000 });
}

test.describe('connection banner', () => {
  test('online: nothing drawn, and the real health check recorded when the shop was reached', async ({ page }) => {
    const health: number[] = [];
    page.on('response', (r) => {
      if (r.url().endsWith('/api/health')) health.push(r.status());
    });
    await openLive(page, 1_000);
    await expect(banner(page)).toHaveCount(0);
    const last = await state(page).getAttribute('data-connection-last');
    expect(last && Date.now() - Date.parse(last)).toBeLessThan(30_000);
    await expect.poll(() => health.length, { timeout: 10_000 }).toBeGreaterThanOrEqual(2);
    expect(health.every((s) => s === 200)).toBe(true);
  });

  test('device offline shows "You\'re offline" at once; back online shows "Back online", which hides by itself', async ({ page, context }) => {
    await openLive(page, 1_000);
    await context.setOffline(true);
    await expect(banner(page)).toHaveAttribute('data-connection-banner', 'offline', { timeout: 2_000 });
    await expect(banner(page)).toHaveAttribute('role', 'alert');
    await expect(banner(page)).toContainText("You're offline");
    await expect(banner(page)).toContainText('Your wallet and listings are unchanged.');
    await expect(banner(page).locator('[data-connection-reached]')).toContainText('Last reached the shop');
    await expect(state(page)).toHaveAttribute('data-connection-state', 'offline');

    await context.setOffline(false);
    await expect(banner(page)).toHaveAttribute('data-connection-banner', 'back', { timeout: 5_000 });
    await expect(banner(page)).toHaveAttribute('role', 'status');
    await expect(banner(page).locator('[data-connection-retry]')).toHaveCount(0);
    await expect(banner(page)).toHaveCount(0, { timeout: 10_000 });
    await expect(state(page)).toHaveAttribute('data-connection-state', 'online');
  });

  test('UniThrift unreachable (aborted, then a 500) shows only after two failed checks', async ({ page }) => {
    await openLive(page, 1_500);
    let failed = 0;
    let bannerAtFirstFailure: number | null = null;
    await page.route(HEALTH, async (route) => {
      failed += 1;
      if (failed === 1) bannerAtFirstFailure = await banner(page).count();
      await route.abort('connectionrefused').catch(() => {});
    });
    await expect(banner(page)).toHaveAttribute('data-connection-banner', 'server', { timeout: 15_000 });
    expect(failed).toBeGreaterThanOrEqual(2);
    expect(bannerAtFirstFailure).toBe(0);
    await expect(banner(page)).toContainText("Can't reach UniThrift");
    await expect(banner(page)).toContainText('Nothing on your account was changed.');
    await expect(banner(page).locator('[data-connection-reached]')).toContainText('Last reached the shop');

    // a health answer that is not ok counts as a failure too (a fresh visit, so no failures carried over)
    await page.unrouteAll({ behavior: 'wait' });
    await openLive(page, 1_500);
    let fiveHundreds = 0;
    await page.route(HEALTH, async (route) => {
      fiveHundreds += 1;
      await route.fulfill({ status: 500, contentType: 'application/json', body: '{"message":"down"}' }).catch(() => {});
    });
    await expect(banner(page)).toHaveAttribute('data-connection-banner', 'server', { timeout: 15_000 });
    expect(fiveHundreds).toBeGreaterThanOrEqual(2);
    await page.unrouteAll({ behavior: 'wait' });
  });

  test('Try again: a real request, busy while it runs, stays down while down, clears at once when the shop answers', async ({ page }) => {
    await openLive(page, 6_000);
    let calls = 0;
    await page.route(HEALTH, async (route) => {
      calls += 1;
      await new Promise((r) => setTimeout(r, 1_200));
      // a poll still held here when the route is removed is let go quietly
      await route.abort('connectionrefused').catch(() => {});
    });
    await expect(banner(page)).toHaveAttribute('data-connection-banner', 'server', { timeout: 30_000 });

    const retry = banner(page).locator('[data-connection-retry]');
    const before = calls;
    await retry.click();
    await expect(retry).toHaveAttribute('aria-disabled', 'true');
    await expect.poll(() => calls).toBe(before + 1);
    await expect(retry).not.toHaveAttribute('aria-disabled', 'true', { timeout: 5_000 });
    await expect(banner(page)).toHaveAttribute('data-connection-banner', 'server');

    // the shop answers again: Try again clears it well before the next 6 s poll (wait for any held poll to finish)
    await page.unrouteAll({ behavior: 'wait' });
    const pressed = Date.now();
    await banner(page).locator('[data-connection-retry]').click();
    await expect(banner(page)).toHaveAttribute('data-connection-banner', 'back', { timeout: 3_000 });
    expect(Date.now() - pressed).toBeLessThan(3_000);
    const last = await state(page).getAttribute('data-connection-last');
    expect(Date.parse(last!)).toBeGreaterThanOrEqual(pressed - 1_000);
  });

  test('the banner pushes the content down, and Try again is reachable by Tab', async ({ page, context }) => {
    await openLive(page, 1_000);
    const content = page.locator('[data-live-content]');
    const topBefore = (await content.boundingBox())!.y;
    await context.setOffline(true);
    await expect(banner(page)).toHaveAttribute('data-connection-banner', 'offline', { timeout: 2_000 });
    const box = (await banner(page).boundingBox())!;
    const topAfter = (await content.boundingBox())!.y;
    expect(Math.abs(topAfter - topBefore - box.height)).toBeLessThanOrEqual(1);
    // under the top bar, not over it
    const bar = (await page.locator('[data-live-connection] .site-top').boundingBox())!;
    expect(box.y).toBeGreaterThanOrEqual(bar.y + bar.height - 1);

    let reached = false;
    for (let i = 0; i < 40 && !reached; i++) {
      await page.keyboard.press('Tab');
      reached = await page.evaluate(() => document.activeElement?.hasAttribute('data-connection-retry') ?? false);
    }
    expect(reached).toBe(true);
    await context.setOffline(false);
  });
});
