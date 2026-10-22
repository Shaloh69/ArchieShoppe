import { Page, expect } from '@playwright/test';

/**
 * Phase 5B §5B.6 — probes for <PageTransition/>'s `[data-page-transition]` wrapper, shared by
 * page-transition.spec.ts (shop), admin-page-transition.spec.ts and
 * kiosk-page-transition.spec.ts. These pin Phase 3 §3.5's "no animation blocks user input"
 * as committed tests; until §5B.6 it was only ever checked by a one-off scratch script.
 */

/**
 * Settled means: exactly one route wrapper left (no exit stuck behind), fully opaque, no
 * leftover transform. A frozen AnimatePresence exit or an interrupted enter fails this.
 */
export async function expectSettled(page: Page) {
  await expect
    .poll(
      () =>
        page.evaluate(() => {
          const els = Array.from(document.querySelectorAll('[data-page-transition]'));
          if (els.length !== 1) return `wrappers=${els.length}`;
          // The URL changes on the commit that starts the exit, but framer only moves the
          // old page a frame later, so for one frame the LEAVING page looks settled too.
          // Measured: reading it there returned the previous route's kind.
          const key = els[0].getAttribute('data-route-key');
          if (key !== location.pathname) return `still showing ${key}`;
          const cs = getComputedStyle(els[0]);
          return `opacity=${cs.opacity} transform=${cs.transform}`;
        }),
      { timeout: 10_000, message: 'one fully settled [data-page-transition] wrapper' },
    )
    .toBe('opacity=1 transform=none');
}

/**
 * Navigate, then wait for React to actually own the wrapper before anything is clicked.
 * Measured as necessary: on cold dev servers under parallel workers, a click that lands
 * before hydration is a plain full-page load, which mounts fresh as `top` and never runs an
 * exit at all, so a route-kind or exit assertion fails for a reason that isn't the app's.
 */
export async function gotoSettled(page: Page, path: string) {
  await page.goto(path, { waitUntil: 'load', timeout: 60_000 });
  await page.getByText(/Checking your session/).waitFor({ state: 'hidden', timeout: 15_000 }).catch(() => {});
  await page.waitForFunction(
    () => {
      const el = document.querySelector('[data-page-transition]');
      return !!el && Object.keys(el).some((k) => k.startsWith('__reactFiber'));
    },
    undefined,
    { timeout: 30_000 },
  );
  await page.evaluate(() => document.fonts.ready);
  await expectSettled(page);
  await markSoftNav(page);
}

/**
 * The kind the current page entered with: top | forward | back | reset. Only meaningful
 * after a CLIENT navigation: a full document load mounts fresh as `top` with no transition
 * at all, so this also checks the `markSoftNav()` marker survived. Measured as necessary: on
 * cold dev servers under parallel workers, Next's router sometimes falls back to a hard
 * navigation, which would otherwise read as a misclassified `top`.
 */
export async function routeMotion(page: Page) {
  const soft = await page.evaluate(() => (window as unknown as { __softNav?: boolean }).__softNav === true);
  expect(soft, 'navigation should be client-side (a full reload has no transition to classify)').toBe(true);
  return page.locator('[data-page-transition]').first().getAttribute('data-route-motion');
}

/** Stamp the current document so routeMotion() can tell a client navigation from a reload. */
export async function markSoftNav(page: Page) {
  await page.evaluate(() => {
    (window as unknown as { __softNav?: boolean }).__softNav = true;
  });
}

/**
 * Logs every painted frame's wrapper state (read after paint via rAF + MessageChannel, so a
 * value framer-motion overwrites later in the same frame isn't mistaken for a painted one;
 * measured as necessary in §5B.6, a plain rAF read showed one-frame blips that never paint).
 * Marks the wrapper present at start as `old` so its content can be followed through its exit.
 * Logs until `afterChangeMs` past the moment the path changes (a cold dev compile can delay
 * the navigation itself by seconds), capped at 20s. A string, not a function: keeps the page
 * script free of transpiler helpers.
 */
export async function startFrameLog(page: Page, afterChangeMs = 1500) {
  await page.evaluate(`(() => {
    const old = document.querySelector('[data-page-transition]');
    if (old) old.setAttribute('data-probe', 'old');
    window.__frames = [];
    window.__framesDone = false;
    const startPath = location.pathname;
    let changedAt = null;
    const t0 = performance.now();
    const ch = new MessageChannel();
    ch.port1.onmessage = () => {
      const now = performance.now();
      if (changedAt === null && location.pathname !== startPath) changedAt = now;
      if (now - t0 > 20000 || (changedAt !== null && now - changedAt > ${afterChangeMs})) {
        window.__framesDone = true;
        return;
      }
      const els = Array.from(document.querySelectorAll('[data-page-transition]'));
      window.__frames.push({
        t: Math.round(performance.now() - t0),
        path: location.pathname,
        wrappers: els.length,
        transforms: els.map((el) => getComputedStyle(el).transform),
        oldConnected: !!(old && old.isConnected),
        oldText: old && old.isConnected ? old.innerText.slice(0, 400) : '',
      });
      requestAnimationFrame(() => ch.port2.postMessage(0));
    };
    requestAnimationFrame(() => ch.port2.postMessage(0));
  })()`);
}

export interface TransitionFrame {
  t: number;
  path: string;
  wrappers: number;
  transforms: string[];
  oldConnected: boolean;
  oldText: string;
}

export async function readFrameLog(page: Page): Promise<TransitionFrame[]> {
  await page.waitForFunction('window.__framesDone === true', undefined, { timeout: 25_000 });
  return (await page.evaluate('window.__frames')) as TransitionFrame[];
}
