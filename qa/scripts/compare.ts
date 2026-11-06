/**
 * `npm run compare -- <kind>/<folder> [--before] [--force-before]`
 *
 * Phase 5D §5D.1 / CLAUDE.md §1.2 "Reference comparison" and "Rebuilt, not restyled".
 *
 *   --before   existing pages only, BEFORE any of the item's code is written: captures
 *              gate.json's `existingRoute` as it is today into review/before-<viewport>.png,
 *              at every viewport its app ships at. Refuses to overwrite an existing before
 *              capture (that would erase the evidence) unless --force-before.
 *   (default)  captures the built item (gate.json `target`) at every viewport into
 *              review/current-<viewport>.png, then writes
 *                review/side-by-side-<ref>.png    the item beside each image reference
 *                review/before-after-<vp>.png     existing pages: today's page beside the rebuild
 *
 * The images are evidence; the verdict is not automatic. Read every side-by-side and write
 * what matches the references' intent and what deliberately differs into the item's
 * NOTES.md under "## Reference comparison" (gate.ts checks that section is filled).
 */

import { existsSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { composite, launch, qaPage, settle, signIn } from './_capture';
import { APP_URLS, IMAGE_EXT, listRefs, parseItem, readGate, REPO, VIEWPORTS, vpName } from './_item';

async function main() {
  const args = process.argv.slice(2);
  const item = parseItem(args.find((a) => !a.startsWith('--')));
  const gate = readGate(item);
  const before = args.includes('--before');
  const origin = APP_URLS[item.app];
  const viewports = VIEWPORTS[item.app];
  await mkdir(item.reviewDir, { recursive: true });

  if (before && !gate.existingRoute) {
    throw new Error(`--before needs gate.json "existingRoute" (only existing pages have a before)`);
  }

  const browser = await launch();
  const written: string[] = [];
  try {
    for (const vp of viewports) {
      const out = path.join(item.reviewDir, `${before ? 'before' : 'current'}-${vpName(vp)}.png`);
      if (before && existsSync(out) && !args.includes('--force-before')) {
        throw new Error(`${path.relative(REPO, out)} already exists: the before capture is taken once, before any code`);
      }
      const page = await qaPage(browser, vp, item.app === 'kiosk');
      if (gate.login) await signIn(page, origin, gate.login, item.app === 'kiosk' ? '/buy/login' : '/auth/login');
      await page.goto(origin + (before ? gate.existingRoute! : gate.target), { waitUntil: 'load', timeout: 60_000 });
      await settle(page, before ? undefined : gate.waitFor);
      await page.screenshot({ path: out, fullPage: true, animations: 'disabled' });
      await page.context().close();
      written.push(out);
    }

    if (!before) {
      const widest = vpName(viewports[viewports.length - 1]);
      for (const ref of listRefs(item)) {
        const at = Object.entries(gate.compareAt ?? {}).find(([prefix]) => ref.startsWith(prefix))?.[1] ?? widest;
        if (!viewports.some((v) => vpName(v) === at)) throw new Error(`gate.json compareAt: ${at} is not a ${item.app} viewport`);
        const current = path.join(item.reviewDir, `current-${at}.png`);
        if (!IMAGE_EXT.test(ref)) {
          console.log(`  skip ${ref}: motion references are compared frame by frame, not as a still`);
          continue;
        }
        const out = path.join(item.reviewDir, `side-by-side-${ref.replace(IMAGE_EXT, '')}.png`);
        await composite(
          browser,
          [
            { label: `UniThrift ${item.id} @ ${at}`, file: current },
            { label: ref, file: path.join(item.dir, ref) },
          ],
          out,
        );
        written.push(out);
      }

      if (item.isExistingPage) {
        for (const vp of viewports) {
          const beforeFile = path.join(item.reviewDir, `before-${vpName(vp)}.png`);
          if (!existsSync(beforeFile)) {
            console.warn(`  WARNING: no ${path.relative(REPO, beforeFile)}: an existing page's before is captured before any code`);
            continue;
          }
          const out = path.join(item.reviewDir, `before-after-${vpName(vp)}.png`);
          await composite(
            browser,
            [
              { label: `before (today) @ ${vpName(vp)}`, file: beforeFile },
              { label: `after (rebuilt) @ ${vpName(vp)}`, file: path.join(item.reviewDir, `current-${vpName(vp)}.png`) },
            ],
            out,
          );
          written.push(out);
        }
      }
    }
  } finally {
    await browser.close();
  }

  for (const f of written) console.log(`saved ${path.relative(REPO, f)}`);
  if (!before) console.log(`\nNow read each side-by-side and write the verdict under "## Reference comparison" in ${path.relative(REPO, item.notesPath)}.`);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
