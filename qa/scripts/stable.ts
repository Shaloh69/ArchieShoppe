/**
 * `npm run stable -- <kind>/<folder> [--runs=3]`
 *
 * Phase 5D §5D.1 / CLAUDE.md §1.2 "Stable": the item's whole visual set passes N runs in a
 * row (default 3) at every viewport its app ships at, with no baseline written in between.
 *
 * Proven, not trusted: every baseline file of the item is hashed before the first run and
 * after each run, and any change, addition or removal fails the check, as does a missing
 * baseline (`--update-snapshots=none`, so Playwright cannot quietly write one). The result
 * goes to review/stable.md.
 */

import { spawnSync } from 'node:child_process';
import { resetDevServer } from './_reset';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { parseItem, REPO, VIEWPORTS, type Item } from './_item';

export function baselineDir(item: Item) {
  return path.join(REPO, 'design', 'baselines', 'redesign', item.app, path.basename(item.visualSpec));
}

function hashBaselines(item: Item): Map<string, string> {
  const dir = baselineDir(item);
  const out = new Map<string, string>();
  if (!existsSync(dir)) return out;
  for (const f of readdirSync(dir)) {
    out.set(f, createHash('sha256').update(readFileSync(path.join(dir, f))).digest('hex'));
  }
  return out;
}

function sameHashes(a: Map<string, string>, b: Map<string, string>): string[] {
  const diffs: string[] = [];
  for (const [k, v] of a) if (b.get(k) !== v) diffs.push(b.has(k) ? `changed ${k}` : `removed ${k}`);
  for (const k of b.keys()) if (!a.has(k)) diffs.push(`added ${k}`);
  return diffs;
}

export function visualProjects(item: Item) {
  return VIEWPORTS[item.app].map((v) => `--project=rd-${item.app}-${v.width}`);
}

export function runStable(item: Item, runs = 3): { ok: boolean; report: string } {
  if (!existsSync(item.visualSpec)) {
    return { ok: false, report: `no visual spec at ${path.relative(REPO, item.visualSpec)}` };
  }
  const start = hashBaselines(item);
  if (start.size === 0) {
    return { ok: false, report: `no baselines in ${path.relative(REPO, baselineDir(item))}: create them once with --update-snapshots, read them, then run this` };
  }

  const lines = [`baselines: ${start.size} files in ${path.relative(REPO, baselineDir(item)).replace(/\\/g, '/')}`];
  let ok = true;
  for (let i = 1; i <= runs; i++) {
    resetDevServer(item.app); // server dev stack: under the 3 GB cap before each run (qa/scripts/_reset.ts)
    const t0 = Date.now();
    const res = spawnSync(
      'npx',
      ['playwright', 'test', path.relative(REPO, item.visualSpec).replace(/\\/g, '/'), ...visualProjects(item), '--update-snapshots=none', '--reporter=line', ...(process.env.GATE_STABLE_WORKERS ? [`--workers=${process.env.GATE_STABLE_WORKERS}`] : [])],
      { cwd: REPO, encoding: 'utf8', shell: true },
    );
    const summary = (res.stdout + res.stderr).split('\n').filter((l) => /\d+ (passed|failed|flaky|skipped)/.test(l)).join('; ').trim();
    const drift = sameHashes(start, hashBaselines(item));
    const pass = res.status === 0 && drift.length === 0;
    lines.push(`run ${i}: ${pass ? 'PASS' : 'FAIL'} in ${Math.round((Date.now() - t0) / 1000)} s (${summary || 'no summary'})${drift.length ? `; baselines touched: ${drift.join(', ')}` : ''}`);
    if (!pass) {
      ok = false;
      lines.push((res.stdout + res.stderr).split('\n').filter((l) => /Error|expected|✘|failed/i.test(l)).slice(0, 30).join('\n'));
      break;
    }
  }
  return { ok, report: lines.join('\n') };
}

if (require.main === module) {
  const args = process.argv.slice(2);
  const item = parseItem(args.find((a) => !a.startsWith('--')));
  const runs = Number(args.find((a) => a.startsWith('--runs='))?.slice(7) ?? 3);
  const { ok, report } = runStable(item, runs);
  mkdirSync(item.reviewDir, { recursive: true });
  writeFileSync(
    path.join(item.reviewDir, 'stable.md'),
    `# ${item.id}: stability, ${runs} consecutive runs\n\n${new Date().toISOString()}\n\n\`\`\`\n${report}\n\`\`\`\n\nResult: ${ok ? 'PASS' : 'FAIL'}\n`,
  );
  console.log(report);
  console.log(ok ? `\nSTABLE: ${runs} runs, no baseline touched` : '\nNOT STABLE');
  process.exit(ok ? 0 : 1);
}
