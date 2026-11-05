import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Page, expect } from '@playwright/test';

export const API_URL = process.env.API_URL ?? 'http://localhost:3001';

/** Seeded by server/prisma/seed.ts + seed-dev-fixtures.ts — see qa/tests/api-audit/_helpers.ts. */
const ACCOUNTS = {
  buyer: { email: 'buyer@demo.com', password: 'Demo1234!' },
  seller: { email: 'seller@demo.com', password: 'Demo1234!' },
  // Has real purchase/wallet history (buyer@demo.com has none) — needed for /history,
  // /wallet, /refunds/new to show real content instead of an empty state.
  history: { email: 'student02@demo.uclm.edu.ph', password: 'Demo1234!' },
  // Seeded seller with real sales (seller@demo.com has none locally).
  sales: { email: 'student10@demo.uclm.edu.ph', password: 'Demo1234!' },
  admin: { email: 'admin@unithrift.edu.ph', password: process.env.ADMIN_PASSWORD ?? 'AdminPassword123!' },
} as const;

export type AccountRole = keyof typeof ACCOUNTS;

/**
 * A real UI login, fresh for every call — deliberately NOT a shared/saved storageState.
 * Measured as necessary while building this suite: server/src/services/authService.ts's
 * refresh-token rotation (every /api/auth/refresh call deletes the token row it used and
 * issues a new one) means two tests sharing one saved cookie jar race to consume it —
 * whichever test's silent-refresh call lands second gets a stale, already-deleted token
 * and silently renders its page logged out. A fresh login per test avoids the race
 * entirely: each test gets its own private cookie jar with nothing else touching it.
 * Same pattern qa/scripts/screenshot.ts's own signIn() already uses.
 */
export async function loginAs(page: Page, role: AccountRole, loginPath = '/auth/login') {
  const account = ACCOUNTS[role];
  await page.goto(loginPath, { waitUntil: 'load', timeout: 60_000 });
  const emailLabel = role === 'admin' ? 'Email address' : 'Email';
  await page.getByLabel(new RegExp(`^${emailLabel}\\s*\\*?$`)).fill(account.email);
  await page.getByLabel(/^Password\s*\*?$/).fill(account.password);
  await page.getByRole('button', { name: /Log in|Sign in to Admin/ }).click();
  await page
    .waitForURL((u) => !u.pathname.startsWith('/auth/login'), { timeout: 15_000 })
    .catch(() => {
      throw new Error(`loginAs(${role}) did not navigate away from ${loginPath} — is the local dev DB seeded?`);
    });
}

/**
 * Same settle sequence qa/scripts/screenshot.ts already measured as necessary (Phase 2
 * §2.1's /auth/register finding: real DOM content can sit at opacity:0 for ~300-800ms
 * during a mount fade-in, and web-font swaps shift layout after `load`). Centralised here
 * so every visual spec waits the same way instead of each guessing its own number.
 *
 * Also waits out admin's whole-page auth gate (client/admin/components/unithrift/
 * shell-nav.tsx: `if (loading || !user) return <...Checking your session…...>`) —
 * measured as a real flake, not assumed: two admin baselines came back near-100% "diff"
 * on an unrelated re-run with zero app changes in between, because one capture landed
 * while that gate's own async silentRefresh()+/auth/me round trip was still in flight,
 * replacing the ENTIRE page with this loading state rather than a small overlay. A fixed
 * 1000ms settle isn't reliable here — the round trip competes with however many other
 * parallel tests are hammering the same dev API at that moment. Waiting for the text to
 * be gone (a no-op, resolves immediately, on any page that never shows it) is what
 * actually fixed it.
 */
export async function settle(page: Page) {
  // Park the pointer off every control. Measured on kiosk /buy/confirm: the previous page's
  // click left it over the next page's Confirm button, so the baseline caught HeroUI's hover
  // opacity (0.9 dark, 0.8 light) instead of the resting colour.
  await page.mouse.move(0, 0);
  await page.getByText(/Checking your session/).waitFor({ state: 'hidden', timeout: 15_000 }).catch(() => {});
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(1000);
}

/**
 * Navigates, settles, and diffs against the Phase 5 baseline for `name`.
 *
 * `maskTableBody: true` masks every `table tbody` on the page — for admin list/table
 * routes whose real rows churn constantly from OTHER suites in this same shared dev DB
 * (qa/tests/api-audit/_helpers.ts's registerThrowawaySeller/Buyer create real, mostly
 * never-cleaned-up accounts; item-creation.spec.ts, manual-topup.spec.ts etc. do the
 * same). Measured, not assumed: the first real run of admin-visual.spec.ts's /users
 * genuinely diffed row-for-row between two back-to-back runs with no app change in
 * between — exactly the "don't diff against real fluctuating...data" case Phase 5 §5.3
 * calls out by name. Masking the body keeps the regression check meaningful (header,
 * filters, empty/column layout, chrome) without false-failing on legitimate data churn.
 */
export async function expectRouteScreenshot(
  page: Page,
  path: string,
  name: string,
  opts: { maskTableBody?: boolean; fullPage?: boolean } = {},
) {
  await page.goto(path, { waitUntil: 'load', timeout: 60_000 });
  await settle(page);
  const mask = opts.maskTableBody ? [page.locator('table tbody')] : undefined;
  await expect(page).toHaveScreenshot(name, { fullPage: opts.fullPage ?? true, mask });
}

/**
 * Phase 5B §5B.5 — a baseline for a page's in-component LOADING state, not its loaded one.
 * Holds the page's own data request open (never fulfilled) so the state stays up instead
 * of flashing past, waits for its `role="status"` region, then settles and diffs like any
 * other route. Deterministic under QA mode by construction: <LoadingMark/> holds its
 * Lottie on a fixed still frame there, and theme.css pauses the skeleton sweep and the
 * chip entrance — the same freeze every other animation in this suite already relies on.
 */
export async function expectLoadingStateScreenshot(page: Page, path: string, holdGlob: string, name: string, busySelector = '[role="status"][aria-busy="true"]') {
  await page.route(holdGlob, () => {
    /* never fulfilled: keeps the loading state on screen */
  });
  await page.goto(path, { waitUntil: 'load', timeout: 60_000 });
  await page.locator(busySelector).first().waitFor({ state: 'visible', timeout: 20_000 });
  await settle(page);
  await expect(page).toHaveScreenshot(name, { fullPage: true });
}

/**
 * A frozen real API response from qa/fixtures/visual/ (written by
 * qa/scripts/capture-visual-fixtures.ts). For routes whose live data moves between runs
 * with no app change: a chart window ending today, a "newest item", a wishlist count.
 */
export function visualFixture<T = any>(name: string): T {
  return JSON.parse(readFileSync(join(__dirname, '..', '..', 'fixtures', 'visual', name), 'utf8'));
}

/**
 * Serves `name` for the request whose path + query is exactly `path` (e.g.
 * '/api/reports/daily?days=30'), the /money pattern in admin-visual.spec.ts. Matched on the
 * parsed URL, not a glob: a `?` in a Playwright glob is not reliably a literal.
 */
export async function serveFixture(page: Page, path: string, name: string) {
  const body = visualFixture(name);
  await page.route((url) => url.pathname + url.search === path, (route) => route.fulfill({ json: body }));
}

async function apiJson(path: string, init?: RequestInit) {
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
  });
  return { status: res.status, json: await res.json().catch(() => ({})) };
}

/** A real order id the seeded `student02@demo.uclm.edu.ph` account actually bought, for /refunds/new. */
export async function realHistoryOrderId(): Promise<string> {
  const login = await apiJson('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'student02@demo.uclm.edu.ph', password: 'Demo1234!' }),
  });
  expect(login.status, 'login as the seeded demo history account').toBe(200);
  const auth = { Authorization: `Bearer ${login.json.accessToken}` };

  const purchases = await apiJson('/api/orders/my/purchases', { headers: auth });
  const list = purchases.json.orders ?? purchases.json;
  expect(Array.isArray(list) && list.length > 0, 'the seeded demo history account should have real purchases').toBeTruthy();
  return list[0].id;
}
