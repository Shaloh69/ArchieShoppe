/**
 * `npm run screenshot -- <url> [output-path] [flags]`
 *
 * The ad-hoc "does this actually look like what I just built" tool from Phase 0 §0.0.
 * CLAUDE.md §1 non-negotiable #2 expects this to be reached for constantly from Phase 1
 * onward, not only during the formal Phase 5 regression suite.
 *
 * Examples:
 *   npm run screenshot -- http://localhost:3000/browse
 *   npm run screenshot -- http://localhost:3003/welcome --kiosk
 *   npm run screenshot -- http://localhost:3002/lockers design/references/admin/pages/lockers/review/current.png
 *   npm run screenshot -- http://localhost:3000/ --viewport=390x844 --full
 *   npm run screenshot -- http://localhost:3002/overview --login=admin
 *
 * `--login=admin|seller|buyer` signs in through the real API first, so authenticated
 * pages can be captured. Most admin routes are behind an auth gate, so without this the
 * only thing screenshottable there is the login screen.
 *
 * With no output path it writes design/screenshots/<YYYY-MM-DD>/<route-slug>-<HHmmss>.png,
 * per FOLDER-STRUCTURE.md — that folder is gitignored scratch space, so this is safe to
 * spam. Pass an explicit path when the capture is a keeper (e.g. an item's design/references/.../review/ capture).
 */

import { chromium, devices } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';

const KIOSK_VIEWPORT = { width: 1080, height: 1920 };
const DESKTOP_VIEWPORT = { width: 1440, height: 900 };

function parseArgs(argv: string[]) {
  const positional: string[] = [];
  const flags = new Map<string, string>();

  for (const arg of argv) {
    if (arg.startsWith('--')) {
      const [key, value] = arg.slice(2).split('=');
      flags.set(key, value ?? 'true');
    } else {
      positional.push(arg);
    }
  }
  return { positional, flags };
}

function parseViewport(raw: string | undefined, kiosk: boolean) {
  if (kiosk) return KIOSK_VIEWPORT;
  if (!raw || raw === 'true') return DESKTOP_VIEWPORT;

  const match = /^(\d+)x(\d+)$/.exec(raw);
  if (!match) {
    throw new Error(`--viewport must look like 1440x900, got "${raw}"`);
  }
  return { width: Number(match[1]), height: Number(match[2]) };
}

/** `/admin/lockers` -> `admin-lockers`; `/` -> `root`; `/app/item/[id]` -> `app-item-id`. */
function routeSlug(url: URL): string {
  const slug = url.pathname
    .replace(/[[\]]/g, '')
    .split('/')
    .filter(Boolean)
    .join('-')
    .toLowerCase();
  return slug || 'root';
}

function defaultOutputPath(url: URL): string {
  const now = new Date();
  const date = now.toISOString().slice(0, 10);
  const time = now.toTimeString().slice(0, 8).replace(/:/g, '');
  return path.join('design', 'screenshots', date, `${routeSlug(url)}-${time}.png`);
}


/** Demo accounts from server/prisma/seed.ts. */
const ACCOUNTS: Record<string, { email: string; password: string }> = {
  admin: {
    email: process.env.ADMIN_EMAIL ?? 'admin@unithrift.edu.ph',
    password: process.env.ADMIN_PASSWORD ?? 'AdminPassword123!',
  },
  seller: { email: 'seller@demo.com', password: 'Demo1234!' },
  buyer: { email: 'buyer@demo.com', password: 'Demo1234!' },
};

/**
 * Sign in through the app's own login form rather than by injecting a token.
 *
 * The refresh token lives in an HttpOnly cookie the page cannot set from script, and the
 * access token lives in React context (memory) rather than storage — so there is nothing
 * to inject. Driving the real form is the only way to end up in a genuine session, and it
 * has the side benefit of failing loudly if login itself is broken.
 */
async function signIn(page: import('@playwright/test').Page, origin: string, who: string) {
  const account = ACCOUNTS[who];
  if (!account) {
    throw new Error(`--login must be one of ${Object.keys(ACCOUNTS).join(', ')} (got "${who}")`);
  }

  await page.goto(`${origin}/auth/login`, { waitUntil: 'load', timeout: 60_000 });

  await page.locator('input[type="email"], input[name="email"]').first().fill(account.email);
  await page.locator('input[type="password"]').first().fill(account.password);
  await page.locator('button[type="submit"], button:has-text("Sign in")').first().click();

  // Wait for the app to leave the login route rather than for a fixed delay.
  await page
    .waitForURL((u) => !u.pathname.startsWith('/auth/login'), { timeout: 30_000 })
    .catch(() => {
      throw new Error(
        `Login as "${who}" did not navigate away from /auth/login. ` +
          `Is the API running and the database seeded?`,
      );
    });
}

async function main() {
  const { positional, flags } = parseArgs(process.argv.slice(2));
  const [rawUrl, rawOutput] = positional;

  if (!rawUrl) {
    console.error('usage: npm run screenshot -- <url> [output-path] [--kiosk] [--viewport=WxH] [--full] [--login=admin|seller|buyer]');
    process.exit(1);
  }

  const url = new URL(rawUrl);
  const outputPath = rawOutput ?? defaultOutputPath(url);
  const viewport = parseViewport(flags.get('viewport'), flags.has('kiosk'));
  const fullPage = flags.has('full');

  await mkdir(path.dirname(outputPath), { recursive: true });

  const browser = await chromium.launch();
  const context = await browser.newContext({
    ...devices['Desktop Chrome'],
    viewport,
    hasTouch: flags.has('kiosk'),
  });

  const page = await context.newPage();

  // Phase 1 §1.4 / Phase 5 §5.1: freeze the animated background to a deterministic frame.
  // Real gap found while building Phase 5's regression suite: this used to send an
  // `x-qa-mode: 1` HTTP header, but NEXT_PUBLIC_QA_MODE is a build/boot-time env var
  // (client/*/lib/qa-mode.ts reads process.env directly) — nothing in any of the three
  // apps ever reads an incoming request header, so that header silently did nothing. It
  // only ever "worked" by accident, when the target dev server happened to already be
  // running with NEXT_PUBLIC_QA_MODE=1 set at its own boot. Setting the real CSS hook
  // (packages/design-system/theme.css's `html[data-qa-mode="1"]` rule) directly via an
  // init script freezes it regardless of how the target server was started.
  //
  // A first attempt here (`document.documentElement.setAttribute(...)` called directly
  // in the init script) measured as a silent no-op: Playwright's addInitScript runs at
  // document-creation time, before the parser has inserted `<html>` at all —
  // `document.documentElement` is still `null` then (confirmed with a console probe:
  // `readyState` was `"loading"` and `hasDocumentElement` was `false` at that point), so
  // the call either threw into a swallowed init-script error or silently did nothing.
  // A MutationObserver watching for `<html>` to actually appear is what measured as
  // reliable instead.
  await page.addInitScript(() => {
    const apply = () => document.documentElement?.setAttribute('data-qa-mode', '1');
    if (document.documentElement) {
      apply();
      return;
    }
    const observer = new MutationObserver(() => {
      if (document.documentElement) {
        apply();
        observer.disconnect();
      }
    });
    observer.observe(document, { childList: true });
  });

  try {
    const loginAs = flags.get('login');
    if (loginAs && loginAs !== 'true') {
      await signIn(page, url.origin, loginAs);
    }

    // 'load', not 'networkidle'. Found 2026-09-22 on /sell: the page's own bottom-nav
    // <Link> to /browse gets speculatively prefetched by Next.js, and that background RSC
    // request doesn't settle inside Playwright's 500ms-quiet window before its own 30s
    // navigation timeout gives up — the goto itself hung the full 60s. Confirmed with a
    // request tracker: exactly one prefetch, no retry loop, aborts and clears within ~3s
    // by plain observation, so the PAGE isn't hanging — 'networkidle' is just the wrong
    // tool for a real Next.js dev app with speculative prefetching, matching Playwright's
    // own advice to avoid it for real-world sites. 'load' plus the fonts/settle waits
    // below covers what 'networkidle' was actually buying us, without the false hangs.
    await page.goto(url.href, { waitUntil: 'load', timeout: 60_000 });
    // Web fonts swapping in after the capture is the most common cause of a screenshot
    // that doesn't match what the browser eventually shows.
    await page.evaluate(() => document.fonts.ready);
    // Found 2026-09-22 on /auth/register: most pages fade in on mount (`initial={opacity:0}`,
    // `animate={opacity:1}`) specifically so content is never left invisible the way an
    // earlier whileInView bug did — but nothing here ever waited for that fade to actually
    // finish, so a capture landing in the ~300-800ms window before it completed produced a
    // convincingly blank page: real DOM content (327 chars of visible text, confirmed by
    // reading it), opacity measured at 0 via getComputedStyle. 11 pages across all three
    // apps use this pattern; the slowest observed stagger (`delay: 0.24 + i * 0.08`) plus its
    // own 0.4s duration lands under 1s for any grid seen so far. 1000ms clears all of them
    // with margin — cheap next to a false "this page is broken" finding.
    await page.waitForTimeout(1000);
    await page.screenshot({ path: outputPath, fullPage });
    console.log(`saved ${outputPath}  (${viewport.width}x${viewport.height}${fullPage ? ', full page' : ''})`);
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
