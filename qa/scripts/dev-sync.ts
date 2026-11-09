/**
 * `npm run dev:sync`: copy this machine's working tree to the dev checkout on the server PC.
 *
 * Owner 2026-11-09: the dev servers run on desktop-gklhcri (E:\UniThrift\dev, ports 31010-31014),
 * not on this machine. Editing stays here; this script ships the edits there so the server's
 * `next dev` / ts-node-dev hot-reload them. Run it after editing and before any test run.
 * Setup and rules: docs/decisions/dev-servers-on-server.md.
 *
 * How: the whole working tree (uncommitted and untracked files included, .gitignore respected)
 * is written as a throwaway commit through a TEMPORARY index, so this machine's real index,
 * branch and stash are never touched. That commit is force-pushed to refs/sync/wip in the dev
 * checkout, which then checks it out detached. Only changed files are rewritten there, so only
 * they trigger a reload. node_modules, .env files and .next stay put (ignored files are never
 * touched by a checkout). Never the live checkout E:\UniThrift\repo.
 */

import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const HOST = process.env.DEV_SERVER_SSH ?? 'transfer@desktop-gklhcri';
// A dead link (the Tailscale relay changes path) must error out, not hang a queue forever (2026-11-09: one did, 35 min).
const SSH_OPTS = ['-o', 'ServerAliveInterval=30', '-o', 'ServerAliveCountMax=4', '-o', 'ConnectTimeout=30'];
process.env.GIT_SSH_COMMAND ??= `ssh ${SSH_OPTS.join(' ')}`;

const DEV_DIR = 'E:/UniThrift/dev';
const REMOTE = `${HOST}:${DEV_DIR}`;

const repoRoot = execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim();
const gitDir = execFileSync('git', ['rev-parse', '--absolute-git-dir'], { encoding: 'utf8' }).trim();

function git(args: string[], env: NodeJS.ProcessEnv = process.env): string {
  return execFileSync('git', args, { cwd: repoRoot, encoding: 'utf8', env, maxBuffer: 64 * 1024 * 1024 }).trim();
}

const tmpIndex = path.join(tmpdir(), `unithrift-dev-sync-${process.pid}.index`);
// Start from the real index so `add -A` reuses its stat cache (fast), then diverge from it freely.
if (existsSync(path.join(gitDir, 'index'))) copyFileSync(path.join(gitDir, 'index'), tmpIndex);
const env = { ...process.env, GIT_INDEX_FILE: tmpIndex };

let commit: string;
try {
  git(['-c', 'core.safecrlf=false', 'add', '-A'], env);
  const tree = git(['write-tree'], env);
  commit = git(['commit-tree', tree, '-p', 'HEAD', '-m', `dev-sync ${new Date().toISOString()}`], env);
} finally {
  rmSync(tmpIndex, { force: true });
}

const t0 = Date.now();
// git-receive-pack is on the server's PATH (Git for Windows cmd/); the remote shell is PowerShell.
execFileSync('git', ['push', '--force', '--quiet', REMOTE, `${commit}:refs/sync/wip`], { cwd: repoRoot, stdio: 'inherit' });
const out = execFileSync(
  'ssh',
  [...SSH_OPTS, HOST, `git -C ${DEV_DIR} checkout --quiet --force --detach ${commit}; git -C ${DEV_DIR} rev-parse HEAD`],
  { encoding: 'utf8' },
).trim();
if (!out.endsWith(commit)) {
  console.error(`dev-sync: the dev checkout is at ${out}, expected ${commit}`);
  process.exit(1);
}
console.log(`dev-sync: ${DEV_DIR} on ${HOST} now at ${commit.slice(0, 10)} (HEAD ${git(['rev-parse', '--short', 'HEAD'])} + working tree), ${((Date.now() - t0) / 1000).toFixed(1)} s`);
