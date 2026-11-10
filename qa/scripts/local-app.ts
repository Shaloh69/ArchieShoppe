/**
 * RETIRED 2026-11-10 with LOCAL_APPS (`npm run tunneled`): it ran dev apps on this dev PC. Owner 2026-11-10: no dev servers on
 * this PC. The gate's between-step hooks are now the dev PCs' own scripts (infra/server/dev-app-*.ps1 on the server PC,
 * infra/kiosk/dev/dev-app.ps1 on the kiosk PC), set by `npm run on-server` / `npm run on-kiosk`.
 * docs/decisions/dev-servers-on-server.md. The old script is in git history (before this commit).
 */
console.error('local-app is retired (owner 2026-11-10: no dev servers on this PC). Use npm run dev:server -- start <app>.');
process.exit(2);
