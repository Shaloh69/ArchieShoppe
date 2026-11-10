/**
 * One pass of the hold-release cron against the LOCAL database, for the API audit
 * (qa/tests/api-audit/sale-payout.spec.ts). The cron runs every 5 minutes; a test cannot wait
 * for it, so it backdates a hold and runs the real service function once through this.
 * Prints `released=<n>`.
 *
 *   npx ts-node tests/releaseHolds.once.ts
 */

import path from 'path';
import dotenv from 'dotenv';

dotenv.config({ path: path.resolve(__dirname, '../.env') });

import { prisma } from '../src/config/db';
import { releaseExpiredHolds, sendPickupReminders } from '../src/services/orderService';

const LOCAL_DB_HOSTS = ['localhost', '127.0.0.1', 'host.docker.internal', 'mysql'];

(async () => {
  const host = new URL(process.env.DATABASE_URL ?? 'mysql://none').hostname;
  if (!LOCAL_DB_HOSTS.includes(host)) throw new Error(`refusing a non-local database (${host}): CLAUDE.md §2`);
  const reminded = await sendPickupReminders();
  const released = await releaseExpiredHolds();
  console.log(`reminded=${reminded}`);
  console.log(`released=${released}`);
  await prisma.$disconnect();
})().catch(async (err) => {
  console.error(err);
  await prisma.$disconnect();
  process.exit(1);
});
