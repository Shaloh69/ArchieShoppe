import { Router, Response } from 'express';
import { z } from 'zod';
import { authenticate, AuthRequest } from '../middleware/auth';
import { prisma } from '../config/db';
import { notify } from '../services/notificationService';

const router = Router();

const createReviewSchema = z.object({
  orderId: z.string().cuid(),
  rating: z.number().int().min(1).max(5),
  comment: z.string().max(1000).optional(),
});

// Create review: POST /api/reviews
router.post('/', authenticate, async (req: AuthRequest, res: Response) => {
  const parsed = createReviewSchema.safeParse(req.body);
  if (!parsed.success) {
    res
      .status(400)
      .json({ message: 'Validation error', errors: parsed.error.flatten().fieldErrors });
    return;
  }
  const { orderId, rating, comment } = parsed.data;
  const reviewerId = req.user!.userId;

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: {
      id: true,
      buyerId: true,
      sellerId: true,
      status: true,
      review: { select: { id: true } },
    },
  });
  if (!order) {
    res.status(404).json({ message: 'Order not found' });
    return;
  }
  if (order.buyerId !== reviewerId) {
    res.status(403).json({ message: 'Only the buyer can review this order' });
    return;
  }
  if (order.status !== 'COMPLETED') {
    res.status(400).json({ message: 'Can only review completed orders' });
    return;
  }
  if (order.review) {
    res.status(409).json({ message: 'Order already reviewed' });
    return;
  }

  const review = await prisma.review.create({
    data: { orderId, reviewerId, sellerId: order.sellerId, rating, comment },
    include: {
      reviewer: { select: { id: true, fullName: true, avatarUrl: true } },
    },
  });
  await notify({ userId: order.sellerId, kind: 'REVIEW_RECEIVED', title: 'You have a new review',
    body: `${rating} out of 5${comment ? ': ' + comment.slice(0, 120) : ''}`, href: '/profile' });
  res.status(201).json({ review });
});

// Seller replies to a review once: POST /api/reviews/:id/reply (Phase 5E E11.25)
router.post('/:id/reply', authenticate, async (req: AuthRequest, res: Response) => {
  const reply = typeof req.body?.reply === 'string' ? req.body.reply.trim() : '';
  if (reply.length < 2 || reply.length > 500) {
    res.status(400).json({ message: 'Reply in 2 to 500 characters' });
    return;
  }
  const review = await prisma.review.findUnique({ where: { id: req.params.id }, select: { id: true, sellerId: true, reviewerId: true } });
  if (!review) {
    res.status(404).json({ message: 'Review not found' });
    return;
  }
  if (review.sellerId !== req.user!.userId) {
    res.status(403).json({ message: 'Only the seller who was reviewed can reply' });
    return;
  }
  const claimed = await prisma.review.updateMany({ where: { id: review.id, sellerReply: null }, data: { sellerReply: reply, sellerRepliedAt: new Date() } });
  if (claimed.count === 0) {
    res.status(409).json({ message: 'You already replied to this review' });
    return;
  }
  await notify({ userId: review.reviewerId, kind: 'REVIEW_RECEIVED', title: 'The seller replied to your review', body: reply.slice(0, 120), href: '/history' });
  res.json({ review: await prisma.review.findUniqueOrThrow({ where: { id: review.id } }) });
});

// Get seller reviews: GET /api/reviews?sellerId=
router.get('/', async (req, res: Response) => {
  const { sellerId } = req.query as { sellerId?: string };
  if (!sellerId) {
    res.status(400).json({ message: 'sellerId query param required' });
    return;
  }
  const [reviews, stats] = await Promise.all([
    prisma.review.findMany({
      where: { sellerId },
      orderBy: { createdAt: 'desc' },
      include: {
        reviewer: { select: { id: true, fullName: true, avatarUrl: true } },
      },
    }),
    prisma.review.aggregate({
      where: { sellerId },
      _avg: { rating: true },
      _count: { id: true },
    }),
  ]);
  res.json({
    reviews,
    avgRating: stats._avg.rating ?? 0,
    totalReviews: stats._count.id,
  });
});

export default router;
