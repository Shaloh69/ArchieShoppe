import { Router, Response } from 'express';
import { authenticate, AuthRequest } from '../middleware/auth';
import { adminOnly } from '../middleware/adminOnly';
import * as penalties from '../services/penaltyService';

/** /api/penalties (Phase 5E E3.2, additive; docs/decisions/penalties-and-manual-payments.md). Admin routes first. */
const router = Router();

router.get('/admin/all', authenticate, adminOnly, async (req: AuthRequest, res: Response) => {
  res.json(
    await penalties.adminList({
      status: (req.query.status as string) || undefined,
      userId: (req.query.userId as string) || undefined,
      kind: (req.query.kind as string) || undefined,
      page: Number(req.query.page) || undefined,
      limit: Number(req.query.limit) || undefined,
    }),
  );
});

router.post('/admin', authenticate, adminOnly, async (req: AuthRequest, res: Response) => {
  const parsed = penalties.issueSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ message: 'Validation error', errors: parsed.error.flatten().fieldErrors });
    return;
  }
  res.status(201).json({ penalty: await penalties.issue(req.user!.userId, parsed.data) });
});

router.post('/admin/:id/waive', authenticate, adminOnly, async (req: AuthRequest, res: Response) => {
  const note = typeof req.body?.note === 'string' ? req.body.note.trim() : '';
  if (note.length < 3) {
    res.status(400).json({ message: 'Say why it is waived' });
    return;
  }
  res.json({ penalty: await penalties.waive(req.params.id, req.user!.userId, note.slice(0, 500)) });
});

router.post('/admin/:id/uphold', authenticate, adminOnly, async (req: AuthRequest, res: Response) => {
  res.json({ penalty: await penalties.uphold(req.params.id, req.user!.userId, req.body?.note) });
});

router.post('/admin/users/:id/lift', authenticate, adminOnly, async (req: AuthRequest, res: Response) => {
  res.json(await penalties.liftHold(req.params.id, req.user!.userId));
});

router.get('/mine', authenticate, async (req: AuthRequest, res: Response) => {
  res.json(await penalties.mine(req.user!.userId));
});

router.post('/review-request', authenticate, async (req: AuthRequest, res: Response) => {
  res.json(await penalties.requestReview(req.user!.userId));
});

router.post('/:id/dispute', authenticate, async (req: AuthRequest, res: Response) => {
  res.json({ penalty: await penalties.dispute(req.user!.userId, req.params.id, req.body?.text) });
});

router.post('/:id/pay', authenticate, async (req: AuthRequest, res: Response) => {
  res.json({ penalty: await penalties.payFromWallet(req.params.id, req.user!.userId) });
});

export default router;
