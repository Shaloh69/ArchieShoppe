import { Router, Response } from 'express';
import { KioskSlideKind } from '@prisma/client';
import { authenticate, AuthRequest } from '../middleware/auth';
import { adminOnly } from '../middleware/adminOnly';
import * as kioskAdSlideService from '../services/kioskAdSlideService';

const router = Router();

const VALID_KINDS = Object.values(KioskSlideKind);

function parseSlideBody(body: Record<string, unknown>, requireKind: boolean) {
  const errors: string[] = [];

  if (requireKind && !VALID_KINDS.includes(body.kind as KioskSlideKind)) {
    errors.push(`kind must be one of ${VALID_KINDS.join(', ')}`);
  }
  if (body.heading !== undefined && typeof body.heading !== 'string') {
    errors.push('heading must be a string');
  }
  if (requireKind && (body.heading === undefined || String(body.heading).trim() === '')) {
    errors.push('heading is required');
  }
  if (body.order !== undefined && !Number.isInteger(Number(body.order))) {
    errors.push('order must be an integer');
  }
  if (body.durationMs !== undefined && (!Number.isInteger(Number(body.durationMs)) || Number(body.durationMs) < 1000)) {
    errors.push('durationMs must be an integer >= 1000');
  }
  if (body.active !== undefined && typeof body.active !== 'boolean') {
    errors.push('active must be a boolean');
  }

  return { errors };
}

// Public — the kiosk attract loop fetches its own slide content with no auth, same as
// GET /api/lockers and GET /api/config (Phase 4 §4.2).
router.get('/', async (_req, res: Response) => {
  const slides = await kioskAdSlideService.getActiveSlides();
  res.json({ slides });
});

// Admin — includes inactive slides, for the management page.
router.get('/all', authenticate, adminOnly, async (_req: AuthRequest, res: Response) => {
  const slides = await kioskAdSlideService.getAllSlides();
  res.json({ slides });
});

router.post('/', authenticate, adminOnly, async (req: AuthRequest, res: Response) => {
  const { errors } = parseSlideBody(req.body, true);
  if (errors.length > 0) {
    res.status(400).json({ message: errors.join('; ') });
    return;
  }
  const slide = await kioskAdSlideService.createSlide({
    kind: req.body.kind,
    heading: req.body.heading,
    order: req.body.order !== undefined ? Number(req.body.order) : undefined,
    active: req.body.active,
    durationMs: req.body.durationMs !== undefined ? Number(req.body.durationMs) : undefined,
    content: req.body.content ?? null,
  });
  res.status(201).json({ slide });
});

router.patch('/:id', authenticate, adminOnly, async (req: AuthRequest, res: Response) => {
  const { errors } = parseSlideBody(req.body, false);
  if (errors.length > 0) {
    res.status(400).json({ message: errors.join('; ') });
    return;
  }
  const slide = await kioskAdSlideService.updateSlide(req.params.id, {
    ...(req.body.kind !== undefined ? { kind: req.body.kind } : {}),
    ...(req.body.heading !== undefined ? { heading: req.body.heading } : {}),
    ...(req.body.order !== undefined ? { order: Number(req.body.order) } : {}),
    ...(req.body.active !== undefined ? { active: req.body.active } : {}),
    ...(req.body.durationMs !== undefined ? { durationMs: Number(req.body.durationMs) } : {}),
    ...(req.body.content !== undefined ? { content: req.body.content } : {}),
  });
  res.json({ slide });
});

router.delete('/:id', authenticate, adminOnly, async (req: AuthRequest, res: Response) => {
  await kioskAdSlideService.deleteSlide(req.params.id);
  res.status(204).send();
});

export default router;
