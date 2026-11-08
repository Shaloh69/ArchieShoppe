import { Router, Response } from 'express';
import { authenticate, AuthRequest } from '../middleware/auth';
import { adminOnly } from '../middleware/adminOnly';
import * as stock from '../services/stockService';

/** /api/stock (Phase 5E E5.2, additive; docs/decisions/locker-stock.md): admin shortfall reports. */
const router = Router();

router.get('/reports', authenticate, adminOnly, async (req: AuthRequest, res: Response) => {
  res.json(await stock.reports((req.query.status as string) || undefined));
});

router.post('/reports/:id/resolve', authenticate, adminOnly, async (req: AuthRequest, res: Response) => {
  const { note, penaliseOpeningId } = (req.body ?? {}) as { note?: unknown; penaliseOpeningId?: unknown };
  if (typeof note !== 'string' || note.trim().length < 3) {
    res.status(400).json({ message: 'Say how it was resolved' });
    return;
  }
  res.json({
    report: await stock.resolve(req.params.id, req.user!.userId, note.trim().slice(0, 500), typeof penaliseOpeningId === 'string' ? penaliseOpeningId : undefined),
  });
});

export default router;
