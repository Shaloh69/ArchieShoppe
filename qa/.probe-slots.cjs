const { PrismaClient } = require('../server/node_modules/@prisma/client');
const p = new PrismaClient();
(async () => {
  const slots = await p.lockerSlot.findMany({ orderBy: { slotId: 'asc' }, include: { currentItem: { select: { id: true, title: true, status: true, awaitingCollectionSince: true, sellerId: true, lockerSubscriptionId: true } } } });
  for (const s of slots) console.log(s.slotId, s.status, JSON.stringify(s.currentItem));
  const subs = await p.lockerSubscription.findMany({ where: { status: 'ACTIVE' }, select: { slotId: true, userId: true, endsAt: true, user: { select: { email: true } } } });
  console.log('ACTIVE subs', JSON.stringify(subs));
  await p.$disconnect();
})();
