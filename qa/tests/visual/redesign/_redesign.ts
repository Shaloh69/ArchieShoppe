import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test as base, expect, type Locator, type Page } from '@playwright/test';

/**
 * Phase 5D §5D.1: what every redesign visual spec is written with (CLAUDE.md §1.2).
 *
 * Specs: qa/tests/visual/redesign/<app>/<kind>-<item>.visual.spec.ts, run by the rd-<app>-<width>
 * projects at every viewport the app ships at, maxDiffPixelRatio 0.005 (playwright.config.ts).
 * Tag each test with the item id, `test('...', { tag: '@shop/theming/palette' }, ...)`, so a
 * gate run can be narrowed to one item.
 *
 *   shot(page, name)                  settle + baseline, then the same view under reduced motion
 *   withState(page, item, state, ...) serve the item's frozen fixtures for one page state
 *   elementStates(page, el, name)     default, hover, focus-visible, active baselines of one control
 */

export { expect };

/** The QA-mode freeze (theme.css `html[data-qa-mode="1"]`), set at document creation, as in qa/scripts/screenshot.ts. */
export const test = base.extend({
  page: async ({ page }, use) => {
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
export async function elementStates(page: Page, el: Locator, name: string) {
  await settle(page);
  await expect(el).toHaveScreenshot(`${name}-default.png`, { animations: 'disabled' });
  await el.hover();
  await expect(el).toHaveScreenshot(`${name}-hover.png`, { animations: 'disabled' });
  await page.mouse.move(0, 0);
  await tabTo(page, el);
  await expect(el).toHaveScreenshot(`${name}-focus-visible.png`, { animations: 'disabled' });
  const box = await el.boundingBox();
  if (box) {
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await expect(el).toHaveScreenshot(`${name}-active.png`, { animations: 'disabled' });
    await page.mouse.up();
  }
}
