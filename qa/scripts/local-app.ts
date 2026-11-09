/**
 * `tsx qa/scripts/local-app.ts <reset|start|stop> <app>`: the gate's app hooks (DEV_APP_RESET / DEV_APP_CTL) when some dev apps
 * run on THIS machine and the rest on the server. Set up by `npm run tunneled` with LOCAL_APPS=shop (owner 2026-11-09: while the
 * server PC is in heavy use, the dev app being gated runs here; the API and dev MySQL stay on the server, through the tunnel).
 *
 * A local app: `next dev` on its usual port (shop 3000, admin 3002, kiosk 3003: the origins the baselines were taken on), QA
 * mode, its /api proxy pointed at the tunnel's localhost:3001, V8 heap capped at 3 GB. reset = restart it when its process is
 * over 1.5 GB or not running (as dev-app-reset.ps1 does on the server). Stopped by the PID listening on its port on this
 * machine, with its process tree. Any other app is passed to the server's script over ssh.
 */

import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { openSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const PORTS: Record<string, number> = { shop: 3000, admin: 3002, kiosk: 3003 };
const LOCAL = (process.env.LOCAL_APPS ?? '').split(',').filter(Boolean);
const HOST = process.env.DEV_SERVER_SSH ?? 'transfer@100.122.239.125';
const repoRoot = path.resolve(__dirname, '../..');

const [action, app] = process.argv.slice(2);
if (!['reset', 'start', 'stop'].includes(action) || !(app in PORTS)) {
  console.error('usage: local-app.ts <reset|start|stop> <shop|admin|kiosk>');
  process.exit(2);
}

if (!LOCAL.includes(app)) {
  // Not local: the server's own scripts, by task name.
  const script = action === 'reset' ? `dev-app-reset.ps1 ${app}` : `dev-app-ctl.ps1 ${action} ${app}`;
  const r = spawnSync('ssh', ['-o', 'ServerAliveInterval=30', '-o', 'ConnectTimeout=30', HOST, `powershell -NoProfile -ExecutionPolicy Bypass -File E:/UniThrift/dev/infra/server/${script}`], { encoding: 'utf8' });
  process.stdout.write(r.stdout ?? '');
  process.exit(r.status ?? 1);
}

const port = PORTS[app];

/**
 * PID of the listening socket on the port on this machine, any address family. Not netstat: a `next dev` that binds only [::]
 * shows up there in no LISTENING row, and Get-NetTCPConnection reports it as "Closed" (memory: local-dev-servers-go-stale);
 * the listening socket is the one with no remote end (RemotePort 0), and its owner must still be alive (Windows keeps a dead
 * process's socket entry for a while: a just-stopped shop made `start` think it was up). No search by process name.
 */
function listenerPid(): number | null {
  const out = execFileSync(
    'powershell',
    ['-NoProfile', '-Command', `(Get-NetTCPConnection -LocalPort ${port} -ErrorAction SilentlyContinue | Where-Object { $_.RemotePort -eq 0 -and (Get-Process -Id $_.OwningProcess -ErrorAction SilentlyContinue) } | Select-Object -First 1).OwningProcess`],
    { encoding: 'utf8' },
  ).trim();
  return out ? Number(out) : null;
}
function workingSetMb(pid: number): number {
  const out = execFileSync('tasklist', ['/FI', `PID eq ${pid}`, '/FO', 'CSV', '/NH'], { encoding: 'utf8' });
  const m = /"([\d,.]+) K"/.exec(out);
  return m ? Math.round(Number(m[1].replace(/[,.]/g, '')) / 1024) : 0;
}
function stop() {
  const pid = listenerPid();
  if (pid) spawnSync('taskkill', ['/PID', String(pid), '/T', '/F'], { encoding: 'utf8' });
  return pid;
}
async function ready(): Promise<boolean> {
  for (let i = 0; i < 90; i++) {
    try {
      const res = await fetch(`http://localhost:${port}/`, { signal: AbortSignal.timeout(60_000) });
      if (res.status < 500) return true;
    } catch {}
    await new Promise((r) => setTimeout(r, 2000));
  }
  return false;
}
async function start() {
  if (listenerPid()) return true;
  const log = openSync(path.join(tmpdir(), `unithrift-local-${app}.log`), 'a');
  const child = spawn('npx', ['next', 'dev', '--turbopack', '--port', String(port)], {
    cwd: path.join(repoRoot, 'client', app),
    detached: true,
    shell: true,
    windowsHide: true,
    stdio: ['ignore', log, log],
    env: {
      ...process.env,
      NEXT_PUBLIC_QA_MODE: '1',
      // NEXT_PUBLIC_API_URL / NEXT_PUBLIC_WS_URL come from the app's .env.local (http://localhost:3001: the tunnel to the server's
      // dev API), exactly as the local dev setup the specs and baselines were written against: some works specs match API
      // requests by port 3001 (2026-11-09: proxy mode made the filter-bar and double-click specs see no request at all).
      API_INTERNAL_URL: 'http://127.0.0.1:3001',
      NODE_OPTIONS: '--max-old-space-size=3072',
    },
  });
  child.unref();
  return ready();
}

(async () => {
  if (action === 'stop') {
    console.log(`stopped local ${app} (pid ${stop() ?? 'none'})`);
  } else if (action === 'start') {
    console.log(`started local ${app}, ready=${await start()}`);
  } else {
    const pid = listenerPid();
    const mb = pid ? workingSetMb(pid) : 0;
    if (pid && mb < 1536) {
      console.log(`kept local ${app}: ${mb} MB`);
    } else {
      stop();
      console.log(`restarted local ${app} (was ${pid ? `${mb} MB` : 'not running'}), ready=${await start()}`);
    }
  }
})();
