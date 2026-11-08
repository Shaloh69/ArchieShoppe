import { Router, Request, Response, NextFunction } from 'express';
import multer from 'multer';
import path from 'path';
import { authenticate, AuthRequest } from '../middleware/auth';
import { adminOnly } from '../middleware/adminOnly';
import { env } from '../config/env';
import { secretsMatch } from '../utils/secretCompare';
import * as openings from '../services/openingService';

/**
 * /api/openings (Phase 5E E4, additive; docs/decisions/locker-openings-and-recordings.md). The recording upload is the camera
 * server's (its shared secret in x-camera-key, compared in constant time like /ws/camera); the rest is admin only.
 */
const router = Router();

// A clip is up to 10 minutes of 640x480 MJPEG at 10 fps: tens of MB. Its own limit, video types only, kept in memory then
// handed to saveMedia like every other upload.
const videoUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 300 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ok = ['.avi', '.mp4', '.webm'].includes(path.extname(file.originalname).toLowerCase()) || file.mimetype.startsWith('video/');
    if (ok) cb(null, true);
    else cb(Object.assign(new Error('Only video files are accepted'), { status: 400 }));
  },
});

function cameraKey(req: Request, res: Response, next: NextFunction) {
  const key = req.header('x-camera-key');
  if (!key || !secretsMatch(key, env.CAMERA_WS_SECRET)) {
    res.status(401).json({ message: 'Unauthorized' });
    return;
  }
  next();
}

router.post('/:id/recording', cameraKey, videoUpload.single('video'), async (req: Request, res: Response) => {
  if (!req.file) {
    res.status(400).json({ message: 'video is required' });
    return;
  }
  const seconds = Number(req.body?.seconds);
  const opening = await openings.storeRecording(req.params.id, req.file, Number.isFinite(seconds) ? seconds : undefined);
  res.json({ opening: { id: opening.id, recordingStatus: opening.recordingStatus, recordingUrl: opening.recordingUrl } });
});

router.get('/admin', authenticate, adminOnly, async (req: AuthRequest, res: Response) => {
  res.json(
    await openings.adminList({
      slotId: (req.query.slotId as string) || undefined,
      role: (req.query.role as string) || undefined,
      review: (req.query.review as string) || undefined,
      page: Number(req.query.page) || undefined,
      limit: Number(req.query.limit) || undefined,
    }),
  );
});

router.post('/admin/expire-recordings', authenticate, adminOnly, async (_req: AuthRequest, res: Response) => {
  res.json(await openings.expireRecordings());
});

router.post('/admin/:id/review', authenticate, adminOnly, async (req: AuthRequest, res: Response) => {
  const { closed, note } = (req.body ?? {}) as { closed?: unknown; note?: unknown };
  if (typeof closed !== 'boolean') {
    res.status(400).json({ message: 'closed (true or false) is required' });
    return;
  }
  const n = typeof note === 'string' ? note.trim().slice(0, 500) : undefined;
  res.json({ opening: await openings.review(req.params.id, req.user!.userId, closed, n || undefined) });
});

router.post('/admin/:id/stop', authenticate, adminOnly, async (req: AuthRequest, res: Response) => {
  res.json(await openings.stopRecording(req.params.id));
});

export default router;
