/**
 * RETIRED 2026-11-10. `npm run tunneled` ran the test browsers (and, with LOCAL_APPS, dev apps) on this dev PC against the
 * server through an SSH tunnel. Owner 2026-11-10: "I dont want the dev servers to be here on this pc Spread them to the kiosk
 * pc and server pc". Tests now run where the apps run:
 *
 *   npm run on-server -- <command>    shop and admin (server PC)
 *   npm run on-kiosk  -- <command>    kiosk (kiosk PC)
 *
 * docs/decisions/dev-servers-on-server.md. The old script is in git history (before this commit).
 */
console.error('tunneled is retired (owner 2026-11-10: no dev servers or test runs on this PC).\n' +
  '  shop / admin:  npm run on-server -- <command>\n' +
  '  kiosk:         npm run on-kiosk -- <command>\n' +
  'docs/decisions/dev-servers-on-server.md');
process.exit(2);
