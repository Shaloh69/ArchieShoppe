import cron from 'node-cron';
import { prisma } from '../config/db';
import { createAuditLog } from '../utils/audit';
import { broadcastToAdmins } from '../ws/broadcaster';
import { expireOverdue, releaseStrandedSlots } from '../services/subscriptionService';
import { expireRecordings } from '../services/openingService';

/**
 * Every hour: find items whose locker subscription has expired and the item
 * hasn't sold (status still DRAFT or ACTIVE).  Mark them REMOVED and free the slot.
 * The seller already paid upfront — no refund is issued for the rental fee.
 */
export function startSubscriptionExpiryCron(): void {
  cron.schedule('0 * * * *', async () => {
    // Phase 5E E2: locker subscriptions past their end (docs/decisions/locker-subscriptions.md); the item sweep below stays for
    // any listing without a subscription.
    try {
      const { subscriptionIds } = await expireOverdue();
      if (subscriptionIds.length) console.log(`[cron] Expired ${subscriptionIds.length} locker subscription(s)`);
      const { releasedItemIds } = await releaseStrandedSlots();
      if (releasedItemIds.length) console.log(`[cron] Released ${releasedItemIds.length} stranded locker(s)`);
    } catch (err) {
      console.error('[cron] subscription expiry error:', err);
    }
    // Phase 5E E4.3: locker recordings older than the retention (30 days) are deleted.
    try {
      const { openingIds } = await expireRecordings();
      if (openingIds.length) console.log(`[cron] Deleted ${openingIds.length} old locker recording(s)`);
    } catch (err) {
      console.error('[cron] recording retention error:', err);
    }
    try {
      const expired = await prisma.item.findMany({
        where: {
          subscriptionEndsAt: { lt: new Date() },
          status: { in: ['DRAFT', 'ACTIVE'] },
        },
        select: { id: true, slotId: true, sellerId: true, title: true },
      });

      if (expired.length === 0) return;

      for (const item of expired) {
        await prisma.item.update({
          where: { id: item.id },
          data: { status: 'REMOVED', slotId: null },
        });

        if (item.slotId) {
          await prisma.lockerSlot.update({
            where: { slotId: item.slotId },
            data: { status: 'EMPTY' },
          });
        }

        await createAuditLog('ORDER', 'SYSTEM', item.id, 'SUBSCRIPTION_EXPIRED', {
          slotId: item.slotId,
          title: item.title,
        });

        broadcastToAdmins({
          type: 'ITEM_UPDATE',
          itemId: item.id,
          status: 'REMOVED',
          reason: 'SUBSCRIPTION_EXPIRED',
        });
      }

      console.log(`[cron] Expired ${expired.length} locker subscription(s)`);
    } catch (err) {
      console.error('[cron] subscriptionExpiry error:', err);
    }
  });

  console.log('[cron] Subscription expiry cron started (every hour)');
}
