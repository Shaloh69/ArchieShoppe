import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test as base, expect, type Locator, type Page } from '@playwright/test';

/**
 * Phase 5D §5D.1: what every redesign visual spec is written with (CLAUDE.md §1.2).
 *
 * Specs: qa/tests/visual/redesign/<app>/<kind>-<item>.visual.spec.ts, run by the rd-<app>-<width>
 * projects at every viewport the app ships at, maxDiffPixelRatio 0.005 (playwright.config.ts).
 * Tag each test with the item id, `test('...', { tag: '@theming/palette' }, ...)`, so a
 * gate run can be narrowed to one item.
 *
 *   shot(page, name)                  settle + baseline, then the same view under reduced motion
 *   withState(page, item, state, ...) serve the item's frozen fixtures for one page state
 *   elementStates(page, el, name)     default, hover, focus-visible, active baselines of one control
 *                                     (frame: what the clip is measured from, when the drawn box is
 *                                     not the focused element, e.g. a text field's box around its input)
 */

export { expect };

/**
 * The wall clock every visual capture sees: noon in Manila on the day the date-bearing baselines were read. Without it a
 * relative date ("1 month ago", "3 days of locker time left") drifts and a baseline fails by itself as days pass. Only
 * Date is fixed; timers and animation frames keep running.
 */
export const FROZEN_NOW = new Date('2026-11-06T04:00:00.000Z');

/** The QA-mode freeze (theme.css `html[data-qa-mode="1"]`), set at document creation, as in qa/scripts/screenshot.ts. */
export const test = base.extend({
  page: async ({ page }, use) => {
    await page.clock.setFixedTime(FROZEN_NOW);
    await page.addInitScript(() => {
      const apply = () => document.documentElement?.setAttribute('data-qa-mode', '1');
      if (document.documentElement) return apply();
      const observer = new MutationObserver(() => {
        if (document.documentElement) {
          apply();
          observer.disconnect();
        }
      });
      observer.observe(document, { childList: true });
    });
    await use(page);
  },
});

/** Same settle as qa/tests/visual/_visual-helpers.ts: pointer parked, auth gate gone, fonts in, fade-ins done. */
export async function settle(page: Page) {
  // Next's dev-mode indicator badge is dev tooling, not the app; it moved between runs in October.
  await page.addStyleTag({ content: 'nextjs-portal { display: none !important; }' });
  await page.mouse.move(0, 0);
  await page.getByText(/Checking your session/).waitFor({ state: 'hidden', timeout: 15_000 }).catch(() => {});
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(1000);
}

/**
 * Baselines `<name>.png`, then `<name>-reduced-motion.png` with prefers-reduced-motion on:
 * both are part of the item's visual set, so a reduced-motion regression fails the gate too.
 */
export async function shot(page: Page, name: string, opts: { fullPage?: boolean; mask?: Locator[] } = {}) {
  await settle(page);
  await expect(page).toHaveScreenshot(`${name}.png`, { fullPage: opts.fullPage ?? true, mask: opts.mask, animations: 'disabled' });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.waitForTimeout(300);
  await expect(page).toHaveScreenshot(`${name}-reduced-motion.png`, { fullPage: opts.fullPage ?? true, mask: opts.mask, animations: 'disabled' });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
}

/**
 * Shop: wait until the account has loaded (the nav's account skeleton is gone). Nine shop pages put the auth gate's own value
 * into their ready marker (`gate = authLoading ? "loading" : ...`), so `[data-…-ready="loading"]` also matches the moment
 * before sign-in finishes, when the page is a bare skeleton. A signed-in "loading" capture must wait for this first, or it
 * races sign-in: it won locally by timing alone and lost on the server dev stack (2026-11-09: sell, listings, wallet).
 */
export async function accountLoaded(page: Page) {
  await page.locator('[data-nav-skeleton]').first().waitFor({ state: 'detached', timeout: 30_000 });
}

export type PageState = 'loading' | 'empty' | 'error' | 'populated';

/**
 * Serves the item's frozen API responses for `state`. Each entry maps the exact request
 * path + query the page makes (matched on the parsed URL: a `?` in a glob is not a literal)
 * to a fixture name from gate.json, frozen by `npm run fixtures -- <item>`:
 *   loading   the request is held, never answered, so the loading state stays up
 *   error     answered 500, the way the API answers an unexpected failure
 *   empty / populated   qa/fixtures/visual/redesign/<app>/<kind>-<item>/<name>.<state>.json
 */
export async function withState(page: Page, item: string, state: PageState, requests: Record<string, string>) {
  const [app, kind, name] = item.split('/');
  const dir = join(__dirname, '..', '..', '..', 'fixtures', 'visual', 'redesign', app, `${kind}-${name}`);
  for (const [path, fixture] of Object.entries(requests)) {
    await page.route(
      (url) => url.pathname + url.search === path,
      async (route) => {
        if (state === 'loading') return; // held: never fulfilled
        if (state === 'error') return route.fulfill({ status: 500, json: { message: 'Internal server error' } });
        return route.fulfill({ json: JSON.parse(readFileSync(join(dir, `${fixture}.${state}.json`), 'utf8')) });
      },
    );
  }
}

/** Tab until `el` has focus, so :focus-visible is the keyboard's, not a script's. */
export async function tabTo(page: Page, el: Locator, max = 60) {
  for (let i = 0; i < max; i++) {
    if (await el.evaluate((n) => n === document.activeElement)) return;
    await page.keyboard.press('Tab');
  }
  throw new Error(`Tab never reached the element in ${max} presses`);
}

/**
 * The interaction states of one control (CLAUDE.md §1.2: hover, focus-visible, active).
 * Disabled and the variants are separate elements in the harness, captured with shot().
 */
export async function elementStates(page: Page, el: Locator, name: string, margin = 6, frame: Locator = el) {
  await settle(page);
  // A clip around the element, measured once at rest: a focus ring drawn outside the box and a
  // pressed control that moves stay in the same frame (an element screenshot would cut both off).
  await frame.scrollIntoViewIfNeeded();
  const f = (await frame.boundingBox())!;
  const b = (await el.boundingBox())!;
  const clip = { x: Math.max(0, f.x - margin), y: Math.max(0, f.y - margin), width: f.width + 2 * margin, height: f.height + 2 * margin };
  // Tabbing to the element can scroll the page; the clip is in viewport terms, so put the
  // scroll back where it was measured before every capture (focus stays where it is).
  const scroll = await page.evaluate(() => [window.scrollX, window.scrollY]);
  const capture = async (state: string) => {
    await page.evaluate(([x, y]) => window.scrollTo(x, y), scroll);
    await expect(page).toHaveScreenshot(`${name}-${state}.png`, { clip, animations: 'disabled' });
  };
  await capture('default');
  await el.hover();
  await capture('hover');
  await page.mouse.move(0, 0);
  await tabTo(page, el);
  await capture('focus-visible');
  // Active is a mouse press on its own, not a press on top of keyboard focus.
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.evaluate(([x, y]) => window.scrollTo(x, y), scroll);
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.down();
  await capture('active');
  await page.mouse.up();
}

/** The demo accounts' wallets move between suites: serve the real /api/auth/me with the balance pinned. */
export async function frozenWallet(page: Page, balance = '1000.00') {
  await page.route((u) => u.pathname === '/api/auth/me', async (route) => {
    const res = await route.fetch();
    const body = await res.json();
    if (body?.user) body.user.walletBalance = balance;
    await route.fulfill({ response: res, json: body });
  });
}

/** Scroll to the top, then shot(): a step change or an opened disclosure scrolls the window, and a full-page capture would
 *  draw the sticky nav at that offset, over the content. */
export async function shotTop(page: Page, name: string, opts: { fullPage?: boolean; mask?: Locator[] } = {}) {
  await page.evaluate(() => window.scrollTo(0, 0));
  await shot(page, name, opts);
}
