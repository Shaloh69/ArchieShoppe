import { Router, Response } from 'express';
import { authenticate, AuthRequest } from '../middleware/auth';
import { adminOnly } from '../middleware/adminOnly';
import { notify } from '../services/notificationService';
import { prisma } from '../config/db';
import multer from 'multer';
import * as refundService from '../services/refundService';
import * as refundEvidence from '../services/refundEvidenceService';
import * as refundSeller from '../services/refundSellerService';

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

/**
 * POST /api/refunds/:id/evidence (Phase 5E E11.1, additive): the buyer's photos and videos, multipart field `files` (up to 3 per
 * refund, while it is open). docs/decisions/refund-reason-and-evidence.md.
 */
const evidenceUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: refundEvidence.MAX_VIDEO_BYTES, files: refundEvidence.MAX_EVIDENCE },
  fileFilter: (_req, file, cb) => {
    if (refundEvidence.EVIDENCE_TYPES[file.mimetype]) cb(null, true);
    else cb(Object.assign(new Error('Only photos (jpg, png, webp) and videos (mp4, webm, mov) can be added'), { status: 400 }));
  },
});

router.post('/:id/evidence', authenticate, evidenceUpload.array('files', refundEvidence.MAX_EVIDENCE), async (req: AuthRequest, res: Response) => {
  const files = (req.files as Express.Multer.File[] | undefined) ?? [];
  const evidence = await refundEvidence.addEvidence(req.params.id, req.user!.userId, files);
  res.status(201).json({ evidence });
});

/**
 * POST /api/refunds/:id/seller-response (Phase 5E E11.23, additive): the seller accepts or contests, once, within 48 h of the request.
 * POST /api/refunds/:id/seller-evidence: the seller's photos or videos (multipart `files`, up to 3).
 * docs/decisions/disputes-and-seller-answers.md.
 */
router.post('/:id/seller-response', authenticate, async (req: AuthRequest, res: Response) => {
  res.json({ refund: await refundSeller.respond(req.params.id, req.user!.userId, req.body?.response, req.body?.note) });
});

router.post('/:id/seller-evidence', authenticate, evidenceUpload.array('files', refundEvidence.MAX_EVIDENCE), async (req: AuthRequest, res: Response) => {
  const files = (req.files as Express.Multer.File[] | undefined) ?? [];
  res.status(201).json({ evidence: await refundSeller.addEvidence(req.params.id, req.user!.userId, files) });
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
    // 2026-11-11 (money-returns audit): the seller is told too; until now only the buyer heard the decision.
    const toSeller = Number(refund.sellerFeeAmount);
    // Owner 2026-12-01: an approved refund whose item came back is a damaged return; the seller is told what to do with it.
    const back = approved
      ? await prisma.item.findFirst({
          where: { orders: { some: { id: refund.orderId } } },
          select: { title: true, slotId: true, returnedDamagedAt: true, stock: true },
        })
      : null;
    const damaged = !!back && (!!back.returnedDamagedAt || (back.stock !== null && (await prisma.orderEvent.count({ where: { orderId: refund.orderId, event: 'ITEM_RETURNED' } })) > 0));
    if (back && damaged) {
      await notify({ userId: refund.sellerId, kind: 'REFUND_DECIDED',
        title: 'A returned item was reported damaged',
        body: `"${back.title}" came back${back.slotId ? ` to locker ${back.slotId}` : ''} and the refund was approved, so it is off sale. `
          + 'Replace it (open the locker at the kiosk with your seller code) and make the listing live again, collect it at the kiosk, '
          + 'or remove the listing from My listings.',
        href: '/listings' });
    }
    await notify({ userId: refund.sellerId, kind: 'REFUND_DECIDED',
      title: approved ? 'A refund on your sale was approved' : 'A refund on your sale was denied: the sale stands',
      body: approved
        ? (toSeller > 0 ? `You keep ₱${toSeller.toFixed(2)} of it; the rest went back to the buyer.` : 'The buyer got their money back; nothing was paid out to you.')
        : 'The sale is complete and your payout was added to your wallet.',
      href: '/listings' });
  }
  res.json({ refund });
});

export default router;
