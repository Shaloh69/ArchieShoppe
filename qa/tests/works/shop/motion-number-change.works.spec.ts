import type { APIRequestContext, Locator, Page } from '@playwright/test';
import { API_URL, db, expect, loginUI, test } from '../_works';

/**
 * motion/number-change works check (design/references/motion/number-change/NOTES.md). The live cell (?live=wallet) shows the
 * signed-in buyer's real balance from GET /api/wallet/balance with RollingNumber. 1 after an admin approves a real top-up and
 * the cell refreshes, the shown value and its accessible name equal the new API balance (and the DB), and only changed
 * columns roll; 2 + from 129 to 130 rolls the last two columns, not the first; 999 → 1,000 slides a new leading column in and
 * keeps the comma still; 3 two quick presses end on the final value; 4 first draw still; reduced motion: no transitions.
 */

test.describe.configure({ mode: 'serial', timeout: 180_000 });

async function motionOn(page: Page) {
  await page.addInitScript(() => {
    const strip = () => document.documentElement?.removeAttribute('data-qa-mode');
    new MutationObserver(strip).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-qa-mode'] });
    strip();
  });
}

async function adminHeaders(api: APIRequestContext) {
  const r = await api.post(`${API_URL}/api/auth/login`, { data: { email: process.env.ADMIN_EMAIL ?? 'admin@unithrift.edu.ph', password: process.env.ADMIN_PASSWORD ?? 'AdminPassword123!' } });
  const body = await r.json();
  return { Authorization: `Bearer ${body.token ?? body.accessToken ?? body.data?.token}` };
}

/** Per digit column (from the right): its digit and whether its strip has a running transform transition. */
const columns = (num: Locator) =>
  num.evaluate((n) =>
    Array.from(n.querySelectorAll<HTMLElement>('[data-rn-col]')).map((c) => ({
      col: c.dataset.rnCol,
      digit: c.dataset.rnDigit ?? c.textContent,
      rolling: !!c.querySelector('.rn-strip')?.getAnimations().some((a) => a.playState === 'running'),
      fresh: c.getAnimations().some((a) => (a as CSSAnimation).animationName === 'rn-in'),
    })),
  );

test.describe('number change', () => {
  test('the real balance rolls to the API value after an admin approval', async ({ page, buyer, api }) => {
    await loginUI(page, buyer);
    await motionOn(page);
    await page.goto('/harness/motion/number-change?live=wallet', { waitUntil: 'load', timeout: 60_000 });
    await expect(page.locator('[data-live-wallet="ready"]')).toBeVisible({ timeout: 30_000 });
    const num = page.locator('[data-live-balance]');
    const before = Number((await (await api.get('/api/wallet/balance', { headers: buyer.headers })).json()).balance);
    await expect(num).toHaveAttribute('data-value', String(before));
    expect((await columns(num)).some((c) => c.rolling)).toBe(false); // first draw is still

    const req = await (await api.post('/api/wallet/top-up', { headers: buyer.headers, data: { amount: 13000 } })).json();
    const ok = await api.post(`/api/wallet/admin/top-ups/${req.id}/approve`, { headers: await adminHeaders(api), data: { adminNotes: 'works spec' } });
    expect(ok.status()).toBe(200);
    const after = Number((await (await api.get('/api/wallet/balance', { headers: buyer.headers })).json()).balance);
    expect(after).toBeCloseTo(before + 130, 2);
    const row = await db().user.findUnique({ where: { id: buyer.id }, select: { walletBalance: true } });
    expect(Number(row.walletBalance)).toBeCloseTo(after, 2);

    const old = await columns(num);
    await page.locator('[data-refresh]').click();
    await expect(num).toHaveAttribute('data-value', String(after));
    const cols = await columns(num);
    const label = `₱${after.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    await expect(num.locator('.sr-only')).toHaveText(label);
    for (const c of cols) {
      const was = old.find((o) => o.col === c.col);
      if (was && was.digit === c.digit) expect(c.rolling, `column ${c.col} unchanged`).toBe(false);
    }
    expect(cols.some((c) => c.rolling || c.fresh)).toBe(true);
  });

  test('only changed columns roll; a wider number slides its new column in', async ({ page, buyer }) => {
    await loginUI(page, buyer);
    await motionOn(page);
    await page.goto('/harness/motion/number-change?live=wallet', { waitUntil: 'load', timeout: 60_000 });
    await expect(page.locator('[data-live-wallet="ready"]')).toBeVisible({ timeout: 30_000 });
    const num = page.locator('[data-live-count]');
    await page.waitForTimeout(400);
    await page.locator('[data-plus]').click(); // 129 → 130
    await expect(num).toHaveAttribute('data-value', '130');
    const c1 = await columns(num);
    expect(c1.map((c) => [c.col, c.rolling])).toEqual([['3', false], ['2', true], ['1', true]]);
    // frame check: the last column's strip (9 → 0) is a 320 ms transform transition; paused at 160 ms it sits between
    const mid = await num.evaluate((n) => {
      const strip = n.querySelector<HTMLElement>('[data-rn-col="1"] .rn-strip')!;
      const a = strip.getAnimations()[0];
      a.pause();
      a.currentTime = 160;
      const y = new DOMMatrix(getComputedStyle(strip).transform).m42;
      const cell = strip.querySelector<HTMLElement>('.rn-cell')!.getBoundingClientRect().height;
      a.play();
      return { duration: (a.effect as KeyframeEffect).getTiming().duration, at: -y / cell };
    });
    expect(mid.duration).toBe(320);
    expect(mid.at).toBeGreaterThan(0.5); // left 9 behind
    expect(mid.at).toBeLessThan(8.5); // not yet at 0
    console.log('number-change mid-roll', JSON.stringify(mid));

    await page.waitForTimeout(500);
    await page.locator('[data-set="999"]').click();
    await page.waitForTimeout(500);
    await page.locator('[data-plus]').click(); // 999 → 1,000
    await expect(num).toHaveAttribute('data-value', '1000');
    const c2 = await columns(num);
    expect(c2.find((c) => c.col === '5')?.fresh).toBe(true); // the new leading "1"
    expect(c2.find((c) => c.col === '4')?.digit).toBe(','); // the comma
    await expect(num.locator('.sr-only')).toHaveText('1,000');

    // two quick presses end on the final value
    await page.locator('[data-plus]').click();
    await page.locator('[data-plus]').click();
    await expect(num).toHaveAttribute('data-value', '1002');
    await page.waitForTimeout(500);
    expect((await columns(num)).map((c) => c.digit).join('')).toBe('1,002');
  });

  test('reduced motion: the value changes with no transition', async ({ page, buyer }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await loginUI(page, buyer);
    await motionOn(page);
    await page.goto('/harness/motion/number-change?live=wallet', { waitUntil: 'load', timeout: 60_000 });
    await expect(page.locator('[data-live-wallet="ready"]')).toBeVisible({ timeout: 30_000 });
    const num = page.locator('[data-live-count]');
    await page.locator('[data-plus]').click();
    await expect(num).toHaveAttribute('data-value', '130');
    expect((await columns(num)).some((c) => c.rolling || c.fresh)).toBe(false);
  });
});
