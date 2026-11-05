import type { APIRequestContext, Page } from '@playwright/test';
import { API_URL, db, expect, loginUI, test } from '../_works';

/**
 * motion/topup-success works check (design/references/motion/topup-success/NOTES.md). The live cell
 * (?live=watch&every=1000) runs the real watcher for the signed-in buyer. 1 a real top-up request shows "waiting";
 * 2 an admin's real approval plays "approved" with the request's amount and a balance equal to GET /api/wallet/balance and
 * the DB; 3 a second request rejected by the admin shows the calm rejected state, balance unchanged; 4 a reload never
 * celebrates the old approval again; 5 motion: the approved card's coin drop and check draw run, none under reduced motion.
 */

test.describe.configure({ mode: 'serial', timeout: 180_000 });

const LIVE = '/harness/motion/topup-success?live=watch&every=1000';
const moment = (page: Page) => page.locator('[data-live-moment]');

async function adminHeaders(api: APIRequestContext) {
  const r = await api.post(`${API_URL}/api/auth/login`, { data: { email: process.env.ADMIN_EMAIL ?? 'admin@unithrift.edu.ph', password: process.env.ADMIN_PASSWORD ?? 'AdminPassword123!' } });
  const body = await r.json();
  const token = body.token ?? body.accessToken ?? body.data?.token;
  return { Authorization: `Bearer ${token}` };
}

async function request(api: APIRequestContext, headers: Record<string, string>, pesos: number) {
  const r = await api.post('/api/wallet/top-up', { headers, data: { amount: pesos * 100 } });
  expect(r.status(), await r.text()).toBe(201);
  return (await r.json()) as { id: string; amount: number };
}

async function openWatching(page: Page) {
  await page.goto(LIVE, { waitUntil: 'load', timeout: 60_000 });
  await expect(page.locator('[data-live-watch="ready"]')).toBeVisible({ timeout: 30_000 });
}

test.describe('top-up success', () => {
  test('waiting, then approved by an admin: the real amount and the real new balance', async ({ page, buyer, api }) => {
    const before = Number((await (await api.get('/api/wallet/balance', { headers: buyer.headers })).json()).balance);
    const req = await request(api, buyer.headers, 150);
    await loginUI(page, buyer);
    await page.addInitScript(() => {
      const strip = () => document.documentElement?.removeAttribute('data-qa-mode');
      new MutationObserver(strip).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-qa-mode'] });
      strip();
    });
    await openWatching(page);
    await expect(moment(page)).toHaveAttribute('data-live-moment', 'waiting');
    await expect(page.locator('[data-topup-moment="waiting"]')).toContainText('₱150.00');

    const ok = await api.post(`/api/wallet/admin/top-ups/${req.id}/approve`, { headers: await adminHeaders(api), data: { adminNotes: 'works spec' } });
    expect(ok.status(), await ok.text()).toBe(200);

    await expect(moment(page)).toHaveAttribute('data-live-moment', 'approved', { timeout: 15_000 });
    const card = page.locator('[data-topup-moment="approved"]');
    await expect(card.locator('[data-topup-amount]')).toHaveAttribute('data-topup-amount', '150');
    await expect(card).toContainText('₱150.00 added to your wallet');
    const after = Number((await (await api.get('/api/wallet/balance', { headers: buyer.headers })).json()).balance);
    expect(after).toBeCloseTo(before + 150, 2);
    await expect(card.locator('[data-topup-balance]')).toHaveAttribute('data-topup-balance', String(after));
    const row = await db().user.findUnique({ where: { id: buyer.id }, select: { walletBalance: true } });
    expect(Number(row.walletBalance)).toBeCloseTo(after, 2);

    // the sequence runs once
    const names = await card.evaluate((c) => c.getAnimations({ subtree: true }).map((a) => (a as CSSAnimation).animationName));
    expect(names).toEqual(expect.arrayContaining(['topup-drop', 'topup-draw', 'topup-up']));

    // 4 a reload never celebrates it again
    await page.reload({ waitUntil: 'load' });
    await expect(page.locator('[data-live-watch="ready"]')).toBeVisible({ timeout: 30_000 });
    await page.waitForTimeout(2500);
    await expect(moment(page)).toHaveAttribute('data-live-moment', 'none');
  });

  test('rejected by an admin: calm, the amount, the balance unchanged', async ({ page, buyer, api }) => {
    const before = Number((await (await api.get('/api/wallet/balance', { headers: buyer.headers })).json()).balance);
    const req = await request(api, buyer.headers, 120);
    await loginUI(page, buyer);
    await openWatching(page);
    await expect(moment(page)).toHaveAttribute('data-live-moment', 'waiting');
    const no = await api.post(`/api/wallet/admin/top-ups/${req.id}/reject`, { headers: await adminHeaders(api), data: { adminNotes: 'works spec: no match' } });
    expect(no.status(), await no.text()).toBe(200);
    await expect(moment(page)).toHaveAttribute('data-live-moment', 'rejected', { timeout: 15_000 });
    await expect(page.locator('[data-topup-moment="rejected"]')).toContainText('Top-up of ₱120.00 not approved');
    await expect(page.locator('[data-topup-moment="rejected"]')).toContainText('Your wallet was not changed.');
    expect(Number((await (await api.get('/api/wallet/balance', { headers: buyer.headers })).json()).balance)).toBeCloseTo(before, 2);
    await page.locator('[data-topup-done]').click();
    await expect(moment(page)).toHaveAttribute('data-live-moment', 'none');
  });

  test('reduced motion: the approved card has no animation', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/harness/motion/topup-success', { waitUntil: 'load', timeout: 60_000 });
    const card = page.locator('[data-frame="approved"] [data-topup-moment="approved"]');
    await card.waitFor();
    await page.evaluate(() => document.documentElement.removeAttribute('data-qa-mode'));
    expect(await card.evaluate((c) => c.getAnimations({ subtree: true }).length)).toBe(0);
  });
});
