const { PrismaClient } = require('../server/node_modules/@prisma/client');
const p = new PrismaClient();
const fix = (x) => JSON.stringify(x, (k, v) => (typeof v === 'bigint' ? Number(v) : v));
(async () => {
  console.log(fix(await p.$queryRawUnsafe("SHOW GLOBAL STATUS WHERE Variable_name IN ('Aborted_clients','Aborted_connects','Connection_errors_internal','Connection_errors_max_connections','Max_used_connections','Threads_connected','Innodb_row_lock_waits','Innodb_row_lock_time_max','Innodb_deadlocks')")));
  console.log(fix(await p.$queryRawUnsafe("SHOW GLOBAL VARIABLES WHERE Variable_name IN ('wait_timeout','interactive_timeout','max_connections','innodb_lock_wait_timeout','net_read_timeout','net_write_timeout','transaction_isolation')")));
  console.log(fix(await p.$queryRawUnsafe('SELECT trx_id, trx_state, trx_started, trx_mysql_thread_id, trx_rows_locked, trx_query FROM information_schema.innodb_trx')));
  await p.$disconnect();
})();
