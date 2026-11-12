const { PrismaClient } = require('../server/node_modules/@prisma/client');
const p = new PrismaClient();
(async () => {
  const t = [];
  for (let i = 0; i < 10; i++) { const s = Date.now(); await p.$queryRaw`SELECT 1`; t.push(Date.now() - s); }
  const s2 = Date.now();
  await p.$transaction(async (tx) => { await tx.user.count(); await tx.item.count(); await tx.lockerSlot.findMany(); });
  console.log('select1 ms', t.join(','), 'tx ms', Date.now() - s2);
  const st = await p.$queryRawUnsafe("SHOW GLOBAL STATUS WHERE Variable_name IN ('Threads_connected','Threads_running','Uptime','Innodb_row_lock_waits','Innodb_row_lock_time_max')");
  console.log(JSON.stringify(st, (k, v) => typeof v === 'bigint' ? Number(v) : v));
  const pl = await p.$queryRawUnsafe('SHOW FULL PROCESSLIST');
  console.log('processlist', pl.length, JSON.stringify(pl.filter((r) => r.Command !== 'Sleep').map((r) => [r.Command, r.Time, r.State, String(r.Info || '').slice(0, 80)]), (k, v) => typeof v === 'bigint' ? Number(v) : v));
  await p.$disconnect();
})();
