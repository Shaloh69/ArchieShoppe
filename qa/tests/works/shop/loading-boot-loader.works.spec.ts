import type { Page, Route } from '@playwright/test';
import { expect, loginUI, test } from '../_works';

/**
 * loading/boot-loader works check (design/references/loading/boot-loader/NOTES.md). The live cell (?live=boot) mounts
 * the real BootGate around a stand-in page against the real local API. 1 a normal first load reaches the page with the
 * real session (signed in and out); 2 a held /api/health shows "slow" after 8 s, then the page; 3 a 503 shows
 * "unreachable" and no page, Try again after the API is back reaches the page; a lost connection shows "offline" and
 * coming back online recovers by itself; 4 the category roll advances with motion on and holds under reduced motion;
 * 5 no fake wait: the page draws within 1.5 s of the health answer.
 */

test.describe.configure({ mode: 'serial', timeout: 180_000 });

const LIVE = '/harness/loading/boot-loader?live=boot';
const HEALTH = /\/api\/health(\?|$)/;
const boot = (page: Page) => page.locator('[data-live-boot] [data-boot]').first();
const standIn = (page: Page) => page.locator('[data-boot-page]');

/** Which category the roll shows now (the one drawn at more than half opacity). */
const shownCategory = (page: Page) =>
  page.evaluate(() => Array.from(document.querySelectorAll<HTMLElement>('.boot-roll-item')).find((e) => Number(getComputedStyle(e).opacity) > 0.5)?.dataset.bootCategory ?? null);

test.describe('boot loader', () => {
  test('a normal first load reaches the page with the real session, signed in and out', async ({ page, buyer, browser }) => {
    await loginUI(page, buyer);
    await page.goto(LIVE, { waitUntil: 'load', timeout: 60_000 });
    await expect(standIn(page)).toBeVisible({ timeout: 30_000 });
    await expect(page.locator('[data-boot-user]')).toHaveAttribute('data-boot-user', buyer.email);
    await expect(page.locator('[data-boot]')).toHaveCount(0, { timeout: 2_000 }); // the leaving fade is gone

    const out = await browser.newPage();
    await out.goto(LIVE, { waitUntil: 'load', timeout: 60_000 });
    await expect(out.locator('[data-boot-user]')).toHaveAttribute('data-boot-user', 'OUT', { timeout: 30_000 });
    await out.close();
  });

  test('a held health check shows slow after 8 s, then the page', async ({ page }) => {
    let held: Route | null = null;
    await page.route(HEALTH, (r) => {
      held = r;
    });
    await page.goto(LIVE, { waitUntil: 'load', timeout: 60_000 });
    await expect(boot(page)).toHaveAttribute('data-boot', 'opening', { timeout: 30_000 });
    await expect(page.locator('[data-boot-slow]')).toHaveCount(0);
    await expect(boot(page)).toHaveAttribute('data-boot', 'slow', { timeout: 12_000 });
    await expect(page.getByText('Still opening. The shop server may be waking up.')).toBeVisible();
    await expect(standIn(page)).toHaveCount(0);
    await expect.poll(() => held !== null).toBe(true);
    await held!.continue();
    await expect(standIn(page)).toBeVisible({ timeout: 10_000 });
  });

  test('503 shows unreachable; Try again after the API is back reaches the page', async ({ page }) => {
    await page.route(HEALTH, (r) => r.fulfill({ status: 503, json: { status: 'down' } }));
    await page.goto(LIVE, { waitUntil: 'load', timeout: 60_000 });
    await expect(boot(page)).toHaveAttribute('data-boot', 'unreachable', { timeout: 30_000 });
    await expect(page.getByRole('heading', { name: "Can't reach the shop" })).toBeVisible();
    await expect(standIn(page)).toHaveCount(0);
    await page.unrouteAll({ behavior: 'wait' });
    await page.locator('[data-boot-retry]').click();
    await expect(standIn(page)).toBeVisible({ timeout: 15_000 });
  });

  test('a lost connection shows offline and coming back online recovers', async ({ page, context }) => {
    const held: Route[] = [];
    let lost = false;
    await page.route(HEALTH, (r) => {
      if (lost) return r.abort('internetdisconnected'); // the retry fails too, as on a dead connection
      held.push(r);
    });
    await page.goto(LIVE, { waitUntil: 'load', timeout: 60_000 });
    // one or two checks: the dev build's StrictMode can run the mount effect twice
    await expect.poll(() => held.length, { timeout: 30_000 }).toBeGreaterThan(0);
    await page.waitForTimeout(300);
    await context.setOffline(true);
    lost = true;
    for (const r of held) await r.abort('internetdisconnected').catch(() => {});
    await expect(boot(page)).toHaveAttribute('data-boot', 'offline', { timeout: 10_000 });
    await expect(page.getByRole('heading', { name: 'You are offline' })).toBeVisible();
    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await context.setOffline(false); // the browser's online event checks again
    await expect(standIn(page)).toBeVisible({ timeout: 15_000 });
  });

  test('the roll advances with motion on and holds under reduced motion; no fake wait', async ({ page }) => {
    let held: Route | null = null;
    await page.route(HEALTH, (r) => {
      held = r;
    });
    await page.goto(LIVE, { waitUntil: 'load', timeout: 60_000 });
    await expect(boot(page)).toHaveAttribute('data-boot', 'opening', { timeout: 30_000 });
    await page.evaluate(() => document.documentElement.removeAttribute('data-qa-mode'));
    await page.waitForTimeout(400);
    const first = await shownCategory(page);
    await expect.poll(() => shownCategory(page), { timeout: 3_000 }).not.toBe(first);

    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect.poll(() => shownCategory(page)).toBe('clothing');
    await page.waitForTimeout(2_500);
    expect(await shownCategory(page)).toBe('clothing');

    const t0 = Date.now();
    await held!.continue();
    await expect(standIn(page)).toBeVisible({ timeout: 5_000 });
    expect(Date.now() - t0).toBeLessThan(1_500);
  });
});
