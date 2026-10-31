/**
 * `npm run ref -- <app>/<kind>/<item> <url> --name=<short-source> --author="<who / product>" [flags]`
 *
 * Phase 5D §5D.1: saves ONE design at full resolution into an item's reference folder and
 * writes its row into the item's NOTES.md (CLAUDE.md §1.1, design/references/README.md).
 * It replaces the deleted _scratch-capture-refs.ts, which screenshotted whole Dribbble
 * search pages: thumbnail grids nobody could build from. This one refuses them.
 *
 * What it captures:
 *   - a direct image URL: downloaded as-is;
 *   - a Dribbble shot (/shots/<id>) or Behance project (/gallery/<id>/): the shot's own
 *     largest image, downloaded from its srcset, not a screenshot of the page around it;
 *   - anything else (a design system's docs page, a real product screen): the element
 *     named by --selector, at --scale device pixels (default 2), or with --full the whole
 *     page (only for a real product screen whose whole page IS the design).
 *
 * What it refuses, before loading anything: search, tag, explore, collection, gallery,
 * board, browse and "popular" URLs, search query parameters, and on Dribbble, Behance and
 * Pinterest anything but a single shot / project / pin. After loading: a selector holding a
 * thumbnail grid (12+ similar images), and any result under --min px on its long side
 * (default 1000, README: "anything under ~1000 px on its long side").
 *
 * Flags:
 *   --name=<short-source>   file name part: ref-NN-<name>.<ext> (required)
 *   --author="..."          the Author / product column (required)
 *   --selector=<css>        element to capture       --full        whole page instead
 *   --viewport=WxH          default 1440x900          --scale=N     default 2
 *   --hide=<css>,<css>      hide overlays (cookie banners) before capture
 *   --wait=<ms>             extra settle time after load (default 1500)
 *   --settle=<ms>           wait after scrolling the element into view (default 2500)
 *   --min=<px>              minimum long side (default 1000)
 *   --click=<css>           click this first (a state that exists only when open: a select's list)
 *   --with=<css>            capture the box around --selector AND this (a trigger and its portalled list)
 *   --pad=<px>              margin around a --with capture (default 16)
 */

import { chromium, devices, type Page } from '@playwright/test';
import { readFileSync, writeFileSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { listRefs, parseItem, REPO } from './_item';

// ── URL policy ────────────────────────────────────────────────────────────────

const SEARCH_PARAMS = ['q', 'query', 'search', 's', 'keyword', 'keywords', 'term', 'tag', 'tags'];

const LISTING_SEGMENTS =
  /(^|\/)(search|tags?|explore|discover|collections?|galleries|moodboards?|boards?|browse|popular|trending|inspiration|categories|category|topics?|likes|following|recent|shots)(\/|$)/i;

/** Hosts where only one URL shape is a single design. */
const SINGLE_DESIGN_ONLY: { host: RegExp; allow: RegExp; what: string }[] = [
  { host: /(^|\.)dribbble\.com$/, allow: /^\/shots\/\d+/, what: 'a single shot, /shots/<id>-...' },
  { host: /(^|\.)behance\.net$/, allow: /^\/gallery\/\d+\//, what: 'a single project, /gallery/<id>/<name>' },
  { host: /(^|\.)pinterest\.[a-z.]+$/, allow: /^\/pin\/\d+/, what: 'a single pin, /pin/<id>' },
  { host: /(^|\.)mobbin\.com$/, allow: /\/screens\/[0-9a-f-]{8,}/, what: 'a single screen, .../screens/<id>' },
];

export function refusal(raw: string): string | null {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return `"${raw}" is not a URL`;
  }
  if (!/^https?:$/.test(url.protocol)) return 'only http(s) URLs';
  if (/^(localhost|127\.|0\.0\.0\.0)/.test(url.hostname)) return 'our own UI never counts as a reference';

  for (const p of SEARCH_PARAMS) {
    if (url.searchParams.has(p)) return `it carries a search parameter (?${p}=): a results page, not one design`;
  }

  const special = SINGLE_DESIGN_ONLY.find((s) => s.host.test(url.hostname));
  if (special) {
    return special.allow.test(url.pathname) ? null : `on ${url.hostname} only ${special.what} is one design`;
  }

  // A design system's component page names the component right after /components/
  // (GOV.UK's and Carbon's "Tag" live at /components/tag/): that segment is a name, not a
  // listing, so it is left out of the test. Everything else in the path is still checked.
  const listingPath = url.pathname.replace(/\/components\/[^/]+/i, '/components/_');
  if (LISTING_SEGMENTS.test(listingPath)) {
    return `"${url.pathname}" is a search, gallery, collection or listing page, not one design`;
  }
  return null;
}

// ── args ──────────────────────────────────────────────────────────────────────

function parseArgs(argv: string[]) {
  const positional: string[] = [];
  const flags = new Map<string, string>();
  for (const arg of argv) {
    if (arg.startsWith('--')) {
      const eq = arg.indexOf('=');
      flags.set(eq < 0 ? arg.slice(2) : arg.slice(2, eq), eq < 0 ? 'true' : arg.slice(eq + 1));
    } else positional.push(arg);
  }
  return { positional, flags };
}

// ── capture ───────────────────────────────────────────────────────────────────

/** PNG / JPEG / WEBP / GIF dimensions from the header bytes, no image library needed. */
export function imageSize(buf: Buffer): { width: number; height: number } | null {
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
  }
  if (buf.subarray(0, 3).toString('ascii') === 'GIF') {
    return { width: buf.readUInt16LE(6), height: buf.readUInt16LE(8) };
  }
  if (buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP') {
    const chunk = buf.subarray(12, 16).toString('ascii');
    if (chunk === 'VP8X') return { width: 1 + buf.readUIntLE(24, 3), height: 1 + buf.readUIntLE(27, 3) };
    if (chunk === 'VP8 ') return { width: buf.readUInt16LE(26) & 0x3fff, height: buf.readUInt16LE(28) & 0x3fff };
    if (chunk === 'VP8L') {
      const b = buf.readUInt32LE(21);
      return { width: (b & 0x3fff) + 1, height: ((b >> 14) & 0x3fff) + 1 };
    }
  }
  if (buf[0] === 0xff && buf[1] === 0xd8) {
    let i = 2;
    while (i < buf.length) {
      if (buf[i] !== 0xff) return null;
      const marker = buf[i + 1];
      const len = buf.readUInt16BE(i + 2);
      if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
        return { width: buf.readUInt16BE(i + 7), height: buf.readUInt16BE(i + 5) };
      }
      i += 2 + len;
    }
  }
  return null;
}

const EXT_BY_TYPE: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
};

/** The largest candidate of the biggest image on a shot/project page. */
async function largestShotImage(page: Page): Promise<string> {
  const src = await page.evaluate(() => {
    const imgs = Array.from(document.querySelectorAll('img')).filter((i) => i.getBoundingClientRect().width > 300);
    imgs.sort((a, b) => b.getBoundingClientRect().width * b.getBoundingClientRect().height - a.getBoundingClientRect().width * a.getBoundingClientRect().height);
    const img = imgs[0];
    if (!img) return null;
    const set = (img.getAttribute('srcset') || img.getAttribute('data-srcset') || '')
      .split(',')
      .map((s) => s.trim().split(/\s+/))
      .filter((p) => p[0])
      .map(([u, w]) => ({ u, w: parseInt(w || '0', 10) }));
    set.sort((a, b) => b.w - a.w);
    return set[0]?.u || img.currentSrc || img.src;
  });
  if (!src) throw new Error('no shot image found on the page: pass --selector');
  return new URL(src, page.url()).href;
}

async function main() {
  const { positional, flags } = parseArgs(process.argv.slice(2));
  const [rawItem, rawUrl] = positional;
  const item = parseItem(rawItem);
  const name = flags.get('name');
  const author = flags.get('author');
  if (!rawUrl || !name || !author) {
    console.error('usage: npm run ref -- <app>/<kind>/<item> <url> --name=<short-source> --author="..." [--selector=css | --full]');
    process.exit(1);
  }
  if (!/^[a-z0-9-]+$/.test(name)) throw new Error('--name must be kebab-case');

  const why = refusal(rawUrl);
  if (why) {
    console.error(`REFUSED ${rawUrl}\n  ${why}.\n  A reference is one specific design at full resolution (design/references/README.md).`);
    process.exit(2);
  }

  const min = Number(flags.get('min') ?? 1000);
  const scale = Number(flags.get('scale') ?? 2);
  const [vw, vh] = (flags.get('viewport') ?? '1440x900').split('x').map(Number);
  const url = new URL(rawUrl);

  const browser = await chromium.launch();
  const context = await browser.newContext({
    ...devices['Desktop Chrome'],
    viewport: { width: vw, height: vh },
    deviceScaleFactor: scale,
  });
  const page = await context.newPage();

  let bytes: Buffer;
  let ext: string;
  try {
    const head = await context.request.get(url.href, { failOnStatusCode: false });
    const type = (head.headers()['content-type'] ?? '').split(';')[0];

    if (EXT_BY_TYPE[type]) {
      bytes = await head.body();
      ext = EXT_BY_TYPE[type];
    } else {
      await page.goto(url.href, { waitUntil: 'load', timeout: 60_000 });
      await page.waitForTimeout(Number(flags.get('wait') ?? 1500));
      const hide = flags.get('hide');
      if (hide) {
        await page.addStyleTag({ content: `${hide} { display: none !important; }` });
      }

      const special = SINGLE_DESIGN_ONLY.find((s) => s.host.test(url.hostname));
      if (special && !flags.has('selector')) {
        const imgUrl = await largestShotImage(page);
        const res = await context.request.get(imgUrl);
        const t = (res.headers()['content-type'] ?? '').split(';')[0];
        if (!EXT_BY_TYPE[t]) throw new Error(`the shot image ${imgUrl} came back as ${t}`);
        bytes = await res.body();
        ext = EXT_BY_TYPE[t];
      } else if (flags.has('selector')) {
        const sel = flags.get('selector')!;
        const el = page.locator(sel).first();
        await el.waitFor({ state: 'visible', timeout: 20_000 });
        const grid = await el.evaluate((node) => {
          const imgs = Array.from(node.querySelectorAll('img')).map((i) => i.getBoundingClientRect()).filter((r) => r.width > 40);
          const sizes = new Map<string, number>();
          for (const r of imgs) {
            const k = `${Math.round(r.width / 10)}x${Math.round(r.height / 10)}`;
            sizes.set(k, (sizes.get(k) ?? 0) + 1);
          }
          return Math.max(0, ...sizes.values());
        });
        if (grid >= 12) {
          throw new Error(`REFUSED: "${sel}" holds ${grid} same-sized images, a thumbnail grid, not one design`);
        }
        await el.scrollIntoViewIfNeeded();
        // Sections that animate in on scroll were captured mid-animation (2026-10-30, a
        // specimen's price column half drawn): give them time to finish first.
        await page.waitForTimeout(Number(flags.get('settle') ?? 2500));
        const click = flags.get('click');
        if (click) {
          await page.locator(click).first().click();
          await page.waitForTimeout(800);
        }
        const withSel = flags.get('with');
        if (withSel) {
          // The open list is portalled to the body, outside --selector: clip to both boxes.
          const a = await el.boundingBox();
          const b = await page.locator(withSel).first().boundingBox();
          if (!a || !b) throw new Error(`--selector or --with "${withSel}" has no box`);
          const pad = Number(flags.get('pad') ?? 16);
          const x = Math.max(0, Math.min(a.x, b.x) - pad);
          const y = Math.max(0, Math.min(a.y, b.y) - pad);
          bytes = await page.screenshot({
            animations: 'disabled',
            clip: { x, y, width: Math.max(a.x + a.width, b.x + b.width) + pad - x, height: Math.max(a.y + a.height, b.y + b.height) + pad - y },
          });
        } else {
          bytes = await el.screenshot({ animations: 'disabled' });
        }
        ext = 'png';
      } else if (flags.has('full')) {
        bytes = await page.screenshot({ fullPage: true, animations: 'disabled' });
        ext = 'png';
      } else {
        throw new Error('pass --selector=<css> for the one design on this page (or --full when the whole page is the design)');
      }
    }

    const size = imageSize(bytes);
    if (!size) throw new Error('could not read the captured image size');
    const long = Math.max(size.width, size.height);
    if (long < min) {
      throw new Error(`REFUSED: ${size.width}x${size.height} is under ${min}px on its long side. Find the full-resolution version, or raise --scale.`);
    }

    const n = listRefs(item).length + 1;
    const file = `ref-${String(n).padStart(2, '0')}-${name}.${ext}`;
    await mkdir(item.dir, { recursive: true });
    writeFileSync(path.join(item.dir, file), bytes);
    addNotesRow(item.notesPath, file, size, url.href, author);
    console.log(`saved ${path.relative(REPO, path.join(item.dir, file))}  (${size.width}x${size.height})`);
    console.log(
      'NOW OPEN IT AND LOOK (owner rule, 2026-10-30): it must show only the design example, no page around it.\n' +
        `Then set its NOTES.md "Checked" cell to "yes, design only", or delete it and re-crop. The gate fails until then.`,
    );
  } finally {
    await browser.close();
  }
}

/**
 * Appends the row under the NOTES.md sources table and refreshes the status line. The row's
 * Checked cell starts as NOT YET: a person (or Claude) must open the image and confirm it
 * shows only the design, not the page around it (owner rule, 2026-10-30; gate.ts enforces).
 */
function addNotesRow(notesPath: string, file: string, size: { width: number; height: number }, url: string, author: string) {
  const lines = readFileSync(notesPath, 'utf8').split('\n');
  const header = lines.findIndex((l) => /^\| File \| Source URL \|/.test(l));
  if (header < 0) throw new Error(`${notesPath} has no "| File | Source URL |" table`);
  if (!lines[header].includes('Checked')) {
    lines[header] = '| File | Source URL | Author / product | Captured | Checked |';
    lines[header + 1] = '|---|---|---|---|---|';
  }
  let end = header + 2;
  while (end < lines.length && lines[end].startsWith('|')) end++;
  const today = new Date().toISOString().slice(0, 10);
  lines.splice(end, 0, `| ${file} (${size.width}x${size.height}) | ${url} | ${author.replace(/\|/g, '/')} | ${today} | NOT YET |`);
  const count = lines.filter((l) => /^\| ref-\d{2}-/.test(l)).length;
  const status = lines.findIndex((l) => l.startsWith('Status:'));
  const text = `Status: ${count} reference${count === 1 ? '' : 's'} saved${count < 2 ? ' (at least two needed)' : ''}.`;
  if (status >= 0) lines[status] = text;
  writeFileSync(notesPath, lines.join('\n'));
}

if (require.main === module) {
  main().catch((err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  });
}
