import type { Page, Route } from '@playwright/test';
import { expect, test } from '../_works';

/**
 * loading/page-loading works check (design/references/loading/page-loading/NOTES.md). The live cell (?live=nav) mounts
 * the real RouteProgress; its links move between two real routes of the app router (each a real `_rsc` round trip),
 * and step 2 fetches GET /api/items from the real API behind a PageLoading. 1 a held route shows the bar after 150 ms on
 * the page being left, releasing it completes the bar and draws the new URL; 2 a fast route never draws it; 3 the
 * content wait shows the label with aria-busy while the API is held, then the real total; 4 back (popstate) behaves the
 * same, a modified click and a #hash link never start it; 5 reduced motion draws the bar still.
 */

test.describe.configure({ mode: 'serial', timeout: 120_000 });

const START = '/harness/loading/page-loading?live=nav&step=1';
const RSC = (u: URL) => u.searchParams.has('_rsc');
const ITEMS = /\/api\/items\?limit=6/;
const bar = (page: Page) => page.locator('.route-progress');

/** Records every phase the route bar passes through. */
async function recordPhases(page: Page) {
  await page.evaluate(() => {
    (window as any).__phases = [];
    const push = () => {
      const el = document.querySelector('[data-route-progress]');
      const p = el?.getAttribute('data-route-progress') ?? 'none';
      const list = (window as any).__phases as string[];
      if (list[list.length - 1] !== p) list.push(p);
    };
    new MutationObserver(push).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-route-progress'] });
  });
}
const phases = (page: Page) => page.evaluate(() => (window as any).__phases as string[]);

async function open(page: Page) {
  await page.goto(START, { waitUntil: 'load', timeout: 60_000 });
  await expect(page.locator('[data-live-nav="1"]')).toBeVisible({ timeout: 30_000 });
  // warm the route once so later timing is the router's, not the dev compiler's
  await page.locator('[data-nav="step-2"]').click();
  await expect(page.locator('[data-live-nav="2"]')).toBeVisible({ timeout: 30_000 });
  await page.locator('[data-nav="step-1"]').click();
  await expect(page.locator('[data-live-nav="1"]')).toBeVisible({ timeout: 30_000 });
  await expect(page.locator('[data-route-progress]')).toHaveAttribute('data-route-progress', 'idle', { timeout: 5_000 });
}

test.describe('route loading', () => {
  test('a held route shows the bar after 150 ms; releasing it completes the bar and draws the new page', async ({ page }) => {
    await open(page);
    const held: Route[] = [];
    await page.route(RSC, (r) => {
      held.push(r);
    });
    await recordPhases(page);
    await page.locator('[data-nav="step-2"]').click();
    await expect.poll(() => held.length, { timeout: 10_000 }).toBeGreaterThan(0);
    await expect(bar(page)).toHaveAttribute('data-route-progress', 'waiting', { timeout: 2_000 });
    await expect(page.locator('[data-live-nav="1"]')).toBeVisible(); // the page being left stays
    await expect(bar(page)).toHaveAttribute('aria-busy', 'true');
    await page.waitForTimeout(500);
    await expect(bar(page)).toHaveAttribute('data-route-progress', 'waiting');

    for (const r of held) await r.continue().catch(() => {}); // continued before unroute, which would release them itself
    await page.unroute(RSC);
    await expect(page.locator('[data-live-nav="2"]')).toBeVisible({ timeout: 10_000 });
    await expect(page).toHaveURL(/step=2/);
    await expect(page.locator('[data-route-progress]')).toHaveAttribute('data-route-progress', 'idle', { timeout: 2_000 });
    expect(await phases(page)).toEqual(expect.arrayContaining(['pending', 'waiting', 'arriving', 'idle']));
  });

  test('a fast route never draws the bar', async ({ page }) => {
    // The dev server's own round trip is slower than 150 ms, so "fast" is made real: the step-2 payload is recorded
    // once from the server, then served back at once.
    let recorded: { status: number; headers: Record<string, string>; body: Buffer } | null = null;
    await page.route(RSC, async (r) => {
      if (recorded && r.request().url().includes('step=2')) return r.fulfill(recorded);
      const res = await r.fetch();
      if (r.request().url().includes('step=2')) recorded = { status: res.status(), headers: res.headers(), body: await res.body() };
      return r.fulfill({ response: res });
    });
    await open(page);
    expect(recorded).not.toBeNull();
    await recordPhases(page);
    await page.locator('[data-nav="step-2"]').click();
    await expect(page.locator('[data-live-nav="2"]')).toBeVisible({ timeout: 10_000 });
    await page.waitForTimeout(400);
    const seen = await phases(page);
    expect(seen).toContain('pending'); // the click was heard
    expect(seen).not.toContain('waiting'); // but it arrived before the bar was due
  });

  test('the content wait says what is loading, then shows the real total from the API', async ({ page, api }) => {
    const { total } = await (await api.get('/api/items?limit=6')).json();
    await open(page);
    // every request held: the dev build's StrictMode runs the page's effect twice
    const heldItems: Route[] = [];
    await page.route(ITEMS, (r) => {
      heldItems.push(r);
    });
    await page.locator('[data-nav="step-2"]').click();
    const wait = page.locator('[data-page-loading]');
    await expect(wait).toHaveAttribute('data-page-loading', 'shown', { timeout: 5_000 });
    await expect(wait).toHaveAttribute('aria-busy', 'true');
    await expect(wait).toHaveAttribute('role', 'status');
    await expect(wait).toContainText('Loading the shop');
    await expect.poll(() => heldItems.length).toBeGreaterThan(0);
    await page.waitForTimeout(300);
    for (const r of heldItems) await r.continue().catch(() => {});
    await page.unroute(ITEMS);
    await expect(page.locator('[data-items-total]')).toHaveAttribute('data-items-total', String(total), { timeout: 10_000 });
    await expect(page.locator('[data-page-loading]')).toHaveCount(0);
  });

  test('back completes the bar the same way; a modified click and a #hash link never start it', async ({ page }) => {
    await open(page);
    await page.locator('[data-nav="step-2"]').click();
    await expect(page.locator('[data-live-nav="2"]')).toBeVisible({ timeout: 10_000 });

    const held: Route[] = [];
    await page.route(RSC, (r) => {
      held.push(r);
    });
    await recordPhases(page);
    await page.goBack();
    // back may be served from the router cache (no request): either way it starts and ends cleanly
    await expect(page.locator('[data-live-nav="1"]')).toBeVisible({ timeout: 10_000 }).catch(async () => {
      await page.unroute(RSC);
      for (const r of held) await r.continue();
    });
    await page.unroute(RSC);
    for (const r of held) await r.continue().catch(() => {});
    await expect(page.locator('[data-live-nav="1"]')).toBeVisible({ timeout: 10_000 });
    await expect(page.locator('[data-route-progress]')).toHaveAttribute('data-route-progress', 'idle', { timeout: 3_000 });
    await page.waitForTimeout(600);
    await expect(page.locator('[data-route-progress]')).toHaveAttribute('data-route-progress', 'idle'); // never left waiting
    const back = await phases(page);
    // a cached back never starts the bar; one that waited always arrived
    if (back.includes('waiting')) expect(back.indexOf('arriving')).toBeGreaterThan(back.indexOf('waiting'));

    await recordPhases(page);
    await page.locator('[data-nav="hash"]').click();
    await page.locator('[data-nav="step-2"]').click({ modifiers: ['Control'] }).catch(() => {});
    await page.waitForTimeout(400);
    expect(await phases(page)).not.toContain('pending');
    for (const p of page.context().pages()) if (p !== page) await p.close();
  });

  test('reduced motion draws the bar still while waiting', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await open(page);
    await page.evaluate(() => document.documentElement.removeAttribute('data-qa-mode'));
    const held: Route[] = [];
    await page.route(RSC, (r) => {
      held.push(r);
    });
    await page.locator('[data-nav="step-2"]').click();
    await expect(bar(page)).toHaveAttribute('data-route-progress', 'waiting', { timeout: 3_000 });
    const scale = () => page.locator('.route-progress-bar').evaluate((e) => new DOMMatrix(getComputedStyle(e).transform).a.toFixed(2));
    const a = await scale();
    await page.waitForTimeout(800);
    expect(await scale()).toBe(a);
    expect(a).toBe('0.40');
    expect(await page.locator('.route-progress-bar').evaluate((e) => e.getAnimations().length)).toBe(0);
    for (const r of held) await r.continue().catch(() => {}); // continued before unroute, which would release them itself
    await page.unroute(RSC);
    await expect(page.locator('[data-live-nav="2"]')).toBeVisible({ timeout: 10_000 });
  });
});
