import { test, expect } from '@playwright/test';

/**
 * Phase 0 §0.0 smoke spec.
 *
 * Purpose is narrow and deliberate: prove the whole pipeline (install → config → boot →
 * screenshot) actually works end to end before any later phase relies on it. It asserts
 * that each of the three deployed apps serves a document and renders a <body>, and drops
 * one screenshot per app into design/screenshots/.
 *
 * It does NOT assert on content — content is what Phases 2 and 5 rebuild and diff.
 */

const APPS = [
  { name: 'shop', url: process.env.SHOP_URL ?? 'http://localhost:3000' },
  { name: 'admin', url: process.env.ADMIN_URL ?? 'http://localhost:3002' },
  { name: 'kiosk', url: process.env.KIOSK_URL ?? 'http://localhost:3003' },
];

for (const app of APPS) {
  test(`${app.name} boots and renders its root route`, async ({ page }) => {
    const response = await page.goto(app.url, { waitUntil: 'domcontentloaded' });

    // A Next.js app that boots but throws during render still returns 200 with an error
    // overlay, so check both the status and that something actually painted.
    expect(response?.status(), `${app.name} should serve its root route`).toBeLessThan(400);
    await expect(page.locator('body')).toBeVisible();

    await page.screenshot({
      path: `design/screenshots/smoke-${app.name}.png`,
      fullPage: true,
    });
  });
}
