import { Router, Response } from 'express';
import multer from 'multer';
import { authenticate, AuthRequest } from '../middleware/auth';
import { adminOnly } from '../middleware/adminOnly';
import { EVIDENCE_TYPES, MAX_VIDEO_BYTES } from '../services/refundEvidenceService';
import * as reports from '../services/problemReportService';

/** /api/problem-reports (Phase 5E E11.16 / E11.18, additive; docs/decisions/problem-reports.md). */
const router = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_VIDEO_BYTES, files: reports.MAX_MEDIA },
  fileFilter: (_req, file, cb) => {
    if (EVIDENCE_TYPES[file.mimetype]) cb(null, true);
    else cb(Object.assign(new Error('Only photos (jpg, png, webp) and videos (mp4, webm, mov) can be added'), { status: 400 }));
  },
});

router.post('/', authenticate, async (req: AuthRequest, res: Response) => {
  res.status(201).json({ report: await reports.create(req.user!.userId, req.body) });
});

router.get('/mine', authenticate, async (req: AuthRequest, res: Response) => {
  res.json(await reports.mine(req.user!.userId, { orderId: typeof req.query.orderId === 'string' ? req.query.orderId : undefined }));
});

router.post('/:id/media', authenticate, upload.array('files', reports.MAX_MEDIA), async (req: AuthRequest, res: Response) => {
  const media = await reports.addMedia(req.params.id, req.user!.userId, (req.files as Express.Multer.File[] | undefined) ?? []);
  res.status(201).json({ media });
});

router.get('/', authenticate, adminOnly, async (req: AuthRequest, res: Response) => {
  const q = req.query as Record<string, string | undefined>;
  res.json(await reports.adminList({ status: q.status, target: q.target, page: Number(q.page) || undefined, limit: Number(q.limit) || undefined }));
});

router.get('/:id', authenticate, adminOnly, async (req: AuthRequest, res: Response) => {
  res.json(await reports.adminDetail(req.params.id));
});

router.post('/:id/decide', authenticate, adminOnly, async (req: AuthRequest, res: Response) => {
  res.json(await reports.decide(req.params.id, req.user!.userId, req.body));
});

export default router;
