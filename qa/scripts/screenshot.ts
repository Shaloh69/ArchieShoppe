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
 *   npm run screenshot -- http://localhost:3002/lockers design/templates/admin-lockers.png
 *   npm run screenshot -- http://localhost:3000/ --viewport=390x844 --full
 *
 * With no output path it writes design/screenshots/<YYYY-MM-DD>/<route-slug>-<HHmmss>.png,
 * per FOLDER-STRUCTURE.md — that folder is gitignored scratch space, so this is safe to
 * spam. Pass an explicit path when the capture is a keeper (a design/templates/ reference).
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

async function main() {
  const { positional, flags } = parseArgs(process.argv.slice(2));
  const [rawUrl, rawOutput] = positional;

  if (!rawUrl) {
    console.error('usage: npm run screenshot -- <url> [output-path] [--kiosk] [--viewport=WxH] [--full]');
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
    // Phase 1 §1.4 / Phase 5 §5.1: the animated background reads this to freeze itself,
    // otherwise every capture lands on a different frame.
    extraHTTPHeaders: { 'x-qa-mode': '1' },
  });

  const page = await context.newPage();

  try {
    await page.goto(url.href, { waitUntil: 'networkidle', timeout: 60_000 });
    // Web fonts swapping in after the capture is the most common cause of a screenshot
    // that doesn't match what the browser eventually shows.
    await page.evaluate(() => document.fonts.ready);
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
