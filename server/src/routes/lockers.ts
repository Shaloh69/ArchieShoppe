import { Router, Response } from 'express';
import { authenticate, AuthRequest } from '../middleware/auth';
import { adminOnly } from '../middleware/adminOnly';
import * as lockerService from '../services/lockerService';
import * as classificationService from '../services/classificationService';
import * as cameraTestService from '../services/cameraTestService';
import { upload } from '../utils/upload';
import { prisma } from '../config/db';
import { requestCameraCapture, CameraCaptureError } from '../ws/cameraRequests';
import { slotCameraIndex } from '../utils/slotCamera';
import { markItemReturned } from '../services/refundService';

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
    if (idx !== null && (!Number.isInteger(idx) || idx < 0)) {
      res.status(400).json({ message: 'cameraIndex must be a non-negative integer or null' });
      return;
    }
    const slot = await lockerService.updateCameraAssignment(req.params.slotId, idx, req.user!.userId);
    if (!slot) {
      res.status(404).json({ message: 'Locker not found' });
      return;
    }
    res.json({ slot });
  },
);

// Phase 5E E8.2 (additive): the camera service's state per locker, and an admin camera test (services/cameraTestService.ts).
router.get('/camera-status', authenticate, adminOnly, async (_req, res: Response) => {
  res.json(await cameraTestService.cameraStatus());
});

router.post('/:slotId/camera-test', authenticate, adminOnly, async (req: AuthRequest, res: Response) => {
  const raw = (req.body ?? {}).cameraIndex;
  let override: number | undefined;
  if (raw !== undefined && raw !== null) {
    override = Number(raw);
    if (!Number.isInteger(override) || override < 0 || override > cameraTestService.MAX_CAMERA_INDEX) {
      res.status(400).json({ message: `cameraIndex must be a whole number from 0 to ${cameraTestService.MAX_CAMERA_INDEX}` });
      return;
    }
  }
  try {
    res.json(await cameraTestService.testSlotCamera(req.params.slotId, req.user!.userId, override));
  } catch (e) {
    const x = e as Error & { status?: number; reason?: string; cameraIndex?: number };
    if (!x.status) throw e;
    res.status(x.status).json({ message: x.message, ...(x.reason ? { reason: x.reason, cameraIndex: x.cameraIndex } : {}) });
  }
});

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
type KioskCaptureType = 'PLACEMENT' | 'RETURN';

/**
 * The kiosk's code-based authorization for a capture (no session at that screen): a PLACEMENT needs the item's seller code in
 * this slot, a RETURN the order's pickup code in this slot. Shared by the browser upload and the locker-camera route.
 */
async function resolveKioskCaptureItem(
  slotId: string,
  captureType: string | undefined,
  code: unknown,
): Promise<{ itemId: string; orderId?: string } | { status: number; message: string }> {
  if (!captureType || !['PLACEMENT', 'RETURN'].includes(captureType)) {
    return { status: 400, message: 'captureType must be PLACEMENT or RETURN' };
  }
  if (!code || typeof code !== 'string') {
    return { status: 400, message: 'code is required' };
  }
  const normalizedCode = code.trim().toUpperCase();
  if (captureType === 'PLACEMENT') {
    const item = await prisma.item.findFirst({
      where: { sellerCode: normalizedCode, slotId, status: 'ACTIVE' },
    });
    if (!item) return { status: 404, message: 'Invalid seller code for this slot' };
    return { itemId: item.id };
  }
  const order = await prisma.order.findFirst({
    where: {
      personalCode: normalizedCode,
      slotId,
      status: { in: ['HELD', 'REFUND_REQUESTED'] },
    },
  });
  if (!order) return { status: 404, message: 'Invalid pickup code for this slot' };
  return { itemId: order.itemId, orderId: order.id };
}

/** Save the photo, compare a RETURN with this item's own drop-off photo, record the capture row. */
async function storeKioskCapture(
  slotId: string,
  captureType: KioskCaptureType,
  buffer: Buffer,
  itemId: string,
  orderId?: string,
) {
  const imagePath = await classificationService.saveCaptureFile(buffer, slotId);

  let classificationResult: Record<string, unknown> | undefined;
  try {
    if (captureType === 'RETURN') {
      // This item's own latest drop-off photo. (Was: the slot's newest capture of any kind, which skipped the comparison
      // whenever anything else, an admin test shot or another item, had been captured in the slot since.)
      const placementCapture = await prisma.cameraCapture.findFirst({
        where: { itemId, captureType: 'PLACEMENT' },
        orderBy: { createdAt: 'desc' },
      });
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

  const capture = await classificationService.recordCapture(slotId, captureType, imagePath, itemId, classificationResult);
  // A return photo means the item is back in the locker: the refund waits for the admin (refundService.markItemReturned).
  if (captureType === 'RETURN' && orderId) {
    await markItemReturned(orderId, { captureId: capture.id, classificationResult });
  }
  return { capture, classificationResult };
}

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
    const target = await resolveKioskCaptureItem(slotId, captureType, code);
    if ('status' in target) {
      res.status(target.status).json({ message: target.message });
      return;
    }

    const result = await storeKioskCapture(slotId, captureType as KioskCaptureType, req.file.buffer, target.itemId, target.orderId);
    res.status(201).json(result);
  },
);

/**
 * POST /api/lockers/:slotId/kiosk-capture/locker-camera (added 2026-11-08, additive). Same code check and same response as
 * /kiosk-capture, but the photo is taken by the kiosk PC's camera_server from the slot's own USB camera (cameraRequests.ts)
 * instead of being uploaded by the kiosk browser. 503 when the camera service is offline, times out or the camera fails, so
 * the kiosk can offer "continue without a photo". Record: docs/decisions/kiosk-locker-camera-capture.md.
 */
router.post('/:slotId/kiosk-capture/locker-camera', async (req, res: Response) => {
  const { code, captureType } = (req.body ?? {}) as { code?: string; captureType?: string };
  const slotId = req.params.slotId;

  const target = await resolveKioskCaptureItem(slotId, captureType, code);
  if ('status' in target) {
    res.status(target.status).json({ message: target.message });
    return;
  }

  const slot = await prisma.lockerSlot.findUnique({ where: { slotId } });
  // Same fallback as the kiosk's own DEFAULT_SLOT_CAM_INDEX (S-01 -> 0 ... S-06 -> 5) when admin never assigned one.
  const cameraIndex = slotCameraIndex(slotId, slot?.cameraIndex);

  let image: Buffer;
  try {
    image = await requestCameraCapture(slotId, cameraIndex);
  } catch (err) {
    const reason = err instanceof CameraCaptureError ? err.reason : 'camera';
    res.status(503).json({ message: err instanceof Error ? err.message : 'The locker camera failed', reason });
    return;
  }

  const result = await storeKioskCapture(slotId, captureType as KioskCaptureType, image, target.itemId, target.orderId);
  res.status(201).json(result);
});

router.get('/:slotId/captures', authenticate, async (req: AuthRequest, res: Response) => {
  const limit = Number(req.query.limit) || 20;
  const captures = await classificationService.getCaptures(req.params.slotId, limit);
  res.json({ captures });
});

export default router;
