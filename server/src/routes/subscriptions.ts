import { Router, Response } from 'express';
import { authenticate, AuthRequest } from '../middleware/auth';
import { adminOnly } from '../middleware/adminOnly';
import * as subs from '../services/subscriptionService';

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
  const expired = await subs.expireOverdue();
  const { releasedItemIds } = await subs.releaseStrandedSlots();
  res.json({ ...expired, releasedItemIds });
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
  res.status(201).json({ subscription: await subs.rentLocker(req.user!.userId, parsed.data.planId) });
});

router.post('/:id/renew', authenticate, async (req: AuthRequest, res: Response) => {
  res.json({ subscription: await subs.renew(req.params.id, req.user!.userId) });
});

router.post('/:id/end', authenticate, async (req: AuthRequest, res: Response) => {
  res.json({ subscription: await subs.end(req.params.id, req.user!.userId) });
});

export default router;
