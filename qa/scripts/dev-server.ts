/**
 * `npm run dev:server -- <start|stop|restart|status> [db] [api] [shop] [admin] [kiosk]`
 *
 * Starts and stops the dev stack on the server PC (owner 2026-11-09,
 * docs/decisions/dev-servers-on-server.md). Only the app in use should run:
 *   npm run dev:server -- start db api shop      a shop session
 *   npm run dev:server -- stop shop               done with it
 *   npm run dev:server -- status                  ports, memory, free RAM, watchdog log
 * With no target, start/stop/restart mean the three apps (never the database or the API).
 *
 * Process safety on the shared server (docs/decisions/shared-server-process-safety.md): apps and the
 * API are started/stopped ONLY by their exact scheduled-task names; the database ONLY by its exact
 * container name. Status reads the PID listening on each owned port (31010-31014). Nothing here
 * ever searches processes by name or command line.
 */

import { execFileSync } from 'node:child_process';

const HOST = process.env.DEV_SERVER_SSH ?? 'transfer@desktop-gklhcri';
// A dead link (the Tailscale relay changes path) must error out, not hang a queue forever (2026-11-09: one did, 35 min).
const SSH_OPTS = ['-o', 'ServerAliveInterval=30', '-o', 'ServerAliveCountMax=4', '-o', 'ConnectTimeout=30'];
process.env.GIT_SSH_COMMAND ??= `ssh ${SSH_OPTS.join(' ')}`;


const TARGETS = {
  db: { task: 'UniThriftDevMysql', port: 31014, container: 'unithrift-mysql-dev' },
  api: { task: 'UniThriftDevApi', port: 31010 },
  shop: { task: 'UniThriftDevShop', port: 31011 },
  admin: { task: 'UniThriftDevAdmin', port: 31012 },
  kiosk: { task: 'UniThriftDevKiosk', port: 31013 },
} as const;
type Target = keyof typeof TARGETS;

function ssh(script: string): string {
  return execFileSync('ssh', [...SSH_OPTS, HOST, script], { encoding: 'utf8' });
}

const [cmd, ...rest] = process.argv.slice(2);
const named = rest.filter((r): r is Target => r in TARGETS);
const unknown = rest.filter((r) => !(r in TARGETS));
if (unknown.length || !['start', 'stop', 'restart', 'status'].includes(cmd ?? '')) {
  console.error(`usage: npm run dev:server -- <start|stop|restart|status> [${Object.keys(TARGETS).join('|')} ...]`);
  process.exit(2);
}
const targets: Target[] = named.length ? named : cmd === 'status' ? (Object.keys(TARGETS) as Target[]) : ['shop', 'admin', 'kiosk'];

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

const statusScript = `
$free = [math]::Round((Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory / 1024)
$list = @()
${targets.map((t) => `$list += ,@('${t}','${TARGETS[t].task}',${TARGETS[t].port})`).join('\n')}
foreach ($x in $list) {
  $task = (Get-ScheduledTask -TaskName $x[1] -ErrorAction SilentlyContinue).State
  $c = Get-NetTCPConnection -LocalPort $x[2] -ErrorAction SilentlyContinue | Where-Object { $_.RemotePort -eq 0 } | Select-Object -First 1
  $mem = ''
  if ($c) { $p = Get-Process -Id $c.OwningProcess -ErrorAction SilentlyContinue; if ($p) { $mem = '{0:N0} MB' -f ($p.WorkingSet64 / 1MB) } }
  '{0,-6} {1,-18} task={2,-8} port {3} {4,-10} {5}' -f $x[0], $x[1], $task, $x[2], $(if ($c) { 'LISTENING' } else { '-' }), $mem
}
'free RAM: ' + $free + ' MB'
if (Test-Path E:\\UniThrift\\logs\\dev-watchdog.log) { 'watchdog (last 3):'; Get-Content E:\\UniThrift\\logs\\dev-watchdog.log -Tail 3 }
`;

if (cmd === 'status') {
  process.stdout.write(ssh(statusScript));
} else {
  const parts: string[] = [];
  if (cmd === 'stop' || cmd === 'restart') parts.push(...targets.map(stopScript));
  if (cmd === 'restart') parts.push('Start-Sleep -Seconds 3');
  if (cmd === 'start' || cmd === 'restart') parts.push(...targets.map(startScript));
  process.stdout.write(ssh(parts.join('; ')));
  console.log(`${cmd}: ${targets.join(', ')} (task names on ${HOST}). Next dev cold-starts take 30-90 s; check with: npm run dev:server -- status`);
}
