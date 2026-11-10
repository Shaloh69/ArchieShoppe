/**
 * Where the dev stack runs (owner 2026-11-10: "I dont want the dev servers to be here on this pc Spread them to the kiosk pc
 * and server pc"). This dev PC keeps editing, git and ssh only. docs/decisions/dev-servers-on-server.md.
 *
 *   server  desktop-gklhcri  E:/UniThrift/dev   dev MySQL 31014, API 31010, shop 31011, admin 31012 (24 GB, Ryzen 5)
 *   kiosk   desktop-plnv8vd  C:/UniThrift/dev   kiosk 31013 on 127.0.0.1 (12 GB, i3-4150; also runs the LIVE kiosk)
 *
 * DEV_KIOSK_ON=server puts the kiosk app back on the server (its UniThriftDevKiosk task is still registered there) for when
 * the kiosk PC is away or busy.
 */

import { spawnSync, type SpawnSyncReturns } from 'node:child_process';
import { createHash } from 'node:crypto';
import { closeSync, openSync, readFileSync, readSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

export type HostName = 'server' | 'kiosk';
export type WebApp = 'shop' | 'admin' | 'kiosk';

// A dead link must error out, not hang a queue forever (2026-11-09: one did, 35 min).
export const SSH_OPTS = ['-o', 'ServerAliveInterval=30', '-o', 'ServerAliveCountMax=4', '-o', 'ConnectTimeout=30'];

export interface Host {
  name: HostName;
  ssh: string;
  /** The dev checkout, never a live one. */
  devDir: string;
  /** The remote login shell: the server's OpenSSH runs PowerShell, the kiosk PC's runs cmd.exe (which keeps single quotes). */
  shell: 'powershell' | 'cmd';
  /** Scripts the gates call between steps there (DEV_APP_CTL takes `start|stop <app>`, DEV_APP_RESET takes `<app>`). */
  appCtl: string;
  appReset: string;
  browsers: string;
  npmCache: string;
  /** Workers for the suite and the stable runs there. */
  workers: string;
  tmp: string;
}

export const HOSTS: Record<HostName, Host> = {
  server: {
    name: 'server',
    ssh: process.env.DEV_SERVER_SSH ?? 'transfer@desktop-gklhcri',
    devDir: 'E:/UniThrift/dev',
    shell: 'powershell',
    appCtl: 'powershell -NoProfile -ExecutionPolicy Bypass -File E:/UniThrift/dev/infra/server/dev-app-ctl.ps1',
    appReset: 'powershell -NoProfile -ExecutionPolicy Bypass -File E:/UniThrift/dev/infra/server/dev-app-reset.ps1',
    browsers: 'E:\\UniThrift\\pw-browsers',
    npmCache: 'E:\\UniThrift\\npm-cache',
    // The server PC is also someone's desktop (Office, Edge, Discord): 3, not the 6 Playwright would take.
    workers: '3',
    tmp: 'E:/UniThrift/tmp',
  },
  kiosk: {
    name: 'kiosk',
    ssh: process.env.DEV_KIOSK_SSH ?? 'unithrift-kiosk',
    devDir: 'C:/UniThrift/dev',
    shell: 'cmd',
    appCtl: 'powershell -NoProfile -ExecutionPolicy Bypass -File C:/UniThrift/dev/infra/kiosk/dev/dev-app.ps1',
    appReset: 'powershell -NoProfile -ExecutionPolicy Bypass -File C:/UniThrift/dev/infra/kiosk/dev/dev-app.ps1 reset',
    browsers: 'C:\\UniThrift\\pw-browsers',
    npmCache: 'C:\\UniThrift\\npm-cache',
    // Two cores, four threads, and the live kiosk screen on the same CPU.
    workers: '2',
    tmp: 'C:/UniThrift/tmp',
  },
};

/** The server's tailnet address: the kiosk PC reaches the dev API and MySQL there (direct LAN path, ~4 ms, 2026-11-10). */
export const SERVER_TAILNET = '100.122.239.125';

/** DEV_ADMIN_ON=kiosk moves the dev admin to the kiosk PC (2026-11-10: the server PC's free RAM kept falling under its floor). */
export const APP_HOST: Record<WebApp, HostName> = {
  shop: 'server',
  admin: process.env.DEV_ADMIN_ON === 'kiosk' ? 'kiosk' : 'server',
  kiosk: process.env.DEV_KIOSK_ON === 'server' ? 'server' : 'kiosk',
};

/**
 * Run a PowerShell script on a host. The server's login shell is PowerShell, so the script goes as the ssh command. The kiosk
 * PC's is cmd.exe, which mangles quotes and `$`, so the script is copied there as a file and run with -File.
 */
export function runPs(host: Host, script: string, opts: { inherit?: boolean } = {}): SpawnSyncReturns<string> {
  if (host.shell === 'powershell') {
    return spawnSync('ssh', [...SSH_OPTS, host.ssh, script], { encoding: 'utf8', stdio: opts.inherit ? 'inherit' : 'pipe', maxBuffer: 64 * 1024 * 1024 });
  }
  const name = `run-${process.pid}-${Date.now()}.ps1`;
  const local = path.join(tmpdir(), name);
  // UTF-8 with BOM: Windows PowerShell 5.1 reads a BOM-less file in the ANSI code page. Earlier run files (over an hour old)
  // are cleared first; this one cannot delete itself without losing its exit code.
  const tmpWin = host.tmp.replace(/\//g, '\\');
  const prelude = `Get-ChildItem '${tmpWin}\\run-*.ps1' -ErrorAction SilentlyContinue | Where-Object { $_.LastWriteTime -lt (Get-Date).AddHours(-1) } | Remove-Item -ErrorAction SilentlyContinue\n`;
  writeFileSync(local, '\uFEFF' + prelude + script, 'utf8');
  try {
    scpRetry(local, `${host.ssh}:${host.tmp}/${name}`);
  } finally {
    rmSync(local, { force: true });
  }
  return spawnSync(
    'ssh',
    [...SSH_OPTS, host.ssh, `powershell -NoProfile -ExecutionPolicy Bypass -File ${tmpWin}\\${name}`],
    { encoding: 'utf8', stdio: opts.inherit ? 'inherit' : 'pipe', maxBuffer: 64 * 1024 * 1024 },
  );
}

function scpRetry(from: string, to: string, tries = 5): void {
  for (let i = 1; ; i++) {
    const r = spawnSync('scp', [...SSH_OPTS, '-q', from, to], { encoding: 'utf8' });
    if (r.status === 0) return;
    if (i >= tries) throw new Error(`scp ${from} -> ${to} failed ${tries} times: ${(r.stderr ?? '').trim()}`);
    console.log(`  scp retry ${i}/${tries - 1}: ${(r.stderr ?? '').trim().split('\n').pop()}`);
  }
}

/**
 * Copy a local file to a host, in 24 MB chunks each retried, then joined and checked by SHA-256 there. Measured 2026-11-10:
 * the kiosk PC's only link is a USB Wi-Fi adapter, and one long scp was reset at 174 MB of 356 MB ("Connection reset by
 * peer"); a reset now costs one chunk, not the transfer.
 */
export function pushFile(host: Host, local: string, remote: string): void {
  const size = statSync(local).size;
  const CHUNK = 24 * 1024 * 1024;
  if (size <= CHUNK) return scpRetry(local, `${host.ssh}:${remote}`);
  const sha = createHash('sha256').update(readFileSync(local)).digest('hex');
  const parts: string[] = [];
  const fd = openSync(local, 'r');
  try {
    for (let off = 0, n = 0; off < size; off += CHUNK, n++) {
      const len = Math.min(CHUNK, size - off);
      const buf = Buffer.alloc(len);
      readSync(fd, buf, 0, len, off);
      const part = `${local}.part${n}`;
      writeFileSync(part, buf);
      try {
        scpRetry(part, `${host.ssh}:${remote}.part${n}`);
      } finally {
        rmSync(part, { force: true });
      }
      parts.push(`${remote}.part${n}`);
      console.log(`  sent ${Math.min(off + len, size) >> 20} of ${size >> 20} MB`);
    }
  } finally {
    closeSync(fd);
  }
  const win = (p: string) => p.replace(/\//g, '\\');
  const out = runPsOut(
    host,
    [
      `$out = [IO.File]::Create('${win(remote)}')`,
      `foreach ($p in @(${parts.map((p) => `'${win(p)}'`).join(',')})) { $b = [IO.File]::ReadAllBytes($p); $out.Write($b, 0, $b.Length); Remove-Item $p }`,
      '$out.Close()',
      `(Get-FileHash '${win(remote)}' -Algorithm SHA256).Hash.ToLower()`,
    ].join('\n'),
  ).trim();
  if (!out.endsWith(sha)) throw new Error(`pushFile: ${remote} on ${host.name} has sha256 ${out.split(/\s+/).pop()}, expected ${sha}`);
}

/** Copy a file from a host to a local path, retried. */
export function pullFile(host: Host, remote: string, local: string): void {
  scpRetry(`${host.ssh}:${remote}`, local);
}

/** runPs that throws on a non-zero exit and returns stdout. */
export function runPsOut(host: Host, script: string): string {
  const r = runPs(host, script);
  if (r.status !== 0) throw new Error(`${host.name}: exit ${r.status}\n${r.stdout ?? ''}${r.stderr ?? ''}`);
  return r.stdout ?? '';
}
