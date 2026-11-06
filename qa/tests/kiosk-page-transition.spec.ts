import { test, expect, type Page } from '@playwright/test';

/**
 * Kiosk screen transitions on the REAL routes (Phase 5D: app/route-transition.tsx now renders the gated ScreenTransition,
 * design/references/motion/screen-transitions/, replacing Phase 5B's PageTransition + FrozenRoute). The component itself is
 * gated on its harness (qa/tests/works/kiosk/motion-screen-transitions.works.spec.ts); this pins the app wiring: the route
 * map's kinds on real moves (a step on is `forward`, Back or Cancel to the step before is `back`, leaving for /welcome is
 * `reset`), a double tap landing once, browser back, and no horizontal scrollbar during a slide. Enter-only by design: the
 * old screen is gone at once, so there is no exit to freeze (the reason FrozenRoute existed).
 */

/** One screen wrapper, for the current path, fully drawn (its enter finished). */
async function expectSettled(page: Page) {
  await expect
    .poll(
      () =>
        page.evaluate(() => {
          const els = Array.from(document.querySelectorAll('[data-screen-path]'));
          if (els.length !== 1) return `screens=${els.length}`;
          const path = els[0].getAttribute('data-screen-path');
          if (path !== location.pathname) return `still showing ${path}`;
          const cs = getComputedStyle(els[0]);
          return `opacity=${cs.opacity} transform=${cs.transform}`;
        }),
      { timeout: 10_000, message: 'one fully drawn [data-screen-path] screen' },
    )
    .toBe('opacity=1 transform=none');
}

const motionOf = (page: Page) => page.locator('[data-screen-path]').getAttribute('data-screen-motion');

/** Load, then wait until React owns the screen root, so a click is a client move and not a full page load. */
async function gotoSettled(page: Page, path: string) {
  await page.goto(path, { waitUntil: 'load', timeout: 60_000 });
  await page.waitForFunction(
    () => {
      const el = document.querySelector('[data-screen-root]');
      return !!el && Object.keys(el).some((k) => k.startsWith('__reactFiber'));
    },
    undefined,
    { timeout: 30_000 },
  );
  await page.evaluate(() => document.fonts.ready);
  await expectSettled(page);
  // A marker that only survives client navigation: a full load would wipe it and say `none`.
  await page.evaluate(() => ((window as unknown as { __soft: boolean }).__soft = true));
}

async function expectSoft(page: Page) {
  expect(await page.evaluate(() => (window as unknown as { __soft?: boolean }).__soft), 'a client move, not a page load').toBe(true);
}

test('a double tap on a step link lands once, forward', async ({ page }) => {
  await gotoSettled(page, '/buy');
  const link = page.locator('a[href="/buy/login"]');
  await link.click();
  await link.click({ force: true, timeout: 2_000 }).catch(() => {}); // the old screen may already be gone; either is fine

  await page.waitForURL('**/buy/login', { timeout: 15_000 });
  await expectSettled(page);
  await expectSoft(page);
  expect(await motionOf(page)).toBe('forward');
  await expect(page.getByRole('button', { name: 'Cancel' })).toBeEnabled();
  // Landed once: one step forward, so one browser back returns to /buy.
  await page.goBack();
  await page.waitForURL((u) => u.pathname === '/buy', { timeout: 15_000 });
});

test('browser back is a back move, and the screen is usable after', async ({ page }) => {
  await gotoSettled(page, '/buy');
  await page.locator('a[href="/buy/login"]').click();
  await page.waitForURL('**/buy/login', { timeout: 15_000 });
  await expectSettled(page);

  await page.goBack();
  await page.waitForURL((u) => u.pathname === '/buy', { timeout: 15_000 });
  await expectSettled(page);
  expect(await motionOf(page)).toBe('back');

  await page.locator('a[href="/buy/login"]').click();
  await page.waitForURL('**/buy/login', { timeout: 15_000 });
  await expectSettled(page);
  expect(await motionOf(page)).toBe('forward');
});

test('route kinds: Cancel to the step before is back, Cancel out of a flow is reset to /welcome', async ({ page }) => {
  await gotoSettled(page, '/buy');
  await page.locator('a[href="/buy/login"]').click();
  await page.waitForURL('**/buy/login', { timeout: 15_000 });
  await expectSettled(page);

  // /buy/login's Cancel is router.push('/buy'), not a history pop: the map's `parent` makes it `back`.
  await page.getByRole('button', { name: 'Cancel' }).click();
  await page.waitForURL((u) => u.pathname === '/buy', { timeout: 15_000 });
  await expectSettled(page);
  await expectSoft(page);
  expect(await motionOf(page)).toBe('back');

  await gotoSettled(page, '/sell/code');
  await page.getByRole('button', { name: 'Cancel' }).click();
  await page.waitForURL('**/welcome', { timeout: 15_000 });
  await expectSettled(page);
  await expectSoft(page);
  expect(await motionOf(page)).toBe('reset');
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
  await expectSettled(page);
  const [maxScrollW, innerW] = await page.evaluate(() => [
    (window as unknown as { __maxScrollW: number }).__maxScrollW,
    document.documentElement.clientWidth,
  ]);
  expect(maxScrollW, 'scrollWidth never exceeds the viewport during a 72px slide').toBeLessThanOrEqual(innerW);
});
