import { shot, test, withState, type PageState } from '../_redesign';

/**
 * pages/kiosk-welcome (Phase 5D): the real /welcome route at 1080x1920, IDLE in its loading, empty, error and populated states
 * and CHOOSE populated, each with its reduced-motion twin, from frozen API responses
 * (qa/fixtures/visual/redesign/kiosk/pages-welcome/). QA mode holds the attract loop on its first slide.
 * Reference: design/references/pages/kiosk-welcome/
 */

const REQUESTS = {
  '/api/lockers': 'lockers',
  '/api/kiosk-ad-slides': 'slides',
  '/api/items?sortBy=newest&limit=4': 'fresh',
};

for (const state of ['populated', 'empty', 'error', 'loading'] as PageState[]) {
  test(`welcome idle ${state}`, { tag: '@pages/kiosk-welcome' }, async ({ page }) => {
    await withState(page, 'kiosk/pages/welcome', state, REQUESTS);
    await page.goto('/welcome', { waitUntil: 'load', timeout: 60_000 });
    if (state === 'loading') await page.locator('.wl[data-welcome="idle"] .wl-lockers[data-lockers="loading"]').waitFor();
    else await page.locator(`[data-welcome-ready="${state === 'error' ? 'failed' : 'ready'}"]`).waitFor({ timeout: 30_000 });
    await shot(page, `kiosk-welcome-idle-${state}`);
  });
}

test('welcome choose populated', { tag: '@pages/kiosk-welcome' }, async ({ page }) => {
  await withState(page, 'kiosk/pages/welcome', 'populated', REQUESTS);
  await page.goto('/welcome?view=choose', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-welcome="choose"][data-welcome-ready="ready"]').waitFor({ timeout: 30_000 });
  await shot(page, 'kiosk-welcome-choose');
});
