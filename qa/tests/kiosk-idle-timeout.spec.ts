import { test, expect } from '@playwright/test';

/**
 * Phase 5 §5.3 — "Kiosk routes: additionally test the idle-timeout reset (4.1) ... as
 * FUNCTIONAL Playwright tests, not just screenshots — motion correctness needs behavioral
 * assertions, not just a static image." A screenshot of /welcome proves nothing about
 * whether the 45s guard (client/kiosk/components/unithrift/kiosk-idle-guard.tsx) actually
 * fires or actually logs out — only a real, timed wait does.
 *
 * Phase 4 §4.1 found and fixed a real privacy bug here: the guard used to navigate back to
 * /welcome on timeout WITHOUT calling logout(), so the next person in line on this shared
 * public device could inherit the previous buyer's still-authenticated session. That fix
 * was verified manually in the session that made it, but never pinned as a permanent
 * regression test — this is that test. Real time, not mocked: `useIdleTimeout` is a plain
 * `window.setTimeout` with no test-mode override, and this project has consistently found
 * mocked-timer tests less trustworthy than the real thing for exactly this class of bug
 * (every kiosk-*-flow.spec.ts in this directory drives real clicks against a real API
 * rather than stubbing). ~50s runtime is an acceptable cost for a suite meant to run after
 * a page-level change, not on every keystroke.
 */

const API_URL = process.env.API_URL ?? 'http://localhost:3001';
const IDLE_TIMEOUT_MS = 45_000;

async function apiJson(path: string, init?: RequestInit) {
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
  });
  return { status: res.status, json: await res.json().catch(() => ({})) };
}

test('kiosk idle timeout logs the buyer out for real, not just navigates away (no leaked session for the next person)', async ({ page }) => {
  // Default 30s test timeout is shorter than the real 45s guard this test deliberately
  // waits out — not a flake, the real wait itself is the point of this test.
  test.setTimeout(90_000);

  const rnd = Math.random().toString(36).slice(2, 8);
  const buyerEmail = `kiosk-idle-e2e-${rnd}@demo.uclm.edu.ph`;
  const password = 'KioskIdleE2e123!';
  // A distinctive, improbable-to-coincidentally-match balance — the test's actual proof
  // that /buy/browse is (or isn't) still rendering this specific buyer's real session.
  const fundedPesos = 437;

  await apiJson('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ email: buyerEmail, password, fullName: 'Idle Timeout E2E', role: 'BUYER' }),
  });
  const login = await apiJson('/api/auth/login', { method: 'POST', body: JSON.stringify({ email: buyerEmail, password }) });
  const buyerAuth = { Authorization: `Bearer ${login.json.accessToken}` };

  const created = await apiJson('/api/wallet/top-up', {
    method: 'POST',
    headers: buyerAuth,
    body: JSON.stringify({ amount: fundedPesos * 100 }),
  });
  const adminLogin = await apiJson('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'admin@unithrift.edu.ph', password: process.env.ADMIN_PASSWORD ?? 'AdminPassword123!' }),
  });
  const adminAuth = { Authorization: `Bearer ${adminLogin.json.accessToken}` };
  await apiJson(`/api/wallet/admin/top-ups/${created.json.id}/approve`, {
    method: 'POST',
    headers: adminAuth,
    body: JSON.stringify({}),
  });

  // ── Real browser: log in on the kiosk, confirm the real funded session is live. ──
  await page.goto('/buy/login');
  await page.getByLabel('Email', { exact: true }).fill(buyerEmail);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();

  await expect(page).toHaveURL(/\/buy\/browse/, { timeout: 15_000 });
  // The rebuilt /buy/browse (Phase 5D) shows the wallet with its centavos, on data-balance.
  await expect(page.locator('[data-balance]')).toHaveAttribute('data-balance', Number(fundedPesos).toFixed(2), { timeout: 10_000 });

  // ── Genuinely idle: no mouse move, no key, no touch, no click — exactly the events
  // useIdleTimeout resets on. A real wait past the real 45s guard, not a mocked clock. ──
  await page.waitForTimeout(IDLE_TIMEOUT_MS + 3_000);

  await expect(page).toHaveURL(/\/welcome/, { timeout: 10_000 });

  // ── The actual privacy assertion: the NEXT visit to /buy/browse must not still be this
  // buyer's session. A navigate-only "fix" would still show the real balance here; a real
  // logout() means silentRefresh() now fails, and the rebuilt screen sends a signed-out
  // visitor to /buy/login (the old one drew "₱0" instead). ──
  await page.goto('/buy/browse');
  await page.waitForURL('**/buy/login', { timeout: 15_000 });
  await expect(page.locator('[data-balance]')).toHaveCount(0);
});
