/**
 * One pass of the hourly rental jobs against the LOCAL database, for the API audit (qa/tests/api-audit/collection.spec.ts):
 * reminders, subscription expiry, stranded lockers and the legacy sweep, as the cron runs them (cron/subscriptionExpiry.ts).
 * Prints `reminded=<n>`, `awaiting=<n>`.
 *
 *   npx ts-node --transpile-only tests/rentalExpiry.once.ts
 */

import path from 'path';
import dotenv from 'dotenv';

dotenv.config({ path: path.resolve(__dirname, '../.env') });

import { prisma } from '../src/config/db';
import { expireLegacyListings, sendRentalReminders } from '../src/services/collectionService';
import { expireOverdue, releaseStrandedSlots } from '../src/services/subscriptionService';

const LOCAL_DB_HOSTS = ['localhost', '127.0.0.1', 'host.docker.internal', 'mysql'];

(async () => {
  const host = new URL(process.env.DATABASE_URL ?? 'mysql://none').hostname;
  if (!LOCAL_DB_HOSTS.includes(host)) throw new Error(`refusing a non-local database (${host}): CLAUDE.md §2`);
  const reminded = await sendRentalReminders();
  const expired = await expireOverdue();
  const legacy = await expireLegacyListings();
  await releaseStrandedSlots();
  console.log(`reminded=${reminded}`);
  console.log(`awaiting=${expired.awaitingItemIds.length + legacy.awaitingItemIds.length}`);
  await prisma.$disconnect();
})().catch(async (err) => {
  console.error(err);
  await prisma.$disconnect();
  process.exit(1);
});
