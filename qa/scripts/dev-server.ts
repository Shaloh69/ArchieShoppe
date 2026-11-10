/**
 * `npm run dev:server -- <start|stop|restart|status> [db] [api] [shop] [admin] [kiosk]`
 *
 * Starts and stops the dev stack where it lives (owner 2026-11-09 + 2026-11-10, docs/decisions/dev-servers-on-server.md):
 * the dev MySQL, API, shop and admin on the server PC; the kiosk app on the kiosk PC (DEV_KIOSK_ON=server: on the server).
 * Nothing dev ever runs on this machine. Only the app in use should run:
 *   npm run dev:server -- start db api shop      a shop session
 *   npm run dev:server -- start kiosk             the kiosk app on the kiosk PC (it uses the server's API and MySQL)
 *   npm run dev:server -- stop shop               done with it
 *   npm run dev:server -- status                  both PCs: ports, memory, free RAM, watchdog log
 * With no target, start/stop/restart mean the three apps (never the database or the API).
 *
 * Process safety: on the shared server (docs/decisions/shared-server-process-safety.md) apps and the API are started/stopped
 * ONLY by their exact scheduled-task names, the database ONLY by its exact container name; status reads the PID listening on
 * each owned port (31010-31014). On the kiosk PC (which runs the LIVE kiosk) only the task UniThriftDevKiosk is ever started
 * or stopped (infra/kiosk/dev/dev-app.ps1); the live tasks are only read. Nothing here searches processes by name.
 */

import { APP_HOST, HOSTS, runPs, type HostName } from './_hosts';

const TARGETS = {
  db: { task: 'UniThriftDevMysql', port: 31014, container: 'unithrift-mysql-dev', host: 'server' as HostName },
  api: { task: 'UniThriftDevApi', port: 31010, host: 'server' as HostName },
  shop: { task: 'UniThriftDevShop', port: 31011, host: APP_HOST.shop },
  admin: { task: 'UniThriftDevAdmin', port: 31012, host: APP_HOST.admin },
  kiosk: { task: 'UniThriftDevKiosk', port: 31013, host: APP_HOST.kiosk },
} as const;
type Target = keyof typeof TARGETS;

const [cmd, ...rest] = process.argv.slice(2);
const named = rest.filter((r): r is Target => r in TARGETS);
const unknown = rest.filter((r) => !(r in TARGETS));
if (unknown.length || !['start', 'stop', 'restart', 'status'].includes(cmd ?? '')) {
  console.error(`usage: npm run dev:server -- <start|stop|restart|status> [${Object.keys(TARGETS).join('|')} ...]`);
  process.exit(2);
}
const targets: Target[] = named.length ? named : cmd === 'status' ? (Object.keys(TARGETS) as Target[]) : ['shop', 'admin', 'kiosk'];

// ── the server PC ─────────────────────────────────────────────────────────────
function stopScript(t: Target): string {
  const x = TARGETS[t];
  return 'container' in x ? `docker stop ${x.container} | Out-Null` : `Stop-ScheduledTask -TaskName ${x.task}`;
}
function startScript(t: Target): string {
  const x = TARGETS[t];
  // The database: `docker start` is idempotent and fails by itself if 31014 were taken.
  if ('container' in x) return `Start-ScheduledTask -TaskName ${x.task}`;
  // Re-check the port just before starting: if it is already held while our task is not running,
  // something else owns it now: refuse instead of fighting it.
  return (
    `& { $c = Get-NetTCPConnection -LocalPort ${x.port} -ErrorAction SilentlyContinue | Where-Object { $_.RemotePort -eq 0 } | Select-Object -First 1; ` +
    `if ($c -and (Get-ScheduledTask -TaskName ${x.task}).State -ne 'Running') { "REFUSED ${t}: port ${x.port} is held by pid $($c.OwningProcess), not by ${x.task}" } ` +
    `else { Start-ScheduledTask -TaskName ${x.task} } }`
  );
}
const serverStatus = (ts: Target[]) => `
$free = [math]::Round((Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory / 1024)
$list = @()
${ts.map((t) => `$list += ,@('${t}','${TARGETS[t].task}',${TARGETS[t].port})`).join('\n')}
foreach ($x in $list) {
  $task = (Get-ScheduledTask -TaskName $x[1] -ErrorAction SilentlyContinue).State
  $c = Get-NetTCPConnection -LocalPort $x[2] -ErrorAction SilentlyContinue | Where-Object { $_.RemotePort -eq 0 } | Select-Object -First 1
  $mem = ''
  if ($c) { $p = Get-Process -Id $c.OwningProcess -ErrorAction SilentlyContinue; if ($p) { $mem = '{0:N0} MB' -f ($p.WorkingSet64 / 1MB) } }
  '{0,-6} {1,-18} task={2,-8} port {3} {4,-10} {5}' -f $x[0], $x[1], $task, $x[2], $(if ($c) { 'LISTENING' } else { '-' }), $mem
}
'free RAM: ' + $free + ' MB'
if (Test-Path E:/UniThrift/logs/dev-watchdog.log) { 'watchdog (last 3):'; Get-Content E:/UniThrift/logs/dev-watchdog.log -Tail 3 }
`;

function onServer(ts: Target[]): number {
  if (!ts.length) return 0;
  if (cmd === 'status') {
    console.log(`── server PC (${HOSTS.server.ssh})`);
    return runPs(HOSTS.server, serverStatus(ts), { inherit: true }).status ?? 1;
  }
  const parts: string[] = [];
  if (cmd === 'stop' || cmd === 'restart') parts.push(...ts.map(stopScript));
  if (cmd === 'restart') parts.push('Start-Sleep -Seconds 3');
  if (cmd === 'start' || cmd === 'restart') parts.push(...ts.map(startScript));
  const code = runPs(HOSTS.server, parts.join('; '), { inherit: true }).status ?? 1;
  console.log(`${cmd}: ${ts.join(', ')} (task names on ${HOSTS.server.ssh}). Next dev cold-starts take 30-90 s; check with: npm run dev:server -- status`);
  return code;
}

// ── the kiosk PC: the kiosk app, and the admin when DEV_ADMIN_ON=kiosk ──────────
function onKiosk(ts: Target[]): number {
  if (!ts.length) return 0;
  const script = 'C:/UniThrift/dev/infra/kiosk/dev/dev-app.ps1';
  const call = (a: string, app: string) => `& powershell -NoProfile -ExecutionPolicy Bypass -File ${script} ${a} ${app}`;
  if (cmd === 'status') console.log(`── kiosk PC (${HOSTS.kiosk.ssh})`);
  const steps =
    cmd === 'status' ? [call('status', 'kiosk')] : ts.flatMap((t) => (cmd === 'restart' ? [call('stop', t), call('start', t)] : [call(cmd, t)]));
  const code = runPs(HOSTS.kiosk, steps.join('\n') + '\nexit $LASTEXITCODE', { inherit: true }).status ?? 1;
  if (cmd !== 'status') console.log(`${cmd}: ${ts.join(', ')} (task names on ${HOSTS.kiosk.ssh}, 127.0.0.1 there)`);
  return code;
}

const codes = [onServer(targets.filter((t) => TARGETS[t].host === 'server')), onKiosk(targets.filter((t) => TARGETS[t].host === 'kiosk'))];
process.exit(Math.max(...codes));
