/**
 * `npm run tunneled -- <command ...>`: run a test command HERE, with its browsers here, against the dev stack on the server PC
 * through an SSH tunnel that makes it look local:
 *
 *   localhost:3000 -> server 31011 (shop)    localhost:3002 -> 31012 (admin)    localhost:3309 -> 31014 (dev MySQL)
 *   localhost:3001 -> server 31010 (API)     localhost:3003 -> 31013 (kiosk)
 *
 *   npm run tunneled -- npm run gate:batch -- --with=admin theming/iconography pages/shop-messages
 *
 * Owner 2026-11-09: when the server PC is busy (someone using it: ~6 GB free), its dev servers stay there (the big memory users)
 * and only the Chromium test browsers run on this machine (~1 GB, only while a test runs). Why a tunnel and not the server's
 * Tailscale URLs: http://<tailscale ip> is not a secure context, and the clipboard test failed there even with Chromium's
 * insecure-origin flag; through the tunnel every page is http://localhost, the same origin the baselines were taken on (the
 * kiosk QR encodes localhost:3000 too), so nothing in the tests or config differs from a local run.
 *
 * Steps: `npm run dev:sync`; start the tunnel if localhost:3000 is not already answering (a detached `ssh -N`, keepalives on,
 * ExitOnForwardFailure); run the command with PW_WEB_SERVERS=none (never start local dev servers), DATABASE_URL to the dev MySQL
 * through the tunnel, and the gate's server-side hooks (restart an app between steps, stop/start apps around a shared suite)
 * called over ssh. Results are written here directly. The tunnel stays up for the next run; it holds no memory to speak of.
 */

import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import net from 'node:net';
import path from 'node:path';

const HOST = process.env.DEV_SERVER_SSH ?? 'transfer@100.122.239.125';
const SSH_OPTS = ['-o', 'ServerAliveInterval=30', '-o', 'ServerAliveCountMax=4', '-o', 'ConnectTimeout=30'];
const FORWARDS: [number, number][] = [[3000, 31011], [3001, 31010], [3002, 31012], [3003, 31013], [3309, 31014]];
const repoRoot = execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim();

const cmd = process.argv.slice(2);
if (!cmd.length) {
  console.error('usage: npm run tunneled -- <command ...>');
  process.exit(2);
}

const listening = (port: number) =>
  new Promise<boolean>((resolve) => {
    const s = net.connect({ host: '127.0.0.1', port }, () => (s.destroy(), resolve(true)));
    s.on('error', () => resolve(false));
    s.setTimeout(3000, () => (s.destroy(), resolve(false)));
  });

async function main() {
  const sync = spawnSync('npx', ['tsx', 'qa/scripts/dev-sync.ts'], { cwd: repoRoot, stdio: 'inherit', shell: true, env: { ...process.env, DEV_SERVER_SSH: HOST } });
  if (sync.status !== 0) process.exit(sync.status ?? 1);

  // LOCAL_APPS=shop[,admin,kiosk] (owner 2026-11-09: while the server PC is in heavy use): those dev apps run HERE on their usual
  // ports (qa/scripts/local-app.ts), so the tunnel must not forward their ports. The tunnel is rebuilt to match each run.
  const LOCAL_PORTS: Record<string, number> = { shop: 3000, admin: 3002, kiosk: 3003 };
  const localApps = (process.env.LOCAL_APPS ?? '').split(',').filter(Boolean);
  const forwards = FORWARDS.filter(([l]) => !localApps.some((a) => LOCAL_PORTS[a] === l));
  // Every earlier tunnel of ours goes first: the PID recorded when it was started, plus any process listening on one of the
  // forwarded ports in EITHER address family (2026-11-09: an IPv4-only lookup missed one, and its 127.0.0.1:3000 listener kept
  // taking the shop's traffic to the server). Local apps' own ports are left alone.
  const pidFile = path.join(tmpdir(), 'unithrift-tunnel.pid');
  const stale = new Set<number>();
  if (existsSync(pidFile)) stale.add(Number(readFileSync(pidFile, 'utf8').trim()));
  const tunnelPorts = FORWARDS.map(([l]) => l).filter((l) => !localApps.some((a) => LOCAL_PORTS[a] === l));
  for (const line of execFileSync('netstat', ['-ano'], { encoding: 'utf8' }).split('\n')) {
    const m = /^\s*TCP\s+\S*[:\]](\d+)\s+\S+\s+LISTENING\s+(\d+)/.exec(line);
    if (m && tunnelPorts.includes(Number(m[1]))) stale.add(Number(m[2]));
  }
  for (const pid of stale) if (pid > 0) spawnSync('taskkill', ['/PID', String(pid), '/T', '/F']);
  for (let i = 0; i < 10 && (await listening(3309)); i++) await new Promise((r) => setTimeout(r, 500));
  {
    const args = [...SSH_OPTS, '-o', 'ExitOnForwardFailure=yes', '-N', ...forwards.flatMap(([l, r]) => ['-L', `${l}:127.0.0.1:${r}`]), HOST];
    const child = spawn('ssh', args, { detached: true, stdio: 'ignore', windowsHide: true });
    child.unref();
    writeFileSync(pidFile, String(child.pid));
    for (let i = 0; i < 30 && !(await listening(3309)); i++) await new Promise((r) => setTimeout(r, 1000));
    if (!(await listening(3309))) {
      console.error('tunneled: the tunnel did not come up (is something local already on 3000-3003 or 3309?)');
      process.exit(1);
    }
    console.log(`tunneled: tunnel up (ssh pid ${child.pid}): ${forwards.map(([l, r]) => `${l}->${r}`).join(' ')}${localApps.length ? `; local: ${localApps.join(', ')}` : ''}`);
  }

  const env = Object.fromEntries(
    readFileSync(path.join(repoRoot, '.env.devserver'), 'utf8')
      .split(/\r?\n/)
      .map((l) => /^([A-Z0-9_]+)=(.*)$/.exec(l.trim()))
      .filter((m): m is RegExpExecArray => !!m)
      .map((m) => [m[1], m[2]]),
  );
  const remotePs = (script: string) => `ssh ${SSH_OPTS.join(' ')} ${HOST} powershell -NoProfile -ExecutionPolicy Bypass -File E:/UniThrift/dev/infra/server/${script}`;
  const t0 = Date.now();
  const run = spawnSync(cmd[0], cmd.slice(1), {
    cwd: repoRoot,
    stdio: 'inherit',
    shell: true,
    env: {
      ...process.env,
      DEV_REMOTE: '',
      PW_WEB_SERVERS: 'none',
      DATABASE_URL: `mysql://unithrift:${env.DEV_MYSQL_PASSWORD}@127.0.0.1:3309/unithrift`,
      // local-app.ts acts on the LOCAL_APPS here and passes every other app to the server's scripts over ssh.
      DEV_APP_RESET: (process.env.LOCAL_APPS ? 'npx tsx qa/scripts/local-app.ts reset' : remotePs('dev-app-reset.ps1')),
      DEV_APP_CTL: (process.env.LOCAL_APPS ? 'npx tsx qa/scripts/local-app.ts' : remotePs('dev-app-ctl.ps1')),
      GATE_SUITE_WORKERS: process.env.GATE_SUITE_WORKERS ?? '3',
      GATE_STABLE_WORKERS: process.env.GATE_STABLE_WORKERS ?? '3',
    },
  });
  console.log(`tunneled: exit ${run.status} after ${Math.round((Date.now() - t0) / 1000)} s`);
  process.exit(run.status ?? 1);
}

main();
