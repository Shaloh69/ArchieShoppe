import { defineConfig, devices } from '@playwright/test';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

/**
 * Where tests may run (owner 2026-11-10: "I dont want the dev servers to be here on this pc Spread them to the kiosk pc and
 * server pc"; docs/decisions/dev-servers-on-server.md). Playwright runs on the PC where the dev apps run, never on the dev PC:
 * `npm run on-server -- ...` (shop, admin) and `npm run on-kiosk -- ...` (kiosk) set UNITHRIFT_TEST_HOST there. Without it
 * the run is refused, so nothing (no test browser, no webServer) starts on the dev PC by habit. UNITHRIFT_TEST_HOST=here is
 * the deliberate override, for the owner to choose.
 */
if (!process.env.UNITHRIFT_TEST_HOST) {
  throw new Error(
    'Playwright runs where the dev apps run, not on this PC (owner 2026-11-10). Use:\n' +
      '  npm run on-server -- npx playwright test ...   (shop, admin)\n' +
      '  npm run on-kiosk  -- npx playwright test ...   (kiosk)\n' +
      'docs/decisions/dev-servers-on-server.md',
  );
}

/**
 * DEV_REMOTE=1: test against the dev stack on the server PC (owner 2026-11-09,
 * docs/decisions/dev-servers-on-server.md) instead of local dev servers. Loads the gitignored
 * .env.devserver (SHOP_URL, ADMIN_URL, KIOSK_URL, API_URL, DATABASE_URL, PW_WEB_SERVERS=none) into
 * process.env without overriding anything already set. The config is evaluated in every worker,
 * so the works helper's DATABASE_URL reaches the workers too. Run `npm run dev:sync` first.
 */
const DEV_REMOTE = process.env.DEV_REMOTE === '1';
if (DEV_REMOTE) {
  const file = path.join(__dirname, '.env.devserver');
  if (!existsSync(file)) throw new Error('DEV_REMOTE=1 but .env.devserver is missing (docs/decisions/dev-servers-on-server.md)');
  for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = /^([A-Z0-9_]+)=(.*)$/.exec(line.trim());
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^"(.*)"$/, '$1');
  }
}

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

/**
 * Phase 5D §5D.1: the redesign's visual projects, one per app per viewport (CLAUDE.md §1.2).
 * Specs live in qa/tests/visual/redesign/<app>/<kind>-<item>.visual.spec.ts and run at every
 * viewport their app ships at. The 2% tolerance of the projects above hid real changes three
 * times in October (shop browse going from 4 items to 1 passed), so these use 0.005.
 * Baselines: design/baselines/redesign/<app>/<spec file>/<name>-<project>.png.
 */
const REDESIGN_VIEWPORTS = {
  shop: [
    { width: 390, height: 844 },
    { width: 768, height: 1024 },
    { width: 1440, height: 900 },
  ],
  admin: [
    { width: 390, height: 844 },
    { width: 768, height: 1024 },
    { width: 1440, height: 900 },
  ],
  kiosk: [{ width: 1080, height: 1920 }],
} as const;

const APP_URLS = { shop: SHOP_URL, admin: ADMIN_URL, kiosk: KIOSK_URL } as const;

const REDESIGN_MAX_DIFF_PIXEL_RATIO = 0.005;

const redesignVisualProjects = (Object.keys(REDESIGN_VIEWPORTS) as (keyof typeof REDESIGN_VIEWPORTS)[]).flatMap((app) =>
  REDESIGN_VIEWPORTS[app].map((viewport) => ({
    name: `rd-${app}-${viewport.width}`,
    testDir: `./qa/tests/visual/redesign/${app}`,
    testMatch: ['**/*.visual.spec.ts'],
    snapshotPathTemplate: `{snapshotDir}/redesign/${app}/{testFileName}/{arg}-{projectName}{ext}`,
    expect: { toHaveScreenshot: { maxDiffPixelRatio: REDESIGN_MAX_DIFF_PIXEL_RATIO } },
    use: {
      ...devices['Desktop Chrome'],
      viewport,
      // The kiosk is a touch panel; phones are touch too, but Desktop Chrome with a narrow
      // viewport keeps hover states capturable for the element harnesses.
      hasTouch: app === 'kiosk',
      baseURL: APP_URLS[app],
    },
  })),
);

/** Phase 5D: every item's "works" spec, end to end against the real local API and DB. */
const worksProjects = (Object.keys(APP_URLS) as (keyof typeof APP_URLS)[]).map((app) => ({
  name: `works-${app}`,
  testDir: `./qa/tests/works/${app}`,
  testMatch: ['**/*.works.spec.ts'],
  use: {
    ...devices['Desktop Chrome'],
    viewport: app === 'kiosk' ? { width: 1080, height: 1920 } : { width: 1440, height: 900 },
    hasTouch: app === 'kiosk',
    baseURL: APP_URLS[app],
  },
}));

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
    // http://<tailscale ip> is not a secure context the way http://localhost is, so clipboard
    // writes and crypto.randomUUID would fail only because the app is remote. Chromium is told
    // to treat exactly the dev stack's origins as secure; local runs are unchanged.
    ...(DEV_REMOTE
      ? { launchOptions: { args: [`--unsafely-treat-insecure-origin-as-secure=${[SHOP_URL, ADMIN_URL, KIOSK_URL, API_URL].join(',')}`] } }
      : {}),
  },

  projects: [
    {
      name: 'shop-desktop',
      testIgnore: ['**/api-audit/**', '**/admin-*.spec.ts', '**/kiosk-*.spec.ts', '**/visual/**', '**/works/**'],
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 }, baseURL: SHOP_URL },
    },
    {
      name: 'admin-desktop',
      testMatch: ['**/admin-*.spec.ts'],
      testIgnore: ['**/visual/**', '**/works/**'],
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 }, baseURL: ADMIN_URL },
    },
    {
      name: 'kiosk',
      testMatch: ['**/kiosk-*.spec.ts'],
      testIgnore: ['**/visual/**', '**/works/**'],
      use: {
        ...devices['Desktop Chrome'],
        // Still a placeholder (Phase 5 §5.1): the real kiosk panel's native resolution was
        // never measured — the kiosk PC (desktop-plnv8vd) is offline as of this check
        // (tailscale status: "active; ... offline, last seen 4h ago") and the hardware audit
        // never captured EDID/display-mode data either. 1080x1920 portrait is a deliberate,
        // long-standing working assumption (used by every kiosk screenshot/capture tool in
        // this repo already — docs/CLAUDE-CODE-PLAYBOOK.md G8), not a newly-confirmed value.
        // Replace this with a real measurement next time the kiosk PC is reachable
        // (System.Windows.Forms.Screen::AllScreens over SSH is the quickest way).
        viewport: { width: 1080, height: 1920 },
        isMobile: false,
        hasTouch: true,
        baseURL: KIOSK_URL,
      },
    },
    {
      // Phase 5 §5.3/§5.4: the visual regression suite. Each authenticated test logs in
      // fresh for itself (qa/tests/visual/_visual-helpers.ts's loginAs(), the same real-UI-
      // login pattern qa/scripts/screenshot.ts already uses) rather than sharing one saved
      // storageState across tests — measured as necessary, not a style choice: refresh
      // tokens rotate server-side on use (server/src/services/authService.ts deletes the row
      // on every /api/auth/refresh call and issues a new one), so two tests sharing one
      // storageState file raced to consume it and whichever lost silently rendered its page
      // logged out. A fresh login per test gives each test its own private cookie jar, so
      // there is nothing left to race over.
      name: 'visual-shop',
      testDir: './qa/tests/visual',
      testMatch: ['shop-visual.spec.ts'],
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 }, baseURL: SHOP_URL },
    },
    {
      name: 'visual-admin',
      testDir: './qa/tests/visual',
      testMatch: ['admin-visual.spec.ts'],
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 }, baseURL: ADMIN_URL },
    },
    {
      name: 'visual-kiosk',
      testDir: './qa/tests/visual',
      testMatch: ['kiosk-visual.spec.ts'],
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1080, height: 1920 }, // same placeholder/caveat as the 'kiosk' project above
        isMobile: false,
        hasTouch: true,
        baseURL: KIOSK_URL,
      },
    },
    ...redesignVisualProjects,
    ...worksProjects,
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

  // PW_WEB_SERVERS=api,shop names the dev servers Playwright may start itself. Unset starts NONE (owner 2026-11-10: dev
  // servers run as scheduled tasks on the server PC and the kiosk PC, started with `npm run dev:server`, never by a test run).
  webServer: [
    {
      name: 'api',
      // The API the api-audit project exercises. RATE_LIMIT_DISABLED is a dev-only,
      // production-impossible bypass (server/src/index.ts) — without it the audit's 150+
      // requests trip the 100-req/15-min limiter and the run becomes a study of its own
      // rate limiter. The limits themselves are verified by the api-ratelimit project.
      command: 'npm run dev --prefix server',
      url: `${API_URL}/api/health`,
      reuseExistingServer: !process.env.CI,
      timeout: WEB_SERVER_TIMEOUT,
      stdout: 'pipe' as const,
      env: { RATE_LIMIT_DISABLED: '1' },
    },
    {
      name: 'shop',
      command: 'npm run dev --prefix client/shop',
      url: SHOP_URL,
      reuseExistingServer: !process.env.CI,
      timeout: WEB_SERVER_TIMEOUT,
      stdout: 'pipe' as const,
      env: qaEnv,
    },
    {
      name: 'admin',
      command: 'npm run dev --prefix client/admin',
      url: ADMIN_URL,
      reuseExistingServer: !process.env.CI,
      timeout: WEB_SERVER_TIMEOUT,
      stdout: 'pipe' as const,
      env: qaEnv,
    },
    {
      name: 'kiosk',
      command: 'npm run dev --prefix client/kiosk',
      url: KIOSK_URL,
      reuseExistingServer: !process.env.CI,
      timeout: WEB_SERVER_TIMEOUT,
      stdout: 'pipe' as const,
      env: qaEnv,
    },
  ].filter((w) => (process.env.PW_WEB_SERVERS ?? '').split(',').includes(w.name)),
});
