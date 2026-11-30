import cron from 'node-cron';
import { expireLegacyListings, sendRentalReminders } from '../services/collectionService';
import { autoRenewDue, expireOverdue, lowBalanceNotices, releaseStrandedSlots } from '../services/subscriptionService';
import { liftExpiredBans } from '../services/accountStatusService';
import { expireRecordings } from '../services/openingService';
import { runSystemPenalties } from '../services/systemPenaltyService';

/**
 * Every hour: locker subscriptions past their end, stranded lockers, recordings past retention, legacy listings past their end,
 * and rental reminders. A listing whose rental ends with the item inside keeps its locker, awaiting collection (Phase 5E E11.22).
 * The seller already paid upfront: no refund is issued for the rental fee.
 */
export function startSubscriptionExpiryCron(): void {
  cron.schedule('0 * * * *', async () => {
    // Owner 2026-12-01: automatic renewals first (a renewed rental is no longer overdue), and a day ahead a "top up" notice to a
    // seller whose wallet is short of the next renewal.
    try {
      const told = await lowBalanceNotices();
      const { renewed, failed } = await autoRenewDue();
      if (renewed.length || failed.length || told) console.log(`[cron] Auto-renew: ${renewed.length} renewed, ${failed.length} could not, ${told} low-balance notice(s)`);
    } catch (err) {
      console.error('[cron] auto-renew error:', err);
    }
    // Phase 5E E2: locker subscriptions past their end (docs/decisions/locker-subscriptions.md); the item sweep below stays for
    // any listing without a subscription.
    try {
      const { subscriptionIds, awaitingItemIds } = await expireOverdue();
      if (subscriptionIds.length) console.log(`[cron] Expired ${subscriptionIds.length} locker subscription(s), ${awaitingItemIds.length} item(s) awaiting collection`);
      // The legacy sweep before the stranded release, so a pre-subscription listing with its item inside is kept (E11.22).
      const legacy = await expireLegacyListings();
      if (legacy.awaitingItemIds.length || legacy.removedItemIds.length) {
        console.log(`[cron] Legacy listings past their end: ${legacy.removedItemIds.length} removed, ${legacy.awaitingItemIds.length} awaiting collection`);
      }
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
    // Phase 5E E11.22: renters are reminded 3 days and 1 day before a rental ends.
    try {
      const reminded = await sendRentalReminders();
      if (reminded) console.log(`[cron] Sent ${reminded} rental reminder(s)`);
    } catch (err) {
      console.error('[cron] rental reminder error:', err);
    }
    // Phase 5E E11.21: the penalties the system issues by itself (not dropped off, uncollected items, repeat no-shows).
    try {
      const p = await runSystemPenalties();
      if (p.noDropOff.length || p.uncollected || p.repeatNoShow.length) {
        console.log(`[cron] System penalties: ${p.noDropOff.length} not dropped off, ${p.uncollected} uncollected-day fee(s), ${p.repeatNoShow.length} repeat no-show(s)`);
      }
    } catch (err) {
      console.error('[cron] system penalties error:', err);
    }
  });

  // Owner 2026-12-01: temporary deactivations end by themselves (also lifted at the user's next request or sign-in).
  cron.schedule('*/5 * * * *', async () => {
    try {
      const lifted = await liftExpiredBans();
      if (lifted.length) console.log(`[cron] Reactivated ${lifted.length} account(s) whose temporary deactivation ended`);
    } catch (err) {
      console.error('[cron] ban expiry error:', err);
    }
  });

  console.log('[cron] Subscription expiry cron started (every hour)');
}
