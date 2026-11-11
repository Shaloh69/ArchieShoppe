/**
 * `npm run on-server -- <command ...>` / `npm run on-kiosk -- <command ...>`: run a test command ON the PC where the dev apps
 * run, and bring its results back. Owner 2026-11-10: no dev servers and no test browsers on this dev PC; Playwright runs where
 * the apps run. docs/decisions/dev-servers-on-server.md.
 *
 *   npm run on-server -- npm run gate -- pages/shop-sell                     shop and admin items (server PC)
 *   npm run on-kiosk  -- npm run gate -- pages/kiosk-buy                     kiosk items (kiosk PC)
 *   npm run on-kiosk  -- npx playwright test --project=visual-kiosk
 *
 * Server PC: everything on 127.0.0.1 there (API 31010, shop 31011, admin 31012, MySQL 31014).
 * Kiosk PC: the kiosk app on its own 127.0.0.1:31013; the API and MySQL on the server over the LAN path (~4 ms). A loopback
 * kiosk origin keeps the page a secure context, as in the baselines.
 *
 * Steps: sync (the server always, since the API reads the synced server code; the kiosk PC too for on-kiosk); run the command
 * in the dev checkout with UNITHRIFT_TEST_HOST set (playwright.config.ts refuses to run without it), Playwright's browsers on
 * that PC, and the gate's between-step hooks pointed at that PC's scripts; then the host's working tree is committed (detached,
 * throwaway) and brought back, and every file that differs from what was synced (GATE.md, review captures, baselines a run
 * wrote) is written into this working tree, unstaged. Gitignored output (test-runs, the HTML report) stays there.
 * Exit code: the remote command's.
 */

import { execFileSync } from 'node:child_process';
import { readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { APP_HOST, HOSTS, SERVER_TAILNET, SSH_OPTS, pullFile, runPs, runPsOut, type HostName } from './_hosts';
import { devSync } from './dev-sync';

process.env.GIT_SSH_COMMAND ??= `ssh ${SSH_OPTS.join(' ')}`;

const repoRoot = execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim();
const git = (args: string[]) => execFileSync('git', args, { cwd: repoRoot, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }).trim();

let args = process.argv.slice(2);
let hostName: HostName = 'server';
if (args[0]?.startsWith('--host=')) {
  const h = args[0].slice('--host='.length);
  if (h !== 'server' && h !== 'kiosk') {
    console.error(`unknown host ${h}`);
    process.exit(2);
  }
  hostName = h;
  args = args.slice(1);
}
const cmd = args;
if (!cmd.length) {
  console.error(`usage: npm run on-${hostName} -- <command ...>`);
  process.exit(2);
}
const host = HOSTS[hostName];

const env = Object.fromEntries(
  readFileSync(path.join(repoRoot, '.env.devserver'), 'utf8')
    .split(/\r?\n/)
    .map((l) => /^([A-Z0-9_]+)=(.*)$/.exec(l.trim()))
    .filter((m): m is RegExpExecArray => !!m)
    .map((m) => [m[1], m[2]]),
);
const dbUrl = new URL(env.DATABASE_URL);
dbUrl.hostname = hostName === 'server' ? '127.0.0.1' : SERVER_TAILNET;

// 1. Ship the working tree. DEV_SYNC_SERVER=0 (on-kiosk only) leaves the server's checkout alone: a gate running there must not
// have its files changed under it (a hot reload breaks its steps). Use it only when the server code has not changed since.
const skipServer = hostName === 'kiosk' && process.env.DEV_SYNC_SERVER === '0';
// The commit THIS host has checked out (the kiosk keeps its earlier one when the tree is unchanged): the result's parent.
const synced = devSync(hostName === 'server' ? ['server'] : skipServer ? ['kiosk'] : ['server', 'kiosk'])[hostName]!;

/** One value from the server dev API's E:/UniThrift/dev/server/.env ('' when absent). */
function serverDevSecret(key: string): string {
  const out = runPsOut(HOSTS.server, `(Select-String -Path 'E:/UniThrift/dev/server/.env' -Pattern '^${key}=' | Select-Object -First 1).Line`);
  return out.trim().replace(new RegExp(`^${key}=`), '').trim();
}

// 2. Run it there. PowerShell single quotes: a ' inside an argument is doubled.
const q = (s: string) => `'${s.replace(/'/g, "''")}'`;
const onServer = hostName === 'server';
const srv = onServer ? '127.0.0.1' : SERVER_TAILNET;
const vars: Record<string, string> = {
  UNITHRIFT_TEST_HOST: hostName,
  SHOP_URL: `http://${srv}:31011`,
  API_URL: `http://${srv}:31010`,
  // The admin on the PC running the command answers on loopback; on the other PC only a server-hosted admin is reachable.
  ADMIN_URL: APP_HOST.admin === hostName ? 'http://127.0.0.1:31012' : `http://${SERVER_TAILNET}:31012`,
  KIOSK_URL: 'http://127.0.0.1:31013',
  DATABASE_URL: dbUrl.toString(),
  PW_WEB_SERVERS: 'none',
  PLAYWRIGHT_BROWSERS_PATH: host.browsers,
  npm_config_cache: host.npmCache,
  DEV_REMOTE: '',
  GATE_SUITE_WORKERS: process.env.GATE_SUITE_WORKERS ?? host.workers,
  GATE_STABLE_WORKERS: process.env.GATE_STABLE_WORKERS ?? host.workers,
  // qa/scripts/gate-batch.ts: other dev apps stopped while a shared suite runs, started again for the per-item steps.
  DEV_APP_CTL: host.appCtl,
  // qa/scripts/_reset.ts: restart the app between gate steps when it has grown (the watchdog's cap never fires mid-run).
  DEV_APP_RESET: host.appReset,
  // bridge-e2e (api-audit) runs the real bridge, which needs pyserial + websocket-client: a dev-only venv on the server's E:.
  // NEVER on the kiosk PC: the bridge holds a one-per-machine named mutex, which the LIVE bridge there owns.
  ...(onServer ? { PYTHON: 'E:\\UniThrift\\venv-bridge\\Scripts\\python.exe' } : {}),
  // A spec that plays a locker board on the SERVER's dev API (qa/tests/_fake-board.ts) needs that API's ESP_WS_SECRET; on the server
  // espSecret() reads it from server/.env, the kiosk PC's checkout has none. Passed like the dev DATABASE_URL above: in the run
  // script's environment (on the kiosk PC that script is a temp file, cleared by the next run after an hour), never in the repo.
  ...(onServer ? {} : { ESP_WS_SECRET: serverDevSecret('ESP_WS_SECRET') }),
};
const exe = (c: string) => (c === 'npm' || c === 'npx' ? `& 'C:\\Program Files\\nodejs\\${c}.cmd'` : `& ${q(c)}`);
const lines = [
  ...Object.entries(vars).map(([k, v]) => `$env:${k}=${q(v)}`),
  // Node is not on the kiosk PC's PATH for an ssh session started before it was installed; harmless on the server.
  `$env:Path = 'C:\\Program Files\\nodejs;' + $env:Path`,
  // On the kiosk PC the live kiosk screen shares four threads with the run: everything this starts inherits below-normal.
  ...(onServer ? [] : [`(Get-Process -Id $PID).PriorityClass = 'BelowNormal'`]),
  `Set-Location ${host.devDir}`,
  // The kiosk PC's Prisma client (the works helper's DB access) is regenerated when the schema changed since the last time
  // (2026-11-10: a client older than the VerificationRequest model failed a works spec there). The server's dev API owns its own.
  ...(onServer
    ? []
    : [
        "$h = (Get-FileHash server/prisma/schema.prisma).Hash; $stamp = 'C:/UniThrift/tmp/prisma-schema.hash'",
        "if (-not (Test-Path $stamp) -or (Get-Content $stamp) -ne $h) { & 'C:/Program Files/nodejs/npx.cmd' --prefix server prisma generate --schema server/prisma/schema.prisma 2>&1 | Select-Object -Last 1; if ($LASTEXITCODE -eq 0) { Set-Content $stamp $h } }",
      ]),
  // Dead pooled DB connections in the dev API after an idle gap failed the first tests of a run (session 19): warm it first.
  "& 'C:\\Program Files\\nodejs\\node.exe' qa/scripts/warm-api.mjs $env:API_URL",
  `${exe(cmd[0])} ${cmd.slice(1).map(q).join(' ')}`,
  'exit $LASTEXITCODE',
];
const t0 = Date.now();
const run = runPs(host, onServer ? lines.join('; ') : lines.join('\n'), { inherit: true });
const code = run.status ?? 1;
console.log(`on-${hostName}: exit ${code} after ${Math.round((Date.now() - t0) / 1000)} s`);

// 3. Bring back what the run changed in tracked (or new, not ignored) files.
let result: string;
if (onServer) {
  result = execFileSync(
    'ssh',
    [...SSH_OPTS, host.ssh, `Set-Location ${host.devDir}; git add -A 2>$null; $t = git write-tree; $c = git commit-tree $t -p ${synced} -m on-server-result; git update-ref refs/sync/result $c; $c`],
    { encoding: 'utf8' },
  ).trim().split(/\s+/).pop()!;
  // A bare hash cannot be fetched ("unadvertised object"): it is fetched through the ref it was just given.
  git(['fetch', '--quiet', `${host.ssh}:${host.devDir}`, 'refs/sync/result']);
} else {
  // The kiosk PC: a bundle of the result commit (only what this machine lacks: everything past the synced commit), over scp.
  const tmpWin = host.tmp.replace(/\//g, '\\');
  const out = runPsOut(
    host,
    [
      `Set-Location ${host.devDir}`,
      'git add -A 2>$null',
      '$t = git write-tree',
      `if ($t -eq (git log -1 --format=%T ${synced})) { 'SAME ${synced}'; exit 0 }`,
      `$c = git commit-tree $t -p ${synced} -m on-kiosk-result`,
      "if (-not $c) { 'NO-RESULT-COMMIT'; exit 1 }",
      'git update-ref refs/sync/result $c',
      `git bundle create --quiet ${tmpWin}\\kiosk-result.bundle refs/sync/result ^${synced}`,
      "'BUNDLE ' + $c",
    ].join('\n'),
  ).trim();
  const [kind, sha] = out.split(/\s+/).slice(-2);
  result = sha;
  if (kind === 'BUNDLE') {
    const local = path.join(tmpdir(), `unithrift-kiosk-result-${process.pid}.bundle`);
    try {
      pullFile(host, `${host.tmp}/kiosk-result.bundle`, local);
      git(['fetch', '--quiet', local, '+refs/sync/result:refs/sync/kiosk-result']);
    } finally {
      rmSync(local, { force: true });
    }
  }
}
const changed = result === synced ? [] : git(['diff', '--name-only', '--no-renames', synced, result]).split('\n').filter(Boolean);
const deleted = new Set(result === synced ? [] : git(['diff', '--name-only', '--no-renames', '--diff-filter=D', synced, result]).split('\n').filter(Boolean));
const written = changed.filter((f) => !deleted.has(f));
if (written.length) {
  // checkout <commit> -- paths writes the files (and stages them); unstage so they read as ordinary edits.
  for (let i = 0; i < written.length; i += 200) git(['checkout', result, '--', ...written.slice(i, i + 200)]);
  git(['reset', '--quiet', '--', ...written]);
}
console.log(`on-${hostName}: ${written.length} file(s) brought back${written.length ? ':\n  ' + written.slice(0, 30).join('\n  ') + (written.length > 30 ? `\n  ... ${written.length - 30} more` : '') : ''}`);
if (deleted.size) console.log(`on-${hostName}: the run deleted ${deleted.size} file(s) there; not deleted here: ${[...deleted].slice(0, 10).join(', ')}`);
process.exit(code);
