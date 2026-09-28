/**
 * `npm run find-overflow -- <url> [--login=admin|seller|buyer] [--viewport=WxH] [--kiosk]`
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
    console.error('usage: npm run find-overflow -- <url> [--login=admin] [--viewport=WxH] [--kiosk]');
    process.exit(1);
  }

  const url = new URL(rawUrl);
  const vp = flags.get('viewport');
  const m = vp && vp !== 'true' ? /^(\d+)x(\d+)$/.exec(vp) : null;
  // Matches qa/scripts/screenshot.ts's KIOSK_VIEWPORT — the real kiosk PC's portrait
  // panel resolution, not the desktop default. --kiosk previously silently fell through
  // to 1440x900 here, so a kiosk page's overflow check was measuring the wrong viewport
  // entirely.
  const viewport = m
    ? { width: Number(m[1]), height: Number(m[2]) }
    : flags.has('kiosk')
      ? { width: 1080, height: 1920 }
      : { width: 1440, height: 900 };

  const browser = await chromium.launch();
  const context = await browser.newContext({ ...devices['Desktop Chrome'], viewport });
  const page = await context.newPage();

  try {
    const who = flags.get('login');
    if (who && who !== 'true') {
      const account = ACCOUNTS[who];
      if (!account) throw new Error(`--login must be one of ${Object.keys(ACCOUNTS).join(', ')}`);

      await page.goto(`${url.origin}/auth/login`, { waitUntil: 'load', timeout: 60_000 });
      await page.locator('input[type="email"], input[name="email"]').first().fill(account.email);
      await page.locator('input[type="password"]').first().fill(account.password);
      await page.locator('button[type="submit"]').first().click();
      await page.waitForURL((u) => !u.pathname.startsWith('/auth/login'), { timeout: 30_000 });
    }

    // 'load', not 'networkidle' — see the matching comment in screenshot.ts (2026-09-22):
    // a page's own speculative <Link> prefetch can leave the network non-idle long enough
    // to hang the navigation itself, on a page that has otherwise finished loading.
    await page.goto(url.href, { waitUntil: 'load', timeout: 60_000 });
    await page.evaluate(() => document.fonts.ready);
    // Same mount-fade race screenshot.ts was fixed for: a `transform: translateY(...)`
    // mid-animation wouldn't itself misreport horizontal overflow, but measuring before
    // layout has settled is still measuring the wrong moment.
    await page.waitForTimeout(1000);

    const offenders = await page.evaluate(() => {
      const vw = document.documentElement.clientWidth;
      const rows: { tag: string; width: number; right: number; cls: string; depth: number }[] = [];

      // An element wider than the viewport is only a real bug if it actually pushes the
      // PAGE wide -- i.e. nothing between it and <body> is clipping/scrolling it. A table
      // inside an `overflow-x-auto` wrapper (ResponsiveTable's own pattern) is routinely
      // wider than 390px on purpose; getBoundingClientRect() still reports its full
      // unclipped layout width, which used to report that table as "overflowing" even
      // though document.documentElement.scrollWidth never exceeds the viewport and the
      // page itself never scrolls sideways. Confirmed false-positive 2026-09-22 on
      // /overview's refund table: scrollWidth === clientWidth === 390 at the same time
      // this check flagged the <table> as +61px. Fixed by skipping anything with a
      // containing ancestor whose computed overflow-x is auto/hidden/scroll -- that
      // ancestor is doing its job, not the element that's "too wide" inside it.
      //
      // The ancestor walk is inlined (not a separate named helper) on purpose: tsx/esbuild
      // injects a module-level `__name` keep-names helper for named functions, which is out
      // of scope once this callback is toString()'d and shipped to the browser alone --
      // `ReferenceError: __name is not defined`, one JS-engine-boundary gotcha to remember.
      document.querySelectorAll<HTMLElement>('body *').forEach((el) => {
        const r = el.getBoundingClientRect();
        // Ignore slivers and decorative absolutely-positioned bleed.
        if (r.right <= vw + 1 || r.width < 80) return;

        let clipped = false;
        for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
          const ox = getComputedStyle(p).overflowX;
          if (ox === 'auto' || ox === 'hidden' || ox === 'scroll') { clipped = true; break; }
        }
        if (clipped) return;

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
