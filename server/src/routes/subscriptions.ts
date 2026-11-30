import { Router, Response } from 'express';
import { authenticate, AuthRequest } from '../middleware/auth';
import { adminOnly } from '../middleware/adminOnly';
import * as subs from '../services/subscriptionService';
import * as collection from '../services/collectionService';
import { runSystemPenalties } from '../services/systemPenaltyService';

/**
 * /api/subscriptions (Phase 5E E2, additive; docs/decisions/locker-subscriptions.md): the lockers a user rents, independent of
 * any one listing. Admin routes first so /admin/... is never read as an :id.
 */
const router = Router();

router.get('/admin/all', authenticate, adminOnly, async (req: AuthRequest, res: Response) => {
  res.json(
    await subs.adminList({
      userId: (req.query.userId as string) || undefined,
      slotId: (req.query.slotId as string) || undefined,
      status: (req.query.status as string) || undefined,
      page: Number(req.query.page) || undefined,
      limit: Number(req.query.limit) || undefined,
    }),
  );
});

router.post('/admin/expire-overdue', authenticate, adminOnly, async (_req: AuthRequest, res: Response) => {
  // releasedItemIds (additive, E9 follow-up): listings that left a locker nothing entitled them to any more.
  // awaitingItemIds (additive, E11.22): listings whose rental ended with the item inside, now awaiting collection; legacy (additive,
  // E11.22): the hourly cron's sweep of listings without a subscription, run here too so the endpoint does what the cron does.
  const expired = await subs.expireOverdue();
  const legacy = await collection.expireLegacyListings();
  const { releasedItemIds } = await subs.releaseStrandedSlots();
  // penalties (additive, E11.21): the system penalties the hourly cron issues, run here too.
  const penalties = await runSystemPenalties();
  res.json({ ...expired, awaitingItemIds: [...expired.awaitingItemIds, ...legacy.awaitingItemIds], releasedItemIds, legacy, penalties });
});

// Owner 2026-12-01 (additive): run the automatic renewals and the low-balance notices now, as the hourly cron does before expiry.
// Separate from expire-overdue on purpose: that endpoint's callers expect an overdue rental to expire, and a rental renewed
// here is no longer overdue.
router.post('/admin/run-renewals', authenticate, adminOnly, async (_req: AuthRequest, res: Response) => {
  const lowBalance = await subs.lowBalanceNotices();
  const { renewed, failed } = await subs.autoRenewDue();
  res.json({ renewed, failed, lowBalance });
});

// Phase 5E E11.22 (docs/decisions/pickup-clock-and-collection.md): listings waiting to be collected after their rental ended, and
// the admin's "clear to the counter" once the seller's COLLECT_DAYS are up (an opening with a reason).
router.get('/admin/awaiting-collection', authenticate, adminOnly, async (_req: AuthRequest, res: Response) => {
  res.json({ items: await collection.awaitingCollection(), collectDays: collection.COLLECT_DAYS });
});

router.post('/admin/collection/:itemId/clear', authenticate, adminOnly, async (req: AuthRequest, res: Response) => {
  const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim() : '';
  if (reason.length < 5 || reason.length > 500) {
    res.status(400).json({ message: 'reason is required (5 to 500 characters)' });
    return;
  }
  res.json(await collection.clearToCounter(req.params.itemId, req.user!.userId, reason));
});

router.post('/admin/:id/extend', authenticate, adminOnly, async (req: AuthRequest, res: Response) => {
  const parsed = subs.extendSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ message: 'days must be a whole number from 1 to 365' });
    return;
  }
  res.json({ subscription: await subs.extend(req.params.id, req.user!.userId, parsed.data.days) });
});

router.post('/admin/:id/end', authenticate, adminOnly, async (req: AuthRequest, res: Response) => {
  res.json({ subscription: await subs.end(req.params.id, req.user!.userId, true) });
});

router.get('/mine', authenticate, async (req: AuthRequest, res: Response) => {
  res.json({ subscriptions: await subs.mySubscriptions(req.user!.userId) });
});

router.post('/', authenticate, async (req: AuthRequest, res: Response) => {
  const parsed = subs.rentSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ message: 'planId is required' });
    return;
  }
  res.status(201).json({ subscription: await subs.rentLocker(req.user!.userId, parsed.data.planId, parsed.data.autoRenew ?? true) });
});

router.post('/:id/renew', authenticate, async (req: AuthRequest, res: Response) => {
  res.json({ subscription: await subs.renew(req.params.id, req.user!.userId) });
});

// Owner 2026-12-01 (additive): turn automatic renewal on or off ({ autoRenew: boolean }). Off keeps the locker to the end of the
// period already paid.
router.patch('/:id/auto-renew', authenticate, async (req: AuthRequest, res: Response) => {
  res.json({ subscription: await subs.setAutoRenew(req.params.id, req.user!.userId, (req.body ?? {}).autoRenew) });
});

router.post('/:id/end', authenticate, async (req: AuthRequest, res: Response) => {
  res.json({ subscription: await subs.end(req.params.id, req.user!.userId) });
});

export default router;
