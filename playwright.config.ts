import { defineConfig, devices } from '@playwright/test';

/**
 * Root-level Playwright config for the UniThrift redesign.
 *
 * This lives at the repo root rather than inside one app because there are THREE
 * deployed Next.js apps (client/shop, client/admin, client/kiosk) plus the Express API,
 * and the suite has to boot and screenshot all of them.
 * See docs/decisions/client-app-topology.md.
 *
 * Every output path is redirected into design/ per FOLDER-STRUCTURE.md §1 — Playwright's
 * own defaults (test-results/, playwright-report/) must never coexist with that layout.
 */

const SHOP_URL = process.env.SHOP_URL ?? 'http://localhost:3000';
const API_URL = process.env.API_URL ?? 'http://localhost:3001';
const ADMIN_URL = process.env.ADMIN_URL ?? 'http://localhost:3002';
const KIOSK_URL = process.env.KIOSK_URL ?? 'http://localhost:3003';

/** Boot each app in QA mode so AnimatedBackground (Phase 1 §1.4) freezes deterministically. */
const qaEnv = { NEXT_PUBLIC_QA_MODE: '1' };

/** Turbopack cold-starts are slow; a Next dev server needs real headroom here. */
const WEB_SERVER_TIMEOUT = 180_000;

export default defineConfig({
  testDir: './qa/tests',

  // FOLDER-STRUCTURE.md §1: exactly one home for screenshots, not two.
  snapshotDir: './design/baselines',
  outputDir: './design/screenshots/test-runs',
  reporter: [
    ['html', { outputFolder: './design/qa-report', open: 'never' }],
    ['list'],
  ],

  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,

  expect: {
    toHaveScreenshot: {
      // Phase 5 §5.3: start loose, tighten once the suite is stable. Font antialiasing
      // and subpixel rendering drift between runs; zero-tolerance diffing is noise.
      maxDiffPixelRatio: 0.02,
    },
  },

  use: {
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },

  projects: [
    {
      name: 'shop-desktop',
      testIgnore: ['**/api-audit/**', '**/admin-*.spec.ts', '**/kiosk-*.spec.ts'],
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 }, baseURL: SHOP_URL },
    },
    {
      name: 'admin-desktop',
      testMatch: ['**/admin-*.spec.ts'],
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 }, baseURL: ADMIN_URL },
    },
    {
      name: 'kiosk',
      testMatch: ['**/kiosk-*.spec.ts'],
      use: {
        ...devices['Desktop Chrome'],
        // PLACEHOLDER until the real kiosk panel resolution is confirmed in Phase 0 §0.5.
        // Phase 5 §5.1 requires replacing this with the measured value, not leaving a guess.
        viewport: { width: 1080, height: 1920 },
        isMobile: false,
        hasTouch: true,
        baseURL: KIOSK_URL,
      },
    },
    {
      name: 'api-audit',
      testMatch: ['**/api-audit/**/*.spec.ts'],
      // rate-limit.spec.ts needs a server WITHOUT the RATE_LIMIT_DISABLED bypass that the
      // rest of the audit requires, so it runs from its own script instead.
      testIgnore: ['**/api-audit/rate-limit.spec.ts'],
      use: { baseURL: API_URL },
    },
    {
      name: 'api-ratelimit',
      testMatch: ['**/api-audit/rate-limit.spec.ts'],
      use: { baseURL: API_URL },
    },
  ],

  webServer: [
    {
      // The API the api-audit project exercises. RATE_LIMIT_DISABLED is a dev-only,
      // production-impossible bypass (server/src/index.ts) — without it the audit's 150+
      // requests trip the 100-req/15-min limiter and the run becomes a study of its own
      // rate limiter. The limits themselves are verified by the api-ratelimit project.
      command: 'npm run dev --prefix server',
      url: `${API_URL}/api/health`,
      reuseExistingServer: !process.env.CI,
      timeout: WEB_SERVER_TIMEOUT,
      stdout: 'pipe',
      env: { RATE_LIMIT_DISABLED: '1' },
    },
    {
      command: 'npm run dev --prefix client/shop',
      url: SHOP_URL,
      reuseExistingServer: !process.env.CI,
      timeout: WEB_SERVER_TIMEOUT,
      stdout: 'pipe',
      env: qaEnv,
    },
    {
      command: 'npm run dev --prefix client/admin',
      url: ADMIN_URL,
      reuseExistingServer: !process.env.CI,
      timeout: WEB_SERVER_TIMEOUT,
      stdout: 'pipe',
      env: qaEnv,
    },
    {
      command: 'npm run dev --prefix client/kiosk',
      url: KIOSK_URL,
      reuseExistingServer: !process.env.CI,
      timeout: WEB_SERVER_TIMEOUT,
      stdout: 'pipe',
      env: qaEnv,
    },
  ],
});
