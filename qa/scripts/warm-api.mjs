// Dev stack only (docs/PROGRESS.md session 19): after an idle gap the dev API's Prisma pool holds connections the Docker port proxy
// in front of the dev MySQL has dropped; the next query on each fails ("Server has closed the connection") or stalls an interactive
// transaction past 5 s. Two rounds of parallel DB-backed requests hit and replace them before a test run. Never fails the run.
const api = process.argv[2] ?? process.env.API_URL;
const round = () =>
  Promise.allSettled(Array.from({ length: 40 }, () => fetch(`${api}/api/items?limit=1`, { signal: AbortSignal.timeout(15000) }).then((r) => r.status)));
// The sync may have just restarted the dev API (ts-node-dev): wait up to 120 s for it to answer first.
for (let t = Date.now(); Date.now() - t < 120_000; ) {
  const ok = await fetch(`${api}/api/health`, { signal: AbortSignal.timeout(5000) }).then((r) => r.ok, () => false);
  if (ok) break;
  await new Promise((r) => setTimeout(r, 2000));
}
const out = [];
for (let i = 0; i < 2; i++) {
  const r = await round();
  out.push(r.filter((x) => x.status === 'fulfilled' && x.value === 200).length);
}
console.log(`warm-api: ${out.join(' then ')} of 40 answered 200`);
