import { spawnSync } from 'node:child_process';

/**
 * Restart the app's dev server at a safe point, between gate steps (docs/decisions/dev-servers-on-server.md).
 *
 * On the server dev stack each Next dev server is capped at 3 GB (owner 2026-11-09; dev-watchdog.ps1 restarts it above that).
 * A full gate grows the shop from ~0.4 GB past 3 GB, and the watchdog's restart then lands mid-run (2026-11-09: pages/shop-sell
 * lost its suite step to ERR_CONNECTION_REFUSED). So before each heavy step the gate calls this, and the server restarts the
 * app only if it is over 1.5 GB, between runs instead of inside one. DEV_APP_RESET is set only by `npm run on-server`;
 * unset (local runs) this does nothing.
 */
export function resetDevServer(app: string): void {
  const cmd = process.env.DEV_APP_RESET;
  if (!cmd) return;
  const res = spawnSync(`${cmd} ${app}`, { shell: true, encoding: 'utf8' });
  const out = `${res.stdout ?? ''}${res.stderr ?? ''}`.trim();
  if (out) console.log(`[dev-app-reset ${app}] ${out.split('\n').slice(-2).join(' | ')}`);
}

/** Start or stop a dev app on the server by its task name (DEV_APP_CTL, set by `npm run on-server`); a no-op locally. */
export function devAppCtl(action: 'start' | 'stop', app: string): void {
  const cmd = process.env.DEV_APP_CTL;
  if (!cmd) return;
  const res = spawnSync(`${cmd} ${action} ${app}`, { shell: true, encoding: 'utf8' });
  const out = `${res.stdout ?? ''}${res.stderr ?? ''}`.trim();
  if (out) console.log(`[dev-app-ctl] ${out.split('\n').slice(-1)[0]}`);
}
