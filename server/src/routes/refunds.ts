import { Router, Response } from 'express';
import { authenticate, AuthRequest } from '../middleware/auth';
import { adminOnly } from '../middleware/adminOnly';
import { notify } from '../services/notificationService';
import * as refundService from '../services/refundService';

const router = Router();

router.get('/admin/all', authenticate, adminOnly, async (req: AuthRequest, res: Response) => {
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 20;
  const status = req.query.status as string | undefined;
  const result = await refundService.getAllRefunds(page, limit, status);
  res.json(result);
});

/**
 * POST /api/refunds/expire-overdue (Phase 5E E1.1, additive, admin only): run the return-deadline sweep now, the same one
 * the cron runs every 5 minutes. Answers { windowHours, refundIds } (the refunds this call expired).
 * docs/decisions/return-deadline.md.
 */
router.post('/expire-overdue', authenticate, adminOnly, async (_req: AuthRequest, res: Response) => {
  res.json(await refundService.expireUnreturnedRefunds());
});

/** GET /api/refunds/:id/review (Phase 5E E1.2, additive, admin only): photos, comparison, return event, deadline. */
router.get('/:id/review', authenticate, adminOnly, async (req: AuthRequest, res: Response) => {
  res.json(await refundService.getRefundReview(req.params.id));
});

router.get('/:id', authenticate, async (req: AuthRequest, res: Response) => {
  const isAdmin = req.user!.role === 'ADMIN';
  const refund = await refundService.getRefundById(req.params.id, req.user!.userId, isAdmin);
  res.json({ refund });
});

router.post('/', authenticate, async (req: AuthRequest, res: Response) => {
  const parsed = refundService.requestRefundSchema.safeParse(req.body);
  if (!parsed.success) {
    res
      .status(400)
      .json({ message: 'Validation error', errors: parsed.error.flatten().fieldErrors });
    return;
  }
  const refund = await refundService.requestRefund(req.user!.userId, parsed.data);
  await notify({ userId: refund.sellerId, kind: 'REFUND_REQUESTED', title: 'A buyer asked for a refund',
    body: 'An admin will review it. Nothing changes in your wallet until it is decided.', href: `/orders/${refund.orderId}` });
  res.status(201).json({ refund });
});

router.post('/:id/process', authenticate, adminOnly, async (req: AuthRequest, res: Response) => {
  const { approved, adminNotes, classificationResult } = req.body;
  if (typeof approved !== 'boolean') {
    res.status(400).json({ message: 'approved (boolean) is required' });
    return;
  }
  const refund = await refundService.processRefund(
    req.params.id,
    req.user!.userId,
    approved,
    adminNotes,
    classificationResult,
  );
  if (refund) {
    await notify({ userId: refund.buyerId, kind: 'REFUND_DECIDED',
      title: approved ? 'Your refund was approved' : 'Your refund was denied',
      body: approved ? `₱${Number(refund.buyerRefundAmount).toFixed(2)} was returned to your wallet.`
        : (refund.adminNotes ? `Reason: ${refund.adminNotes}` : 'Your wallet was not changed.'),
      href: `/orders/${refund.orderId}` });
  }
  res.json({ refund });
});

export default router;
