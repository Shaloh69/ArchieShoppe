import { test, expect, Page } from '@playwright/test';

import { loginAs } from './visual/_visual-helpers';
import { expectSettled, gotoSettled, readFrameLog, routeMotion, startFrameLog } from './_page-transition-helpers';

/**
 * Phase 5B §5B.6 — shop page transitions. Real login, real nav clicks, real dev server.
 *
 * 1. Rapid tap (Phase 3 §3.5, re-verified rather than assumed after the transition got
 *    richer): a second nav click inside the first one's 140ms exit wins, nothing is left
 *    stuck mid-fade, and the landed page still responds to the next click.
 * 2. The leaving page is the OLD page. Before <FrozenRoute/>, the exiting wrapper re-rendered
 *    as the destination, so every exit faded out the wrong page.
 * 3. Route kinds: tab → tab is `top`, /browse → /item/[id] is `forward`, browser back is `back`.
 * 4. Reduced motion: no in-between transforms at all (it used to move 8px; the app's
 *    MotionConfig never reached the design-system's framer-motion copy).
 */

async function openBrowse(page: Page) {
  // The §5B.4 tutorial auto-opens on a fresh browser when the server isn't in QA mode.
  await page.addInitScript(() => {
    try {
      localStorage.setItem('ut_tutorial_seen', '1');
    } catch {}
  });
  await loginAs(page, 'history');
  await gotoSettled(page, '/browse');
}

/** The desktop header's links; the bottom tab bar holds the same hrefs but is hidden at 1440px. */
const navLink = (page: Page, href: string) => page.locator(`header a[href="${href}"]:visible, nav a[href="${href}"]:visible`).first();

test('rapid tap: the second nav click wins, nothing stuck, page stays interactive', async ({ page }) => {
  await openBrowse(page);

  await navLink(page, '/history').click();
  await navLink(page, '/wallet').click(); // no wait: inside the first click's exit window

  await page.waitForURL('**/wallet', { timeout: 15_000 });
  await expectSettled(page);

  // Interactive, not just visually settled: the landed page answers the next click.
  await navLink(page, '/history').click();
  await page.waitForURL('**/history', { timeout: 15_000 });
  await expectSettled(page);
});

test('the leaving page keeps its own content through its exit', async ({ page }) => {
  await openBrowse(page);
  await expect(page.getByRole('heading', { name: 'Browse the lockers' })).toBeVisible();

  await startFrameLog(page);
  await navLink(page, '/history').click();
  const frames = await readFrameLog(page);

  // Frames where the URL already says /history but the old wrapper is still on screen:
  // that is the exit. It must exist (or the exit was skipped), and it must still be /browse.
  const exitFrames = frames.filter((f) => f.path === '/history' && f.oldConnected);
  expect(exitFrames.length, 'the old page should still be on screen for its exit').toBeGreaterThan(0);
  for (const f of exitFrames) {
    expect(f.oldText, `frame at ${f.t}ms`).toContain('Browse the lockers');
  }
  expect(Math.max(...frames.map((f) => f.wrappers)), 'mode="wait" never stacks two pages').toBe(1);
  await expectSettled(page);
});

test('route kinds: top between tabs, forward into a detail, back out of it', async ({ page }) => {
  await openBrowse(page);

  await page.locator('a[href^="/item/"]').first().click();
  await page.waitForURL('**/item/**', { timeout: 15_000 });
  await expectSettled(page);
  expect(await routeMotion(page)).toBe('forward');

  await page.goBack();
  await page.waitForURL('**/browse', { timeout: 15_000 });
  await expectSettled(page);
  expect(await routeMotion(page)).toBe('back');

  await navLink(page, '/wallet').click();
  await page.waitForURL('**/wallet', { timeout: 15_000 });
  await expectSettled(page);
  expect(await routeMotion(page)).toBe('top');
});

test.describe('reduced motion', () => {
  // `reducedMotion` is a context option, not a `use` fixture: a bare test.use({ reducedMotion })
  // is silently ignored (measured: matchMedia stayed false), so it goes through contextOptions.
  test.use({ contextOptions: { reducedMotion: 'reduce' } });

  test('a navigation fades but never moves', async ({ page }) => {
    await openBrowse(page);
    expect(await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches), 'emulation is real').toBe(true);

    await startFrameLog(page);
    await page.locator('a[href^="/item/"]').first().click(); // `forward`: a 24px slide normally
      const frames = await readFrameLog(page);

    // With motion, a forward slide paints dozens of distinct in-between transforms. Reduced,
    // framer jumps straight to each target, so only endpoints ever appear: identity plus
    // at most the exit and initial targets, each applied while the page is transparent.
    const identity = (t: string) => (t === 'matrix(1, 0, 0, 1, 0, 0)' ? 'none' : t);
    const distinct = new Set(frames.flatMap((f) => f.transforms.map(identity)));
    expect(distinct.size, `transforms seen: ${[...distinct].join(' / ')}`).toBeLessThanOrEqual(3);
    await expectSettled(page);
  });
});
