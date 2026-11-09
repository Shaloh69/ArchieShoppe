/**
 * `npm run on-server -- <command ...>`: run a test command ON the server PC, beside the dev stack, and bring its results back.
 *
 *   npm run on-server -- npm run gate -- pages/shop-sell
 *   npm run on-server -- npx playwright test qa/tests/works/shop/pages-wallet.works.spec.ts --project=works-shop
 *
 * Why (2026-11-09): over Tailscale the dev apps are only as fast as the link. When it falls back to a DERP relay (hkg,
 * ~200 ms, low bandwidth) a warm /sell took 42-72 s to load in dev mode and gates timed out. Run on the server, Playwright
 * talks to 127.0.0.1 and the link carries only the sync and the results. It also keeps Chromium off the dev machine (owner
 * 2026-11-09: save this machine's memory). Pixel parity was checked first: 31 of 33 pages-sell baselines taken on the dev machine
 * matched on the server; the other two were a spec race (fixed), not rendering.
 *
 * Steps: `npm run dev:sync`; run the command in E:\UniThrift\dev with loopback URLs (SHOP/ADMIN/KIOSK/API_URL,
 * DATABASE_URL from .env.devserver with the host swapped to 127.0.0.1, PW_WEB_SERVERS=none, Playwright's browsers on E:);
 * then the server's working tree is committed (detached, throwaway) and fetched here, and every file that differs from what
 * was synced (GATE.md, review captures, baselines a run wrote) is written into this working tree, unstaged. Gitignored output
 * (design/screenshots/test-runs, the HTML report) stays on the server.
 * Exit code: the remote command's.
 */

import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';

const HOST = process.env.DEV_SERVER_SSH ?? 'transfer@desktop-gklhcri';
// A dead link (the Tailscale relay changes path) must error out, not hang a queue forever (2026-11-09: one did, 35 min).
const SSH_OPTS = ['-o', 'ServerAliveInterval=30', '-o', 'ServerAliveCountMax=4', '-o', 'ConnectTimeout=30'];
process.env.GIT_SSH_COMMAND ??= `ssh ${SSH_OPTS.join(' ')}`;

const DEV_DIR = 'E:/UniThrift/dev';
const repoRoot = execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim();
const git = (args: string[]) => execFileSync('git', args, { cwd: repoRoot, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }).trim();

const cmd = process.argv.slice(2);
if (!cmd.length) {
  console.error('usage: npm run on-server -- <command ...>');
  process.exit(2);
}

const env = Object.fromEntries(
  readFileSync(path.join(repoRoot, '.env.devserver'), 'utf8')
    .split(/\r?\n/)
    .map((l) => /^([A-Z0-9_]+)=(.*)$/.exec(l.trim()))
    .filter((m): m is RegExpExecArray => !!m)
    .map((m) => [m[1], m[2]]),
);
const dbUrl = new URL(env.DATABASE_URL);
dbUrl.hostname = '127.0.0.1';

// 1. Ship the working tree.
const sync = spawnSync('npx', ['tsx', 'qa/scripts/dev-sync.ts'], { cwd: repoRoot, stdio: 'inherit', shell: true, env: { ...process.env, DEV_SERVER_SSH: HOST } });
if (sync.status !== 0) process.exit(sync.status ?? 1);
const synced = git(['ls-remote', `${HOST}:${DEV_DIR}`, 'refs/sync/wip']).split(/\s+/)[0];

// 2. Run it there. PowerShell single quotes: a ' inside an argument is doubled.
const q = (s: string) => `'${s.replace(/'/g, "''")}'`;
const vars: Record<string, string> = {
  SHOP_URL: 'http://127.0.0.1:31011',
  API_URL: 'http://127.0.0.1:31010',
  ADMIN_URL: 'http://127.0.0.1:31012',
  KIOSK_URL: 'http://127.0.0.1:31013',
  DATABASE_URL: dbUrl.toString(),
  PW_WEB_SERVERS: 'none',
  PLAYWRIGHT_BROWSERS_PATH: 'E:\\UniThrift\\pw-browsers',
  npm_config_cache: 'E:\\UniThrift\\npm-cache',
  DEV_REMOTE: '',
  // The server has 12 threads; the suite (step 7, or gate:batch's shared run) takes 4 workers there (local default stays 2).
  // 3, not 4: the server PC is also someone's desktop (Office, Edge, Discord: ~2.5 GB on 2026-11-09), and the watchdog's 4 GB
  // free-RAM floor protects live UniThrift, EngiRent, EcoCharge and that person first.
  GATE_SUITE_WORKERS: '3',
  // The 3 stable runs had no worker cap, so Playwright took half the server's threads (6 browsers); with shop + admin up that
  // took free RAM under the watchdog's 4 GB floor (2026-11-09 20:09). 3 is plenty for one item's ~33 captures.
  GATE_STABLE_WORKERS: '3',
  // qa/scripts/gate-batch.ts: other dev apps stopped while a shared suite runs, started again for the per-item steps.
  DEV_APP_CTL: 'powershell -NoProfile -ExecutionPolicy Bypass -File E:/UniThrift/dev/infra/server/dev-app-ctl.ps1',
  // qa/scripts/_reset.ts: restart the app between gate steps when it is over 1.5 GB (the 3 GB watchdog never fires mid-run).
  DEV_APP_RESET: 'powershell -NoProfile -ExecutionPolicy Bypass -File E:/UniThrift/dev/infra/server/dev-app-reset.ps1',
};
const exe = (c: string) => (c === 'npm' || c === 'npx' ? `& 'C:\\Program Files\\nodejs\\${c}.cmd'` : `& ${q(c)}`);
const script = [
  ...Object.entries(vars).map(([k, v]) => `$env:${k}=${q(v)}`),
  `Set-Location ${DEV_DIR}`,
  `${exe(cmd[0])} ${cmd.slice(1).map(q).join(' ')}`,
  'exit $LASTEXITCODE',
].join('; ');
const t0 = Date.now();
const run = spawnSync('ssh', [...SSH_OPTS, HOST, script], { stdio: 'inherit' });
const code = run.status ?? 1;
console.log(`on-server: exit ${code} after ${Math.round((Date.now() - t0) / 1000)} s`);

// 3. Bring back what the run changed in tracked (or new, not ignored) files.
const result = execFileSync(
  'ssh',
  [...SSH_OPTS, HOST, `Set-Location ${DEV_DIR}; git add -A 2>$null; $t = git write-tree; $c = git commit-tree $t -p ${synced} -m on-server-result; git update-ref refs/sync/result $c; $c`],
  { encoding: 'utf8' },
).trim().split(/\s+/).pop()!;
// A bare hash cannot be fetched ("unadvertised object"): it is fetched through the ref it was just given.
git(['fetch', '--quiet', `${HOST}:${DEV_DIR}`, 'refs/sync/result']);
const changed = git(['diff', '--name-only', '--no-renames', synced, result]).split('\n').filter(Boolean);
const deleted = new Set(git(['diff', '--name-only', '--no-renames', '--diff-filter=D', synced, result]).split('\n').filter(Boolean));
const written = changed.filter((f) => !deleted.has(f));
if (written.length) {
  // checkout <commit> -- paths writes the files (and stages them); unstage so they read as ordinary edits.
  for (let i = 0; i < written.length; i += 200) git(['checkout', result, '--', ...written.slice(i, i + 200)]);
  git(['reset', '--quiet', '--', ...written]);
}
console.log(`on-server: ${written.length} file(s) brought back${written.length ? ':\n  ' + written.slice(0, 30).join('\n  ') + (written.length > 30 ? `\n  ... ${written.length - 30} more` : '') : ''}`);
if (deleted.size) console.log(`on-server: the run deleted ${deleted.size} file(s) there; not deleted here: ${[...deleted].slice(0, 10).join(', ')}`);
process.exit(code);
