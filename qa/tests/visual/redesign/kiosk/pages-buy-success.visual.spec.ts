import { shot, test } from '../_redesign';

/**
 * pages/kiosk-buy-success (Phase 5D): the real /buy/success at 1080x1920, each with its reduced-motion twin. The order rides in the
 * URL, so the data is frozen by construction (slot S-02, code K7M2QP). States: bought (just paid, ready to open), pickup (typed
 * code, not a new purchase), return (a refund return), unreachable (the board did not answer), open (the 5 s window, held at 5),
 * done (item taken, the 15 s countdown), goodbye (the last 3 s) and unavailable (no order in the URL).
 * Reference: design/references/pages/kiosk-buy-success/
 */

const ORDER = 'orderId=ord-visual&slot=S-02&code=K7M2QP&item=Linen%20tote%20bag';

type Press = false | 'reach' | 'miss';
const cases: [string, string, Press, number, string][] = [
  ['bought', `${ORDER}&status=HELD&new=1`, false, 0, 'ready'],
  ['pickup', `${ORDER}&status=HELD`, false, 0, 'ready'],
  ['return', `${ORDER}&status=REFUND_REQUESTED`, false, 0, 'return'],
  ['unreachable', `${ORDER}&status=HELD&new=1`, 'miss', 0, 'ready'],
  ['open', `${ORDER}&status=HELD&new=1`, 'reach', 0, 'opened'],
  ['done', `${ORDER}&status=HELD&new=1`, 'reach', 6_000, 'done'],
  ['goodbye', `${ORDER}&status=HELD&new=1`, 'reach', 18_000, 'done'],
  ['unavailable', '', false, 0, 'unavailable'],
];

for (const [name, query, press, advance, state] of cases) {
  test(`buy-success ${name}`, { tag: '@pages/kiosk-buy-success' }, async ({ page }) => {
    if (press) {
      await page.clock.install({ time: new Date('2026-11-06T04:00:00.000Z') });
      await page.clock.pauseAt(new Date('2026-11-06T04:00:01.000Z'));
      await page.route((u) => u.pathname === '/api/orders/verify-personal-code', (r) => r.fulfill({ json: { unlocked: press === 'reach' } }));
    }
    await page.goto(`/buy/success?${query}`, { waitUntil: 'load', timeout: 60_000 });
    if (press) await page.clock.runFor(2_000); // the paused clock holds the screen transition: let it finish before looking
    await page.locator('[data-buy-success]').waitFor({ timeout: 30_000 });
    if (press) {
      await page.waitForFunction(() => {
        const el = document.querySelector('[data-unlock-press]');
        return !!el && Object.keys(el).some((k) => k.startsWith('__reactFiber'));
      });
      await page.locator('[data-unlock-press]').click();
      if (advance) await page.clock.runFor(advance);
    }
    if (name === 'goodbye') await page.locator('[data-success="goodbye"]').waitFor();
    else await page.locator(`[data-buy-success="${state}"]`).waitFor();
    await shot(page, `kiosk-buy-success-${name}`);
  });
}
