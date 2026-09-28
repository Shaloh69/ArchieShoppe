import { Router, Response } from 'express';
import { authenticate, AuthRequest } from '../middleware/auth';
import { adminOnly } from '../middleware/adminOnly';
import * as lockerService from '../services/lockerService';
import * as classificationService from '../services/classificationService';
import { upload } from '../utils/upload';
import { prisma } from '../config/db';

const router = Router();

router.get('/', async (_req, res: Response) => {
  const slots = await lockerService.getAllSlots();
  res.json({ slots });
});

router.get('/plans', async (_req, res: Response) => {
  const plans = await lockerService.getSubscriptionPlans();
  res.json({ plans });
});

router.patch('/plans/:id', authenticate, adminOnly, async (req: AuthRequest, res: Response) => {
  const { price, name } = req.body;
  if (price === undefined && name === undefined) {
    res.status(400).json({ message: 'price or name is required' });
    return;
  }
  if (price !== undefined) {
    const p = parseFloat(price);
    if (isNaN(p) || p <= 0) {
      res.status(400).json({ message: 'price must be a positive number' });
      return;
    }
  }
  const plan = await lockerService.updateSubscriptionPlan(req.params.id, { price, name });
  res.json({ plan });
});

// Camera assignment routes — must come BEFORE /:slotId to avoid param collision
router.get('/camera-assignments', authenticate, adminOnly, async (_req, res: Response) => {
  const assignments = await lockerService.getCameraAssignments();
  res.json({ assignments });
});

router.patch(
  '/camera-assignments/:slotId',
  authenticate,
  adminOnly,
  async (req: AuthRequest, res: Response) => {
    const { cameraIndex } = req.body;
    const idx = cameraIndex === null || cameraIndex === undefined ? null : Number(cameraIndex);
    if (idx !== null && (isNaN(idx) || idx < 0)) {
      res.status(400).json({ message: 'cameraIndex must be a non-negative integer or null' });
      return;
    }
    const slot = await lockerService.updateCameraAssignment(req.params.slotId, idx);
    res.json({ slot });
  },
);

router.get('/:slotId', async (req, res: Response) => {
  const slot = await lockerService.getSlot(req.params.slotId);
  res.json({ slot });
});

router.get('/:slotId/events', authenticate, adminOnly, async (req: AuthRequest, res: Response) => {
  const limit = Number(req.query.limit) || 50;
  const events = await lockerService.getLockerEvents(req.params.slotId, limit);
  res.json({ events });
});

router.patch(
  '/:slotId/status',
  authenticate,
  adminOnly,
  async (req: AuthRequest, res: Response) => {
    const { status } = req.body;
    if (!status) {
      res.status(400).json({ message: 'status is required' });
      return;
    }
    const slot = await lockerService.updateSlotStatus(
      req.params.slotId,
      status,
      'ADMIN',
      req.user!.userId,
      req.body.metadata,
    );
    res.json({ slot });
  },
);

router.post(
  '/:slotId/capture',
  authenticate,
  upload.single('image'),
  async (req: AuthRequest, res: Response) => {
    const { captureType, itemId } = req.body;
    if (!req.file) {
      res.status(400).json({ message: 'image file is required' });
      return;
    }
    if (!captureType || !['PLACEMENT', 'RETURN'].includes(captureType)) {
      res.status(400).json({ message: 'captureType must be PLACEMENT or RETURN' });
      return;
    }

    const imagePath = await classificationService.saveCaptureFile(req.file.buffer, req.params.slotId);

    let classificationResult: Record<string, unknown> | undefined;
    try {
      if (captureType === 'RETURN' && itemId) {
        const reference = await classificationService.getCaptures(req.params.slotId, 1);
        const placementCapture = reference.find((c) => c.captureType === 'PLACEMENT');
        if (placementCapture) {
          classificationResult = (await classificationService.verifyItem(
            placementCapture.imagePath,
            imagePath,
          )) as unknown as Record<string, unknown>;
        }
      }
    } catch {
      // Classification failure is non-fatal; admin reviews manually
    }

    const capture = await classificationService.recordCapture(
      req.params.slotId,
      captureType,
      imagePath,
      itemId,
      classificationResult,
    );

    res.status(201).json({ capture, classificationResult });
  },
);

/**
 * Kiosk camera capture — no user auth. The kiosk sell/return flows are deliberately
 * unauthenticated (verify-seller-code / verify-personal-code: "the code IS the
 * credential"), so they have no Bearer token to send here. This route re-derives the
 * same authorization those two already established — the code must match an item's
 * sellerCode (PLACEMENT) or an order's personalCode (RETURN) for THIS slot — instead of
 * requiring a session. See docs/decisions/kiosk-pickup-code-endpoint.md.
 */
router.post(
  '/:slotId/kiosk-capture',
  upload.single('image'),
  async (req, res: Response) => {
    const { code, captureType } = req.body as { code?: string; captureType?: string };
    const slotId = req.params.slotId;

    if (!req.file) {
      res.status(400).json({ message: 'image file is required' });
      return;
    }
    if (!captureType || !['PLACEMENT', 'RETURN'].includes(captureType)) {
      res.status(400).json({ message: 'captureType must be PLACEMENT or RETURN' });
      return;
    }
    if (!code || typeof code !== 'string') {
      res.status(400).json({ message: 'code is required' });
      return;
    }
    const normalizedCode = code.trim().toUpperCase();

    let itemId: string | undefined;
    if (captureType === 'PLACEMENT') {
      const item = await prisma.item.findFirst({
        where: { sellerCode: normalizedCode, slotId, status: 'ACTIVE' },
      });
      if (!item) {
        res.status(404).json({ message: 'Invalid seller code for this slot' });
        return;
      }
      itemId = item.id;
    } else {
      const order = await prisma.order.findFirst({
        where: {
          personalCode: normalizedCode,
          slotId,
          status: { in: ['HELD', 'REFUND_REQUESTED'] },
        },
      });
      if (!order) {
        res.status(404).json({ message: 'Invalid pickup code for this slot' });
        return;
      }
      itemId = order.itemId;
    }

    const imagePath = await classificationService.saveCaptureFile(req.file.buffer, slotId);

    let classificationResult: Record<string, unknown> | undefined;
    try {
      if (captureType === 'RETURN' && itemId) {
        const reference = await classificationService.getCaptures(slotId, 1);
        const placementCapture = reference.find((c) => c.captureType === 'PLACEMENT');
        if (placementCapture) {
          classificationResult = (await classificationService.verifyItem(
            placementCapture.imagePath,
            imagePath,
          )) as unknown as Record<string, unknown>;
        }
      }
    } catch {
      // Classification failure is non-fatal; admin reviews manually
    }

    const capture = await classificationService.recordCapture(
      slotId,
      captureType as 'PLACEMENT' | 'RETURN',
      imagePath,
      itemId,
      classificationResult,
    );

    res.status(201).json({ capture, classificationResult });
  },
);

router.get('/:slotId/captures', authenticate, async (req: AuthRequest, res: Response) => {
  const limit = Number(req.query.limit) || 20;
  const captures = await classificationService.getCaptures(req.params.slotId, limit);
  res.json({ captures });
});

export default router;
