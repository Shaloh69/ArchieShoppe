import cron from 'node-cron';
import { releaseExpiredHolds, sendPickupReminders } from '../services/orderService';
import { expireUnreturnedRefunds } from '../services/refundService';

export function startHoldReleaseCron(): void {
  // Run every 5 minutes
  cron.schedule('*/5 * * * *', async () => {
    try {
      const released = await releaseExpiredHolds();
      if (released > 0) {
        console.log(`[cron] Auto-released ${released} expired hold(s)`);
      }
    } catch (err) {
      console.error('[cron] holdRelease error:', err);
    }
    // Phase 5E E1.1: refunds whose item was not returned within the window (docs/decisions/return-deadline.md).
    // Phase 5E E11.15: reminders 24 h and 2 h before a pickup deadline, once each.
    try {
      const reminded = await sendPickupReminders();
      if (reminded > 0) console.log(`[cron] Sent ${reminded} pickup reminder(s)`);
    } catch (err) {
      console.error('[cron] pickup reminder error:', err);
    }
    try {
      const { refundIds } = await expireUnreturnedRefunds();
      if (refundIds.length > 0) console.log(`[cron] Expired ${refundIds.length} unreturned refund(s)`);
    } catch (err) {
      console.error('[cron] returnDeadline error:', err);
    }
  });
  console.log('[cron] Hold-release cron started (every 5 minutes)');
}
