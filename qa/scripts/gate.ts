/**
 * `npm run gate -- <kind>/<folder> [--no-build] [--static]`
 *
 * Phase 5D §5D.1: runs every check CLAUDE.md §1.2 names for ONE item, in order, and writes
 * the result to the item's review/GATE.md. An item is Gated in INDEX.md only when this
 * prints GATE PASS; the next item does not start before that (owner rule, 2026-10-30).
 *
 *   1  references   2+ ref files, each >= 1000 px long side; NOTES.md has a row with a source
 *                   URL per file, its Checked cell "yes" (opened and seen to show only the
 *                   design, not the page around it: owner rule 2026-10-30), and filled sections (what we take, naming every ref; what we
 *                   do not take; states; works check; reference comparison; and for an
 *                   existing page "Rebuilt, not restyled" with the stub text replaced)
 *   2  cited        the app's code names the item's folder (// Reference: design/references/...)
 *   3  evidence     review/current-<vp>.png per viewport, side-by-side-<ref>.png per image ref,
 *                   and for an existing page before-<vp>.png and before-after-<vp>.png
 *   4  tolerance    the redesign projects run at maxDiffPixelRatio 0.005 and the spec does not loosen it
 *   5  works        qa/tests/works/<app>/<kind>-<item>.works.spec.ts passes against the real API/DB
 *   6  stable       the item's visual set passes 3 runs in a row, no baseline touched (stable.ts)
 *   7  suite        the app's whole visual suite (old + redesign projects) passes
 *   8  typecheck    tsc clean for the app and for qa/
 *   9  build        `next build` for the app succeeds (into .next-gate/, beside a running dev server)
 *
 * --no-build skips 9 and makes the verdict INCOMPLETE, never PASS.
 * --static runs only checks 1-4 (files, no browser) and writes nothing: proves a repo-wide move left gated evidence intact.
 */

import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { imageSize } from './capture-reference';
import { IMAGE_EXT, listRefs, parseItem, readGate, REPO, VIEWPORTS, vpName, type Item } from './_item';
import { runStable, visualProjects } from './stable';
import { devAppCtl, resetDevServer } from './_reset';

/** Step 7's command. GATE_SUITE_WORKERS (default 2): the server dev stack has 12 threads and runs more. */
export function suiteArgs(app: string, projects: string[]) {
  const workers = process.env.GATE_SUITE_WORKERS ?? '2';
  return ['playwright', 'test', `--project=visual-${app}`, ...projects, '--update-snapshots=none', '--reporter=line', `--workers=${workers}`, '--retries=1'];
}

type Result = { name: string; ok: boolean | null; detail: string };

function section(notes: string, heading: string): string {
  const lines = notes.split('\n');
  const start = lines.findIndex((l) => l.startsWith(`## ${heading}`));
  if (start < 0) return '';
  const end = lines.findIndex((l, i) => i > start && l.startsWith('## '));
  return lines.slice(start + 1, end < 0 ? undefined : end).join('\n').trim();
}

const STUB_PHRASES = [
  'capture the current page at every viewport',
  'what is structurally different from the current page',
  'the sections or information this page did not have before',
];

function checkReferences(item: Item): Result {
  const problems: string[] = [];
  const refs = listRefs(item);
  const notes = existsSync(item.notesPath) ? readFileSync(item.notesPath, 'utf8') : '';

  // Owner ruling 2026-11-04 (one overall template): an item built from already-gated template
  // items names them in gate.json "reuses" instead of gathering references of its own. Each
  // named item must have passed its own gate, and "What we take" must say what is taken from it.
  const reuses = (existsSync(item.gatePath) ? (JSON.parse(readFileSync(item.gatePath, 'utf8')) as { reuses?: string[] }).reuses : undefined) ?? [];
  for (const r of reuses) {
    const gateFile = path.join(REPO, 'design', 'references', r, 'review', 'GATE.md');
    if (!existsSync(gateFile) || !/Verdict: \*\*PASS\*\*/.test(readFileSync(gateFile, 'utf8'))) problems.push(`reuses ${r}, which has no passing review/GATE.md`);
    if (!section(notes, 'What we take').includes(r)) problems.push(`"What we take" does not name the reused item ${r}`);
  }
  if (refs.length < 2 && !reuses.length) problems.push(`${refs.length} reference(s), at least 2 needed (or name the template items in gate.json "reuses")`);

  for (const ref of refs) {
    const full = path.join(item.dir, ref);
    if (IMAGE_EXT.test(ref)) {
      const size = imageSize(readFileSync(full));
      if (!size) problems.push(`${ref}: unreadable image`);
      else if (Math.max(size.width, size.height) < 1000) problems.push(`${ref}: ${size.width}x${size.height}, under 1000 px`);
    } else if (statSync(full).isDirectory() && readdirSync(full).length < 2) {
      problems.push(`${ref}: a frame strip needs its frames`);
    }
    const row = notes.split('\n').find((l) => l.startsWith(`| ${ref}`));
    if (!row || !/https?:\/\//.test(row)) problems.push(`${ref}: no NOTES.md row with its source URL`);
    // Owner rule, 2026-10-30: every reference is opened and looked at, and shows only the
    // design example, never the page around it. Column 5 of the row records that.
    const checked = row?.split('|')[5]?.trim() ?? '';
    if (row && !/^yes\b/i.test(checked)) problems.push(`${ref}: not checked by eye (NOTES.md "Checked" is "${checked || 'empty'}")`);
  }

  const take = section(notes, 'What we take');
  for (const ref of refs) {
    const tag = ref.slice(0, 6); // ref-01
    if (!take.includes(tag)) problems.push(`"What we take" says nothing about ${tag}`);
  }
  for (const h of ['What we deliberately do not take', 'Our states to design', 'Works check', 'Reference comparison']) {
    if (!section(notes, h)) problems.push(`NOTES.md "## ${h}" is empty or missing`);
  }
  if (item.isExistingPage) {
    const rebuilt = section(notes, 'Rebuilt, not restyled');
    if (!rebuilt) problems.push('NOTES.md "## Rebuilt, not restyled" is missing');
    for (const p of STUB_PHRASES) if (rebuilt.includes(p)) problems.push(`"Rebuilt, not restyled" still has the stub line "${p}..."`);
  }
  return { name: '1 references', ok: problems.length === 0, detail: problems.join('\n') || `${refs.length} refs: ${refs.join(', ')}` };
}

function checkCited(item: Item): Result {
  const needle = `design/references/${item.id}/`;
  const roots = [path.join('client', item.app), path.join('packages', 'design-system')];
  const res = spawnSync('git', ['grep', '-l', '-F', needle, '--', ...roots], { cwd: REPO, encoding: 'utf8' });
  const untracked = spawnSync('git', ['ls-files', '--others', '--exclude-standard', '--', ...roots], { cwd: REPO, encoding: 'utf8' })
    .stdout.split('\n')
    .filter((f) => f && /\.(tsx?|css)$/.test(f) && readFileSync(path.join(REPO, f), 'utf8').includes(needle));
  const files = [...new Set([...res.stdout.split('\n').filter(Boolean), ...untracked])];
  return { name: '2 cited', ok: files.length > 0, detail: files.length ? files.join('\n') : `nothing in ${roots.join(', ')} names ${needle}` };
}

function checkEvidence(item: Item): Result {
  const missing: string[] = [];
  const want = (f: string) => !existsSync(path.join(item.reviewDir, f)) && missing.push(`review/${f}`);
  for (const vp of VIEWPORTS[item.app]) want(`current-${vpName(vp)}.png`);
  for (const ref of listRefs(item).filter((r) => IMAGE_EXT.test(r))) want(`side-by-side-${ref.replace(IMAGE_EXT, '')}.png`);
  if (item.isExistingPage) {
    for (const vp of VIEWPORTS[item.app]) {
      want(`before-${vpName(vp)}.png`);
      want(`before-after-${vpName(vp)}.png`);
    }
  }
  return { name: '3 evidence', ok: missing.length === 0, detail: missing.length ? `missing (npm run compare): ${missing.join(', ')}` : 'all captures present' };
}

function checkTolerance(item: Item): Result {
  const config = readFileSync(path.join(REPO, 'playwright.config.ts'), 'utf8');
  const problems: string[] = [];
  if (!/const REDESIGN_MAX_DIFF_PIXEL_RATIO = 0\.005;/.test(config)) problems.push('playwright.config.ts no longer sets the redesign tolerance to 0.005');
  if (existsSync(item.visualSpec)) {
    for (const m of readFileSync(item.visualSpec, 'utf8').matchAll(/maxDiff(?:PixelRatio|Pixels)\s*:\s*([\d.]+)/g)) {
      if (m[0].includes('Pixels:') || Number(m[1]) > 0.005) problems.push(`the spec overrides tolerance: ${m[0]}`);
    }
  } else problems.push(`no visual spec ${path.relative(REPO, item.visualSpec)}`);
  return { name: '4 tolerance', ok: problems.length === 0, detail: problems.join('\n') || 'maxDiffPixelRatio 0.005' };
}

function run(name: string, cmd: string, args: string[], opts: { cwd?: string; env?: Record<string, string> } = {}): Result {
  const t0 = Date.now();
  const res = spawnSync(cmd, args, {
    cwd: opts.cwd ?? REPO,
    encoding: 'utf8',
    shell: true,
    env: { ...process.env, ...opts.env },
    maxBuffer: 64 * 1024 * 1024,
  });
  const out = (res.stdout ?? '') + (res.stderr ?? '');
  const tail = out.split('\n').filter((l) => l.trim()).slice(-15).join('\n');
  return { name, ok: res.status === 0, detail: `${cmd} ${args.join(' ')} (${Math.round((Date.now() - t0) / 1000)} s)\n${tail}` };
}

function main() {
  const args = process.argv.slice(2);
  const item = parseItem(args.find((a) => !a.startsWith('--')));
  readGate(item);
  const results: Result[] = [];
  const add = (r: Result) => {
    results.push(r);
    console.log(`${r.ok === null ? 'SKIP' : r.ok ? 'PASS' : 'FAIL'}  ${r.name}`);
  };

  add(checkReferences(item));
  add(checkCited(item));
  add(checkEvidence(item));
  add(checkTolerance(item));

  // --static: only the four file-based checks (no browser, no build, writes nothing). Used to
  // prove that a repo-wide change (a folder move, a rename) left every gated item's evidence intact.
  if (args.includes('--static')) {
    const bad = results.filter((r) => r.ok === false);
    console.log(bad.length ? `STATIC FAIL: ${item.id}` : `STATIC OK: ${item.id}`);
    for (const r of bad) console.log(`--- ${r.name}\n${r.detail}`);
    process.exit(bad.length ? 1 : 0);
  }

  resetDevServer(item.app);
  // --with=admin,...: other apps the works spec visits (theming/iconography checks an admin page). On the server dev stack they
  // run only for this step: kept up through the stable runs they took free RAM under the watchdog's 4 GB floor (2026-11-09).
  const withApps = (args.find((a) => a.startsWith('--with='))?.slice('--with='.length) ?? '').split(',').filter((a) => a && a !== item.app);
  for (const a of withApps) devAppCtl('start', a);
  add(
    existsSync(item.worksSpec)
      ? run('5 works', 'npx', ['playwright', 'test', path.relative(REPO, item.worksSpec).replace(/\\/g, '/'), `--project=works-${item.app}`, '--reporter=line'])
      : { name: '5 works', ok: false, detail: `no works spec ${path.relative(REPO, item.worksSpec)}` },
  );
  for (const a of withApps) devAppCtl('stop', a);

  const stable = runStable(item, 3);
  add({ name: '6 stable (3 runs)', ok: stable.ok, detail: stable.report });

  // One retry here only: three gates in a row (2026-11-01) failed this step on a different, already
  // gated harness each time (avatar, button + select, iconography), each passing alone: dev-server
  // load, not a regression. A real regression fails both tries; a retried pass is printed as
  // "flaky" with its name in GATE.md. The item's own set (step 6) stays strict: 3 runs, no retry.
  // --suite-from=<json>: step 7 taken from ONE suite run shared by a batch of gates (qa/scripts/gate-batch.ts), refused unless it
  // ran at this exact commit for this app. The suite is the same run for every item gated at the same code, so a batch of three
  // gates runs it once instead of three times (16 of each gate's ~20 min on the server, 2026-11-09).
  const suiteFrom = args.find((a) => a.startsWith('--suite-from='))?.slice('--suite-from='.length);
  if (suiteFrom) {
    const shared = JSON.parse(readFileSync(suiteFrom, 'utf8')) as { app: string; head: string; ok: boolean; detail: string };
    const here = spawnSync('git', ['rev-parse', 'HEAD'], { cwd: REPO, encoding: 'utf8' }).stdout.trim();
    // Gates in the batch write their own review/ evidence; any other tracked change since the suite ran voids it.
    const dirtyNow = spawnSync('git', ['diff', '--name-only', 'HEAD'], { cwd: REPO, encoding: 'utf8' })
      // Not code under test: the batch's own review/ evidence, tsc's incremental caches (step 8 rewrites them) and Claude
      // Code's own local settings.
      .stdout.split('\n').filter((f) => f && !/\/review\/|\.tsbuildinfo$|^\.claude\//.test(f)).join(', ');
    const valid = shared.app === item.app && shared.head === here && !dirtyNow;
    add({
      name: '7 suite',
      ok: valid ? shared.ok : false,
      detail: valid
        ? `shared batch run at ${here.slice(0, 8)} (${path.basename(suiteFrom)}):\n${shared.detail}`
        : `refused ${suiteFrom}: it ran for ${shared.app} at ${shared.head.slice(0, 8)}, this gate is ${item.app} at ${here.slice(0, 8)}${dirtyNow ? ' with tracked changes' : ''}`,
    });
  } else {
    resetDevServer(item.app);
    add(run('7 suite', 'npx', suiteArgs(item.app, visualProjects(item))));
  }

  const tscApp = run('8a typecheck app', 'npx', ['tsc', '--noEmit', '-p', '.'], { cwd: path.join(REPO, 'client', item.app) });
  const tscQa = run('8b typecheck qa', 'npx', ['tsc', '--noEmit', '-p', '.']);
  add({ name: '8 typecheck', ok: !!tscApp.ok && !!tscQa.ok, detail: `${tscApp.detail}\n${tscQa.detail}` });

  if (args.includes('--no-build')) {
    add({ name: '9 build', ok: null, detail: 'skipped with --no-build: the verdict cannot be PASS' });
  } else {
    // `next build` rewrites next-env.d.ts to reference .next-gate/types, which breaks tsc
    // wherever that folder does not exist (measured 2026-10-30): put it back afterwards.
    const nextEnv = path.join(REPO, 'client', item.app, 'next-env.d.ts');
    const saved = existsSync(nextEnv) ? readFileSync(nextEnv) : null;
    try {
      add(
        run('9 build', 'npx', ['next', 'build'], {
          cwd: path.join(REPO, 'client', item.app),
          env: { NEXT_DIST_DIR: '.next-gate', NEXT_PUBLIC_API_URL: '', NEXT_PUBLIC_WS_URL: '' },
        }),
      );
    } finally {
      if (saved) writeFileSync(nextEnv, saved);
    }
  }

  const failed = results.filter((r) => r.ok === false);
  const skipped = results.filter((r) => r.ok === null);
  const verdict = failed.length ? 'FAIL' : skipped.length ? 'INCOMPLETE' : 'PASS';
  const head = spawnSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: REPO, encoding: 'utf8' }).stdout.trim();
  const dirty = spawnSync('git', ['status', '--porcelain'], { cwd: REPO, encoding: 'utf8' }).stdout.trim() ? ' + uncommitted changes' : '';

  mkdirSync(item.reviewDir, { recursive: true });
  writeFileSync(
    path.join(item.reviewDir, 'GATE.md'),
    [
      `# Gate: ${item.id}`,
      '',
      `${new Date().toISOString()}, at ${head}${dirty}. Verdict: **${verdict}**`,
      '',
      ...results.flatMap((r) => [`## ${r.ok === null ? 'SKIP' : r.ok ? 'PASS' : 'FAIL'}: ${r.name}`, '', '```', r.detail.trim() || '(no output)', '```', '']),
    ].join('\n'),
  );
  console.log(`\nGATE ${verdict}: ${item.id} (review/GATE.md)`);
  for (const r of failed) console.log(`\n--- ${r.name}\n${r.detail}`);
  process.exit(verdict === 'PASS' ? 0 : 1);
}

if (require.main === module) main();
