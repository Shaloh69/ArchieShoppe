/**
 * `npm run find-overflow -- <url> [--login=admin|seller|buyer] [--viewport=WxH]`
 *
 * Reports every element that extends past the right edge of the viewport, innermost first.
 *
 * Horizontal page overflow is a recurring, hard-to-eyeball bug: a screenshot shows you
 * that something is cut off but not WHICH element is doing it, and the usual culprit —
 * a grid or flex child refusing to shrink below its content width because `min-width`
 * defaults to `auto` — is invisible in the markup. Guessing at it costs more than
 * measuring it.
 */

import { chromium, devices } from '@playwright/test';

const ACCOUNTS: Record<string, { email: string; password: string }> = {
  admin: {
    email: process.env.ADMIN_EMAIL ?? 'admin@unithrift.edu.ph',
    password: process.env.ADMIN_PASSWORD ?? 'AdminPassword123!',
  },
  seller: { email: 'seller@demo.com', password: 'Demo1234!' },
  buyer: { email: 'buyer@demo.com', password: 'Demo1234!' },
};

async function main() {
  const args = process.argv.slice(2);
  const positional = args.filter((a) => !a.startsWith('--'));
  const flags = new Map(
    args.filter((a) => a.startsWith('--')).map((a) => {
      const [k, v] = a.slice(2).split('=');
      return [k, v ?? 'true'];
    }),
  );

  const rawUrl = positional[0];
  if (!rawUrl) {
    console.error('usage: npm run find-overflow -- <url> [--login=admin] [--viewport=WxH]');
    process.exit(1);
  }

  const url = new URL(rawUrl);
  const vp = flags.get('viewport');
  const m = vp && vp !== 'true' ? /^(\d+)x(\d+)$/.exec(vp) : null;
  const viewport = m
    ? { width: Number(m[1]), height: Number(m[2]) }
    : { width: 1440, height: 900 };

  const browser = await chromium.launch();
  const context = await browser.newContext({ ...devices['Desktop Chrome'], viewport });
  const page = await context.newPage();

  try {
    const who = flags.get('login');
    if (who && who !== 'true') {
      const account = ACCOUNTS[who];
      if (!account) throw new Error(`--login must be one of ${Object.keys(ACCOUNTS).join(', ')}`);

      await page.goto(`${url.origin}/auth/login`, { waitUntil: 'networkidle', timeout: 60_000 });
      await page.locator('input[type="email"], input[name="email"]').first().fill(account.email);
      await page.locator('input[type="password"]').first().fill(account.password);
      await page.locator('button[type="submit"]').first().click();
      await page.waitForURL((u) => !u.pathname.startsWith('/auth/login'), { timeout: 30_000 });
    }

    await page.goto(url.href, { waitUntil: 'networkidle', timeout: 60_000 });
    await page.evaluate(() => document.fonts.ready);

    const offenders = await page.evaluate(() => {
      const vw = document.documentElement.clientWidth;
      const rows: { tag: string; width: number; right: number; cls: string; depth: number }[] = [];

      document.querySelectorAll<HTMLElement>('body *').forEach((el) => {
        const r = el.getBoundingClientRect();
        // Ignore slivers and decorative absolutely-positioned bleed.
        if (r.right <= vw + 1 || r.width < 80) return;

        let depth = 0;
        for (let p = el.parentElement; p; p = p.parentElement) depth++;

        rows.push({
          tag: el.tagName.toLowerCase(),
          width: Math.round(r.width),
          right: Math.round(r.right),
          cls: String(el.className ?? '').slice(0, 100),
          depth,
        });
      });

      // Deepest first: the innermost offender is usually the one to fix, and its
      // ancestors are just being dragged wide by it.
      return { vw, rows: rows.sort((a, b) => b.depth - a.depth).slice(0, 12) };
    });

    if (offenders.rows.length === 0) {
      console.log(`No horizontal overflow at ${viewport.width}x${viewport.height}.`);
      return;
    }

    console.log(`Viewport width ${offenders.vw}px — ${offenders.rows.length} overflowing element(s), innermost first:\n`);
    for (const r of offenders.rows) {
      console.log(`  ${r.tag}  w=${r.width}  right=${r.right}  (+${r.right - offenders.vw}px)`);
      console.log(`      class="${r.cls}"`);
    }
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
