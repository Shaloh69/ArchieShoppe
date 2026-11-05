import { shot, test } from '../_redesign';

/**
 * elements/qr-code (kiosk, Phase 5D): active (lg, md), loading, unavailable and the configured shop URL, at the kiosk's
 * 1080x1920 portrait with the reduced-motion twin. The "configured" cell is masked: its URL is per environment.
 * Reference: design/references/elements/qr-code/
 */

test('qr block harness', { tag: '@elements/qr-code' }, async ({ page }) => {
  await page.goto('/harness/elements/qr-code', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-harness-ready]').waitFor();
  await page.locator('[data-cell="active"] [data-qr-state="active"]').waitFor();
  await page.locator('[data-cell="active-md"] [data-qr-state="active"]').waitFor();
  await page.evaluate(() => document.fonts.ready);
  await shot(page, 'kiosk-elements-qr-code', { mask: [page.locator('[data-cell="configured"] .qr-block')] });
});
