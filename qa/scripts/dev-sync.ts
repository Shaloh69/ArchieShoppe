/**
 * `npm run dev:sync [-- server|kiosk|all]`: copy this machine's working tree to the dev checkout(s). Default: server.
 *
 * Owner 2026-11-09/11-10: the dev servers run on the server PC (E:\UniThrift\dev: MySQL, API, shop, admin) and the kiosk PC
 * (C:\UniThrift\dev: the kiosk app), never on this machine. Editing stays here; this ships the edits there so `next dev` /
 * ts-node-dev hot-reload them. `npm run on-server` / `npm run on-kiosk` call it before every run.
 * docs/decisions/dev-servers-on-server.md.
 *
 * How: the whole working tree (uncommitted and untracked files included, .gitignore respected) is written as a throwaway
 * commit through a TEMPORARY index, so this machine's real index, branch and stash are never touched. It reaches the host as
 * refs/sync/wip in the dev checkout, which then checks it out detached. Only changed files are rewritten there, so only they
 * trigger a reload; node_modules, .env files and .next stay put. Never a live checkout.
 *   server: `git push` over ssh (its login shell is PowerShell).
 *   kiosk:  a git bundle over scp (its login shell is cmd.exe, which keeps the single quotes git puts around the remote path,
 *           so git's own ssh transport cannot reach it). The bundle holds only what the kiosk's refs/sync/wip lacks.
 */

import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { HOSTS, SSH_OPTS, pushFile, type HostName } from './_hosts';

process.env.GIT_SSH_COMMAND ??= `ssh ${SSH_OPTS.join(' ')}`;

const repoRoot = execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim();
const gitDir = execFileSync('git', ['rev-parse', '--absolute-git-dir'], { encoding: 'utf8' }).trim();

function git(args: string[], env: NodeJS.ProcessEnv = process.env): string {
  return execFileSync('git', args, { cwd: repoRoot, encoding: 'utf8', env, maxBuffer: 64 * 1024 * 1024 }).trim();
}

/** The working tree as a throwaway commit (parent HEAD). */
export function snapshot(): string {
  const tmpIndex = path.join(tmpdir(), `unithrift-dev-sync-${process.pid}-${Date.now()}.index`);
  // Start from the real index so `add -A` reuses its stat cache (fast), then diverge from it freely.
  if (existsSync(path.join(gitDir, 'index'))) copyFileSync(path.join(gitDir, 'index'), tmpIndex);
  const env = { ...process.env, GIT_INDEX_FILE: tmpIndex };
  try {
    git(['-c', 'core.safecrlf=false', 'add', '-A'], env);
    const tree = git(['write-tree'], env);
    return git(['commit-tree', tree, '-p', 'HEAD', '-m', `dev-sync ${new Date().toISOString()}`], env);
  } finally {
    rmSync(tmpIndex, { force: true });
  }
}

function syncServer(commit: string): void {
  const host = HOSTS.server;
  // git-receive-pack is on the server's PATH (Git for Windows cmd/); the remote shell is PowerShell.
  execFileSync('git', ['push', '--force', '--quiet', `${host.ssh}:${host.devDir}`, `${commit}:refs/sync/wip`], { cwd: repoRoot, stdio: 'inherit' });
  const out = execFileSync('ssh', [...SSH_OPTS, host.ssh, `git -C ${host.devDir} checkout --quiet --force --detach ${commit}; git -C ${host.devDir} rev-parse HEAD`], { encoding: 'utf8' }).trim();
  if (!out.endsWith(commit)) throw new Error(`dev-sync: the server's dev checkout is at ${out}, expected ${commit}`);
}

/** Returns how it went and the commit the kiosk now has checked out (an unchanged tree keeps its earlier commit). */
function syncKiosk(commit: string): { how: string; at: string } {
  const host = HOSTS.kiosk;
  const sh = (cmd: string) => execFileSync('ssh', [...SSH_OPTS, host.ssh, cmd], { encoding: 'utf8' }).trim();
  // What the kiosk already has: its last synced commit, if this machine still knows it (then the bundle carries only the delta).
  let base = '';
  try {
    base = sh(`git -C ${host.devDir} rev-parse --verify --quiet refs/sync/wip`);
  } catch {
    base = ''; // first sync: no ref yet
  }
  const haveBase = !!base && (() => { try { git(['cat-file', '-e', `${base}^{commit}`]); return true; } catch { return false; } })();
  if (haveBase && git(['log', '-1', '--format=%T', base]) === git(['log', '-1', '--format=%T', commit])) {
    // Same tree as last time: no bundle needed (an empty one is refused), just make sure it is what is checked out.
    sh(`git -C ${host.devDir} checkout --quiet --force --detach ${base}`);
    return { how: 'unchanged', at: base };
  }
  git(['update-ref', 'refs/sync/kiosk-wip', commit]);
  const bundle = path.join(tmpdir(), `unithrift-kiosk-sync-${process.pid}.bundle`);
  try {
    git(['bundle', 'create', '--quiet', bundle, 'refs/sync/kiosk-wip', ...(haveBase ? [`^${base}`] : [])]);
    const mb = (statSync(bundle).size / 1024 / 1024).toFixed(1);
    pushFile(host, bundle, `${host.tmp}/kiosk-sync.bundle`);
    const tmpWin = host.tmp.replace(/\//g, '\\');
    const out = sh(
      `git -C ${host.devDir} fetch --quiet ${tmpWin}\\kiosk-sync.bundle +refs/sync/kiosk-wip:refs/sync/wip && ` +
        `git -C ${host.devDir} checkout --quiet --force --detach ${commit} && git -C ${host.devDir} rev-parse HEAD`,
    );
    if (!out.endsWith(commit)) throw new Error(`dev-sync: the kiosk's dev checkout is at ${out}, expected ${commit}`);
    return { how: `${haveBase ? 'delta' : 'full'} bundle ${mb} MB`, at: commit };
  } finally {
    rmSync(bundle, { force: true });
  }
}

/**
 * Sync the working tree to the given hosts; returns, per host, the commit it now has checked out. Same tree everywhere, but the
 * kiosk keeps its earlier commit when nothing changed (2026-11-10: on-kiosk used the new hash, which the kiosk never received, and
 * its result commit could not be made).
 */
export function devSync(hosts: HostName[]): Partial<Record<HostName, string>> {
  const commit = snapshot();
  const at: Partial<Record<HostName, string>> = {};
  for (const h of hosts) {
    const t0 = Date.now();
    const r = h === 'server' ? (syncServer(commit), { how: 'push', at: commit }) : syncKiosk(commit);
    at[h] = r.at;
    const how = r.how;
    console.log(`dev-sync: ${HOSTS[h].devDir} on ${HOSTS[h].ssh} now at ${r.at.slice(0, 10)} (HEAD ${git(['rev-parse', '--short', 'HEAD'])} + working tree, ${how}), ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  }
  return at;
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename)) {
  const arg = process.argv[2] ?? 'server';
  const hosts: HostName[] = arg === 'all' ? ['server', 'kiosk'] : arg === 'server' || arg === 'kiosk' ? [arg] : [];
  if (!hosts.length) {
    console.error('usage: npm run dev:sync [-- server|kiosk|all]');
    process.exit(2);
  }
  devSync(hosts);
}
