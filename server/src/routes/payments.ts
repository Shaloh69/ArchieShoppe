import { Router, Response } from 'express';
import { authenticate, AuthRequest } from '../middleware/auth';
import { adminOnly } from '../middleware/adminOnly';
import { upload } from '../utils/upload';
import * as proofs from '../services/paymentProofService';

/**
 * /api/payments (Phase 5E E6, additive; docs/decisions/gcash-qr-and-proofs.md): the platform's GCash QR, and the proofs payers
 * submit for a top-up or a penalty. Images only (jpg, png, webp), through the same multer as item photos.
 */
const router = Router();

function invalid(res: Response, errors: unknown) {
  res.status(400).json({ message: 'Validation error', errors });
}

router.get('/options', authenticate, async (_req: AuthRequest, res: Response) => {
  res.json(await proofs.options());
});

router.put('/options', authenticate, adminOnly, upload.single('qr'), async (req: AuthRequest, res: Response) => {
  const parsed = proofs.optionsSchema.safeParse({
    accountName: req.body?.accountName || undefined,
    accountNumber: req.body?.accountNumber || undefined,
  });
  if (!parsed.success) return invalid(res, parsed.error.flatten().fieldErrors);
  res.json(await proofs.setOptions(req.user!.userId, parsed.data, req.file));
});

const submit = (target: 'topUp' | 'penalty') => async (req: AuthRequest, res: Response) => {
  const parsed = proofs.proofSchema.safeParse({ gcashReference: String(req.body?.gcashReference ?? '') });
  if (!parsed.success) return invalid(res, parsed.error.flatten().fieldErrors);
  if (!req.file) return invalid(res, { proof: ['Attach the screenshot of your GCash receipt'] });
  const proof =
    target === 'topUp'
      ? await proofs.submitTopUpProof(req.user!.userId, req.params.id, parsed.data.gcashReference, req.file)
      : await proofs.submitPenaltyProof(req.user!.userId, req.params.id, parsed.data.gcashReference, req.file);
  res.status(201).json({ proof });
};

router.post('/top-ups/:id/proof', authenticate, upload.single('proof'), submit('topUp'));
router.post('/penalties/:id/proof', authenticate, upload.single('proof'), submit('penalty'));

router.get('/proofs/mine', authenticate, async (req: AuthRequest, res: Response) => {
  res.json({ proofs: await proofs.mine(req.user!.userId) });
});

router.get('/proofs', authenticate, adminOnly, async (req: AuthRequest, res: Response) => {
  res.json(
    await proofs.adminList({
      status: (req.query.status as string) || undefined,
      kind: (req.query.kind as string) || undefined,
      page: Number(req.query.page) || undefined,
      limit: Number(req.query.limit) || undefined,
    }),
  );
});

router.post('/proofs/:id/accept', authenticate, adminOnly, async (req: AuthRequest, res: Response) => {
  res.json({ proof: await proofs.accept(req.params.id, req.user!.userId) });
});

router.post('/proofs/:id/reject', authenticate, adminOnly, async (req: AuthRequest, res: Response) => {
  const parsed = proofs.rejectSchema.safeParse(req.body ?? {});
  if (!parsed.success) return invalid(res, parsed.error.flatten().fieldErrors);
  res.json({ proof: await proofs.reject(req.params.id, req.user!.userId, parsed.data.reason) });
});

export default router;
