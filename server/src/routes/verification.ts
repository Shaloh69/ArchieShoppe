import { Router, Response } from 'express';
import { authenticate, AuthRequest } from '../middleware/auth';
import { adminOnly } from '../middleware/adminOnly';
import * as verification from '../services/verificationService';

/**
 * /api/verification (Phase 5E E11.5, additive; docs/decisions/account-verification.md): a student sends a student-ID photo, an
 * admin approves or refuses it with a reason. The photo is private: served only here, to its owner or an admin, never at /media.
 */
const router = Router();

router.post('/', authenticate, verification.verificationUpload.single('photo'), async (req: AuthRequest, res: Response) => {
  res.status(201).json({ request: await verification.submit(req.user!.userId, req.file) });
});

router.get('/mine', authenticate, async (req: AuthRequest, res: Response) => {
  res.json(await verification.mine(req.user!.userId));
});

router.get('/admin', authenticate, adminOnly, async (req: AuthRequest, res: Response) => {
  const parsed = verification.queueSchema.safeParse(req.query);
  if (!parsed.success) return void res.status(400).json({ message: 'Validation error', errors: parsed.error.flatten().fieldErrors });
  res.json(await verification.queue(parsed.data));
});

router.post('/admin/:id/decide', authenticate, adminOnly, async (req: AuthRequest, res: Response) => {
  const parsed = verification.decideSchema.safeParse(req.body ?? {});
  if (!parsed.success) return void res.status(400).json({ message: 'Validation error', errors: parsed.error.flatten() });
  res.json({ request: await verification.decide(req.params.id, req.user!.userId, parsed.data) });
});

router.get('/:id/photo', authenticate, async (req: AuthRequest, res: Response) => {
  const { data, mimeType } = await verification.photo(req.params.id, { userId: req.user!.userId, role: req.user!.role });
  res.set({
    'Content-Type': mimeType,
    'Cache-Control': 'private, no-store',
    'X-Content-Type-Options': 'nosniff',
    'Content-Disposition': 'inline',
  });
  res.send(data);
});

export default router;
