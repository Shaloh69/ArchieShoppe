import { test, expect } from '@playwright/test';

import { expectSettled, gotoSettled, readFrameLog, routeMotion, startFrameLog } from './_page-transition-helpers';

/**
 * Phase 5B §5B.6 — kiosk page transitions, at the 1080x1920 portrait placeholder the kiosk
 * project already uses. The kiosk's flows are wizards: a step on is `forward`, Back is
 * `back`, leaving for /welcome is `reset`. The kiosk exit is 220ms, so this is where a
 * blocked tap would be easiest to provoke.
 */

test('a double tap on a step link lands once and settles', async ({ page }) => {
  await gotoSettled(page, '/buy');

  const link = page.locator('a[href="/buy/login"]');
  await link.click();
  await link.click({ force: true, timeout: 2_000 }).catch(() => {}); // the old page may already be gone; either is fine

  await page.waitForURL('**/buy/login', { timeout: 15_000 });
  await expectSettled(page);
  expect(await routeMotion(page)).toBe('forward');
  await expect(page.getByRole('button', { name: 'Cancel' })).toBeEnabled();
});

test('changing your mind mid-exit: browser back inside the exit window wins', async ({ page }) => {
  await gotoSettled(page, '/buy');

  await page.locator('a[href="/buy/login"]').click();
  // The URL changes on the same commit that starts /buy's 220ms exit, so going back the
  // moment it does lands inside that exit. Going back any earlier would step past /buy
  // to the blank page this test started on, which tests the browser, not the app.
  await page.waitForURL('**/buy/login', { timeout: 15_000, waitUntil: 'commit' });
  await page.goBack({ waitUntil: 'commit' });

  await page.waitForURL((u) => u.pathname === '/buy', { timeout: 15_000 });
  await expectSettled(page);
  // Interactive afterwards: the step link still works.
  await page.locator('a[href="/buy/login"]').click();
  await page.waitForURL('**/buy/login', { timeout: 15_000 });
  await expectSettled(page);
});

test('route kinds: forward, back via the Cancel button, reset to /welcome', async ({ page }) => {
  await gotoSettled(page, '/buy');

  await page.locator('a[href="/buy/login"]').click();
  await page.waitForURL('**/buy/login', { timeout: 15_000 });
  await expectSettled(page);
  expect(await routeMotion(page)).toBe('forward');

  // /buy/login's Cancel is router.push('/buy'), not a history pop: `parent` makes it `back`.
  await page.getByRole('button', { name: 'Cancel' }).click();
  await page.waitForURL((u) => u.pathname === '/buy', { timeout: 15_000 });
  await expectSettled(page);
  expect(await routeMotion(page)).toBe('back');

  await gotoSettled(page, '/sell/code');
  await startFrameLog(page);
  await page.getByRole('button', { name: 'Cancel' }).click();
  await page.waitForURL('**/welcome', { timeout: 15_000 });
  const frames = await readFrameLog(page);
  await expectSettled(page);
  expect(await routeMotion(page)).toBe('reset');

  // The leaving step stayed itself for its exit.
  const exitFrames = frames.filter((f) => f.path === '/welcome' && f.oldConnected);
  expect(exitFrames.length).toBeGreaterThan(0);
  for (const f of exitFrames) expect(f.oldText, `frame at ${f.t}ms`).toContain('Enter Seller Code');
});

test('a forward slide never widens the page (no horizontal scrollbar flash)', async ({ page }) => {
  await gotoSettled(page, '/buy');
  await page.evaluate(`(() => {
    window.__maxScrollW = 0;
    const t0 = performance.now();
    function tick() {
      window.__maxScrollW = Math.max(window.__maxScrollW, document.documentElement.scrollWidth);
      if (performance.now() - t0 < 20000) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  })()`);
  await page.locator('a[href="/buy/login"]').click();
  await page.waitForURL('**/buy/login', { timeout: 15_000 });
  await expectSettled(page); // the slide has finished by the time it's settled
  const [maxScrollW, innerW] = await page.evaluate(() => [
    (window as unknown as { __maxScrollW: number }).__maxScrollW,
    document.documentElement.clientWidth,
  ]);
  expect(maxScrollW, 'scrollWidth never exceeds the viewport during a 72px slide').toBeLessThanOrEqual(innerW);
});
