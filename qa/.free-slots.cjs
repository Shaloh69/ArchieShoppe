// Dev DB only: free lockers held by throwaway test listings (works-*/audit accounts on @demo.uclm.edu.ph created by specs).
const { PrismaClient } = require('../server/node_modules/@prisma/client');
const p = new PrismaClient();
(async () => {
  const host = new URL(process.env.DATABASE_URL).hostname;
  if (!['127.0.0.1', 'localhost'].includes(host)) throw new Error('dev DB only');
  const items = await p.item.findMany({
    where: { slotId: { not: null }, seller: { email: { contains: '-' , endsWith: '@demo.uclm.edu.ph' } }, OR: [{ awaitingCollectionSince: { not: null } }, { seller: { email: { startsWith: 'works-' } } }] },
    select: { id: true, slotId: true, title: true, status: true, lockerSubscriptionId: true, seller: { select: { email: true } } },
  });
  for (const i of items) {
    if (i.seller.email.startsWith('student')) continue;
    console.log('free', i.slotId, i.title, i.status, i.seller.email);
    await p.item.update({ where: { id: i.id }, data: { slotId: null, awaitingCollectionSince: null } });
    if (i.lockerSubscriptionId) await p.lockerSubscription.updateMany({ where: { id: i.lockerSubscriptionId, status: 'ACTIVE' }, data: { status: 'ENDED', endedAt: new Date(), activeSlotId: null } });
    await p.lockerSlot.update({ where: { slotId: i.slotId }, data: { status: 'EMPTY' } });
  }
  await p.$disconnect();
})().catch((e) => { console.error(e); process.exit(1); });
