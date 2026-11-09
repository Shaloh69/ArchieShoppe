/**
 * `npm run gate:batch -- <item> [<item> ...]`: gate several items with ONE shared run of the full visual suite per app.
 *
 *   npm run on-server -- npm run gate:batch -- theming/iconography pages/shop-item-id pages/shop-messages
 *
 * Why (2026-11-09): step 7 (the app's whole visual suite, 674 shop captures) was ~16 of each gate's ~20 minutes on the server,
 * and it is the same run for every item gated at the same code. Queuing three gates ran it three times. Here it runs once per
 * app, first, and each item's gate takes step 7 from it (`gate.ts --suite-from`), which refuses it unless it ran at the same
 * commit with no tracked change since except the batch's own review/ evidence. Every other step still runs per item, strictly.
 * Items run in the order given: put an item before the items that reuse it (step 1 needs the reused item's passing GATE.md).
 * GATE_SUITE_WORKERS sets the suite's workers (default 2; the server takes more).
 */

import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { suiteArgs } from './gate';
import { parseItem } from './_item';
import { devAppCtl, resetDevServer } from './_reset';
import { visualProjects } from './stable';

const REPO = path.resolve(__dirname, '../..');
const argv = process.argv.slice(2);
// --with=admin,kiosk: apps a works spec visits besides the item's own; passed to gate.ts, which runs them only for the works
// step (RAM: the watchdog's 4 GB floor). Every other app is stopped while a shared suite runs.
const withApps = (argv.find((a) => a.startsWith('--with='))?.slice('--with='.length) ?? '').split(',').filter(Boolean);
const items = argv.filter((a) => !a.startsWith('--')).map((id) => parseItem(id));
if (!items.length) {
  console.error('usage: npm run gate:batch -- <item> [<item> ...]');
  process.exit(2);
}

const head = spawnSync('git', ['rev-parse', 'HEAD'], { cwd: REPO, encoding: 'utf8' }).stdout.trim();
const outDir = path.join(REPO, 'design', 'screenshots'); // gitignored, and outside Playwright's wiped outputDir
mkdirSync(outDir, { recursive: true });

const suiteFile: Record<string, string> = {};
const WEB_APPS = ['shop', 'admin', 'kiosk'];
for (const app of [...new Set(items.map((i) => i.app))]) {
  for (const other of WEB_APPS.filter((a) => a !== app)) devAppCtl('stop', other);
  devAppCtl('start', app);
  resetDevServer(app);
  const t0 = Date.now();
  const res = spawnSync('npx', suiteArgs(app, visualProjects(items.find((i) => i.app === app)!)), { cwd: REPO, encoding: 'utf8', shell: true, maxBuffer: 256 * 1024 * 1024 });
  const out = `${res.stdout ?? ''}${res.stderr ?? ''}`;
  const tail = out.split('\n').filter((l) => l.trim() && !/^\[\d+\/\d+\]/.test(l)).slice(-15).join('\n');
  const file = path.join(outDir, `suite-${app}-${head.slice(0, 8)}.json`);
  writeFileSync(file, JSON.stringify({ app, head, ok: res.status === 0, detail: `npx ${suiteArgs(app, []).join(' ')} (${Math.round((Date.now() - t0) / 1000)} s)\n${tail}` }));
  suiteFile[app] = file;
  console.log(`${res.status === 0 ? 'PASS' : 'FAIL'}  shared suite ${app} (${Math.round((Date.now() - t0) / 1000)} s)`);
}

// The items' own apps come up now; the --with apps only around each item's works step (gate.ts --with), for RAM.
for (const app of new Set(items.map((i) => i.app))) devAppCtl('start', app);

let failed = 0;
for (const item of items) {
  const res = spawnSync('npx', ['tsx', 'qa/scripts/gate.ts', item.id, `--suite-from=${suiteFile[item.app]}`, ...(withApps.length ? [`--with=${withApps.join(',')}`] : [])], { cwd: REPO, encoding: 'utf8', shell: true, maxBuffer: 256 * 1024 * 1024 });
  const out = `${res.stdout ?? ''}${res.stderr ?? ''}`;
  const verdict = /GATE (PASS|FAIL|INCOMPLETE)/.exec(out)?.[1] ?? 'ERROR';
  if (verdict !== 'PASS') failed++;
  console.log(`${item.id}: ${verdict}  ${out.split('\n').filter((l) => /^(PASS|FAIL|SKIP) /.test(l)).map((l) => l.replace(/\s+/, ' ')).join(' | ')}`);
}
process.exit(failed ? 1 : 0);
