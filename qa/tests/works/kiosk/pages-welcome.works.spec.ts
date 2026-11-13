import { test, expect, db } from '../_works';
import type { Page } from '@playwright/test';

/**
 * pages/kiosk-welcome (Phase 5D), against the real local API and DB on the real /welcome route. Reference:
 * design/references/pages/kiosk-welcome/
 *
 *   1  the locker strip is the DB's: each cell's word follows its slot's status, "N of 6 free" counts EMPTY, and an admin's
 *      status change shows after a reload (restored afterwards)
 *   2  the attract loop shows the admin's slides: its first message is the first active row's; with that row switched off
 *      the loop starts on the next one, the newest real listings (restored afterwards)
 *   3  a touch on the loop brings up CHOOSE; the four tasks open their flows; Back to the start and 30 s without a touch
 *      both return to IDLE; How it works opens the gated overlay; Help is /help
 *   4  a session restored by the refresh cookie on a full reload is signed out by this screen (cookie revoked)
 *   5  the API failing: the strip says so and every task still works
 */

const ready = async (page: Page) => page.locator('[data-welcome-ready]').waitFor({ timeout: 30_000 });

async function wake(page: Page) {
  await page.locator('.aloop-slide').click();
  await expect(page.locator('[data-welcome="choose"]')).toBeVisible({ timeout: 5_000 });
}

const WORD: Record<string, string> = { EMPTY: 'Free', UNLOCKED: 'Open now', ERROR: 'Closed', OUT_OF_SERVICE: 'Closed' };

test('the locker strip is the DB: words, the free count, and an admin change', async ({ page, api, world }) => {
  const check = async () => {
    const slots: { slotId: string; status: string }[] = (await (await api.get('/api/lockers')).json()).slots;
    await page.goto('/welcome', { waitUntil: 'load' });
    await ready(page);
    await expect(page.locator('[data-locker]')).toHaveCount(slots.length);
    for (const s of slots) await expect(page.locator(`[data-locker="${s.slotId}"]`)).toContainText(WORD[s.status] ?? 'In use');
    const free = slots.filter((s) => s.status === 'EMPTY').length;
    await expect(page.locator('[data-lockers-free]')).toHaveText(`${free} of ${slots.length} free`);
    // And the DB agrees with the API.
    const rows: { slotId: string; status: string }[] = await db().lockerSlot.findMany({ select: { slotId: true, status: true } });
    expect(rows.filter((r) => r.status === 'EMPTY').length).toBe(free);
    return slots;
  };

  const slots = await check();
  const target = slots.find((s) => s.status === 'EMPTY');
  test.skip(!target, 'no EMPTY slot to flip');
  const admin = await world.asAdmin();
  try {
    expect((await api.patch(`/api/lockers/${target!.slotId}/status`, { headers: admin, data: { status: 'OUT_OF_SERVICE' } })).status()).toBe(200);
    await check();
    await expect(page.locator(`[data-locker="${target!.slotId}"]`)).toHaveAttribute('data-tone', 'closed');
  } finally {
    await api.patch(`/api/lockers/${target!.slotId}/status`, { headers: admin, data: { status: 'EMPTY' } });
  }
  await check();
});

test('the attract loop shows the admin slides, in order, and follows a switched-off row', async ({ page, api, world }) => {
  const admin = await world.asAdmin();
  const all: { id: string; kind: string; order: number; active: boolean; heading: string; content: any }[] = (
    await (await api.get('/api/kiosk-ad-slides/all', { headers: admin })).json()
  ).slides;
  const active = all.filter((s) => s.active).sort((a, b) => a.order - b.order);
  test.skip(active.length < 2, 'needs two active slides');

  const firstTitle = (s: (typeof active)[number]) => (s.kind === 'HOW_IT_WORKS' ? s.content.steps[0].title : s.kind === 'SAFETY' ? s.content.title ?? s.heading : s.heading);

  await page.goto('/welcome', { waitUntil: 'load' });
  await ready(page);
  // QA mode holds the loop on its first slide.
  await expect(page.locator('.aloop-title')).toHaveText(firstTitle(active[0]));

  try {
    expect((await api.patch(`/api/kiosk-ad-slides/${active[0].id}`, { headers: admin, data: { active: false } })).status()).toBe(200);
    await page.reload({ waitUntil: 'load' });
    await ready(page);
    await expect(page.locator('.aloop-title')).toHaveText(firstTitle(active[1]));
    if (active[1].kind === 'RECENT_ITEMS') {
      const limit = Number(active[1].content?.limit ?? 4);
      const newest: { id: string }[] = (await (await api.get(`/api/items?sortBy=newest&limit=${limit}`)).json()).items;
      const shown = await page.locator('[data-recent-item]').evaluateAll((els) => els.map((e) => e.getAttribute('data-recent-item')));
      expect(shown).toEqual(newest.slice(0, 3).map((i) => i.id));
    }
  } finally {
    await api.patch(`/api/kiosk-ad-slides/${active[0].id}`, { headers: admin, data: { active: true } });
  }
});

test('a touch brings up the tasks; each opens its flow; back to the start, by button and after 30 s', async ({ page }) => {
  await page.clock.install();
  await page.goto('/welcome', { waitUntil: 'load' });
  await ready(page);
  await expect(page.locator('[data-welcome="idle"]')).toBeVisible();
  await expect(page.locator('a[href="/help"]')).toBeVisible();

  await wake(page);
  const tasks = page.locator('[data-task]');
  await expect(tasks).toHaveCount(4);
  expect(await tasks.evaluateAll((els) => els.map((e) => e.getAttribute('href')))).toEqual(['/buy', '/sell/code', '/return', '/buy/login']);

  // Back to the start.
  await page.locator('[data-welcome-back]').click();
  await expect(page.locator('[data-welcome="idle"]')).toBeVisible();

  // 30 s without a touch returns to IDLE; a touch re-arms the timer.
  await wake(page);
  await page.clock.runFor(20_000);
  await page.locator('.wl-choose-head').click();
  await page.clock.runFor(20_000);
  await expect(page.locator('[data-welcome="choose"]'), 'a touch at 20 s re-armed the 30 s timer').toBeVisible();
  await page.clock.runFor(11_000);
  await expect(page.locator('[data-welcome="idle"]')).toBeVisible();

  // How it works opens the gated overlay and closes again.
  await wake(page);
  await page.getByRole('button', { name: 'How it works' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeHidden();

  // Each task opens its flow (the real screens).
  for (const [key, path] of [['pickup', '/buy'], ['dropoff', '/sell/code'], ['return', '/return'], ['shop', '/buy/login']] as const) {
    await page.goto('/welcome', { waitUntil: 'load' });
    await ready(page);
    await wake(page);
    await page.locator(`[data-task="${key}"]`).click();
    await page.waitForURL((u) => u.pathname === path, { timeout: 15_000 });
  }
});

test('a session the refresh cookie restores on reload is signed out here', async ({ page, buyer }) => {
  await page.goto('/buy/login', { waitUntil: 'load' });
  await page.getByLabel('Email', { exact: true }).fill(buyer.email);
  await page.getByLabel('Password', { exact: true }).fill(buyer.password);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.waitForURL('**/buy/browse', { timeout: 15_000 });
  const cookies = await page.context().cookies();
  expect(cookies.length, 'login set a refresh cookie').toBeGreaterThan(0);

  // A full reload onto /welcome (a kiosk browser restart): the cookie would restore the buyer a moment after mount.
  const logout = page.waitForResponse((r) => r.url().includes('/api/auth/logout'), { timeout: 15_000 });
  await page.goto('/welcome', { waitUntil: 'load' });
  await ready(page);
  expect((await logout).ok()).toBe(true);

  // The session is gone for good: the refresh cookie no longer refreshes, and a later screen's own session restore fails.
  const refresh = await page.request.post('/api/auth/refresh');
  expect(refresh.status(), 'the refresh cookie was revoked').not.toBe(200);
  // (Every screen restores a session with POST /api/auth/refresh on load, and asks /me only when that succeeds.)
  const restore = page.waitForResponse((r) => r.url().includes('/api/auth/refresh'), { timeout: 15_000 });
  await page.goto('/buy/browse', { waitUntil: 'load' });
  expect((await restore).ok(), 'no session to restore on the next screen').toBe(false);
});

test('the API failing: the strip says so and the tasks still work', async ({ page }) => {
  await page.route((u) => u.pathname === '/api/lockers', (r) => r.fulfill({ status: 500, json: { message: 'Internal server error' } }));
  await page.route((u) => u.pathname === '/api/kiosk-ad-slides', (r) => r.fulfill({ status: 500, json: { message: 'Internal server error' } }));
  await page.goto('/welcome', { waitUntil: 'load' });
  await page.locator('[data-welcome-ready="failed"]').waitFor({ timeout: 30_000 });
  await expect(page.getByText('Locker status is not available right now. Every task still works.')).toBeVisible();
  // The fallback slides keep the loop going.
  await expect(page.locator('.aloop-title')).toHaveText('List & rent a locker');
  await wake(page);
  await page.locator('[data-task="pickup"]').click();
  await page.waitForURL((u) => u.pathname === '/buy', { timeout: 15_000 });
});

// 2026-11-13 (owner, live kiosk): "Help is stuck at step 1, even when I click Next it goes back to 1". Every touch on this screen
// re-renders it, which handed the overlay a new onClose and reset its step. On the real screen (the harness has a still parent).
test('How it works: Next keeps its step on the real Welcome screen, Back and Escape still work', async ({ page }) => {
  await page.goto('/welcome', { waitUntil: 'load' });
  await ready(page);
  await wake(page);
  await page.getByRole('button', { name: /how it works/i }).click();
  await expect(page.locator('[data-hiw-count]')).toHaveText('Step 1 of 4');
  await page.locator('[data-hiw-next]').click();
  await expect(page.locator('[data-hiw-count]')).toHaveText('Step 2 of 4');
  await page.locator('[data-hiw-next]').click();
  await expect(page.locator('[data-hiw-count]')).toHaveText('Step 3 of 4');
  await page.locator('[data-hiw-prev]').click();
  await expect(page.locator('[data-hiw-count]')).toHaveText('Step 2 of 4');
  await page.waitForTimeout(1_000);
  await expect(page.locator('[data-hiw-count]')).toHaveText('Step 2 of 4');
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-hiw-count]')).toHaveCount(0);
});

// 2026-11-13 (owner, live kiosk): "the QR to open the shop does not work". The address was baked into the build and the tunnel
// hostname changes on every restart; the QR now follows GET /api/config/shop-url. (QA mode keeps the built-in address for the
// baselines, so this checks the endpoint the kiosk reads and that the QR is drawn.)
test('the shop QR is drawn, and the address the kiosk would use is the API\'s', async ({ page, api }) => {
  const res = await api.get('/api/config/shop-url');
  expect(res.status()).toBe(200);
  const { url } = await res.json();
  expect(url === null || /^https:\/\/[a-z0-9.-]+$/i.test(url)).toBe(true);
  await page.goto('/welcome', { waitUntil: 'load' });
  await ready(page);
  await wake(page);
  await expect(page.locator('.wl-qr svg').first()).toBeVisible();
});
