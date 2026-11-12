const { PrismaClient } = require('../server/node_modules/@prisma/client');
const p = new PrismaClient();
(async () => {
  const host = new URL(process.env.DATABASE_URL).hostname;
  if (!['127.0.0.1', 'localhost'].includes(host)) throw new Error('dev DB only');
  const it = await p.item.findUnique({ where: { id: 'cmwbnfkzg03nr6ti1mx8ovzj2' } });
  if (!it) return console.log('already gone');
  await p.item.update({ where: { id: it.id }, data: { slotId: null, status: 'REMOVED' } });
  await p.lockerSubscription.updateMany({ where: { id: it.lockerSubscriptionId, status: 'ACTIVE' }, data: { status: 'ENDED', endedAt: new Date(), activeSlotId: null } });
  console.log('freed S-01');
  await p.$disconnect();
})();
