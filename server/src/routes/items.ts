import { Router, Response, Request } from 'express';
import * as stockService from '../services/stockService';
import { collectedBySeller } from '../services/collectionService';
import { recordOpening } from '../services/openingService';
import { authenticate, AuthRequest } from '../middleware/auth';
import { adminOnly } from '../middleware/adminOnly';
import { listingUpload, checkListingFiles, saveListingMedia } from '../services/listingMediaService';
import * as itemService from '../services/itemService';
import * as itemEdit from '../services/itemEditService';
import * as listingReview from '../services/listingReviewService';
import * as lockerService from '../services/lockerService';
import { sendCommandToEsp } from '../ws/espHandler';
import { verifyAccessToken } from '../utils/jwt';

const router = Router();

// Subscription plans with computed dailyRate — used by seller app listing form
router.get('/plans', async (_req, res: Response) => {
  const plans = await itemService.getSubscriptionPlansWithDailyRate();
  res.json({ plans });
});

// Kiosk sell flow: seller enters their 6-char code to access their assigned slot.
// No authentication required — the code IS the credential at the kiosk.
router.post('/verify-seller-code', async (req, res: Response) => {
  // `open` (additive, owner request 2026-10-29): the kiosk checks the code with
  // `open: false`, then opens the locker only when the person presses its 5 s "Open
  // locker" button (`open: true`). Omitted = true, the original behaviour, so older
  // clients and tests are unchanged. Each call is audited, button presses included.
  const { code, open } = req.body as { code?: string; open?: boolean };
  if (!code || typeof code !== 'string' || code.trim().length === 0) {
    res.status(400).json({ message: 'code is required' });
    return;
  }
  const item = await itemService.verifySellerCode(code.trim().toUpperCase());
  // Unlock the physical slot so the seller can deposit their item
  let unlocked = false;
  if (open !== false) {
    const espDeviceId = await lockerService.resolveEspDeviceId(item.slotId!);
    unlocked = sendCommandToEsp(espDeviceId, { type: 'UNLOCK_SLOT', slotId: item.slotId });
    // Phase 5E E4: every opening is recorded (and filmed when a camera is there); never blocks the unlock.
    await recordOpening({ slotId: item.slotId!, role: 'SELLER', userId: item.sellerId, itemId: item.id, delivered: unlocked });
  }
  // Phase 5E E11.22 (additive): `collect` says this opening is to take the item back (its rental ended); `collected` that the door
  // really opened and the locker was freed for the next seller.
  const collect = !!item.awaitingCollectionSince;
  const collected = collect && unlocked ? await collectedBySeller({ id: item.id, slotId: item.slotId!, sellerId: item.sellerId, title: item.title }) : false;
  res.json({ item, unlocked, collect, collected });
});

// Phase 5E E5.2 (docs/decisions/locker-stock.md): the seller's stock tools for a stocked listing.
router.post('/:id/restock', authenticate, async (req: AuthRequest, res: Response) => {
  const add = Number(req.body?.add);
  if (!Number.isInteger(add) || add < 1 || add > 999) {
    res.status(400).json({ message: 'add must be a whole number from 1 to 999' });
    return;
  }
  res.json({ item: await stockService.restock(req.params.id, req.user!.userId, add) });
});

router.post('/:id/stock/count', authenticate, async (req: AuthRequest, res: Response) => {
  const counted = Number(req.body?.counted);
  if (!Number.isInteger(counted) || counted < 0 || counted > 9999) {
    res.status(400).json({ message: 'counted must be a whole number, 0 or more' });
    return;
  }
  const note = typeof req.body?.note === 'string' ? req.body.note.trim().slice(0, 500) : undefined;
  res.json({ count: await stockService.count(req.params.id, req.user!.userId, counted, note || undefined) });
});

router.get('/:id/stock', authenticate, async (req: AuthRequest, res: Response) => {
  res.json(await stockService.view(req.params.id, req.user!.userId));
});

router.get('/', async (req: Request, res: Response) => {
  const parsed = itemService.browseSchema.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ message: 'Invalid query', errors: parsed.error.flatten().fieldErrors });
    return;
  }
  // Optionally decode token to pass userId for isSaved — not required
  let userId: string | undefined;
  try {
    const header = req.headers.authorization;
    if (header?.startsWith('Bearer ')) {
      const payload = verifyAccessToken(header.slice(7));
      userId = payload.userId;
    }
  } catch {
    /* ignore */
  }
  const result = await itemService.browseItems(parsed.data, userId);
  res.json(result);
});

// Phase 5D (pages/shop-home, docs/decisions/items-summary.md): real counts for the shop front. Additive, public.
router.get('/summary', async (_req: Request, res: Response) => {
  res.json(await itemService.itemsSummary());
});

// Phase 5E E11.4 (additive, docs/decisions/listing-review.md): the admin's listing review, and reject with a reason the seller reads.
router.get('/admin/:id/review', authenticate, adminOnly, async (req: AuthRequest, res: Response) => {
  res.json(await listingReview.getListingReview(req.params.id));
});

router.post('/admin/:id/reject', authenticate, adminOnly, async (req: AuthRequest, res: Response) => {
  const reason = typeof req.body?.reason === 'string' ? req.body.reason : '';
  res.json({ item: await listingReview.rejectListing(req.params.id, req.user!.userId, reason) });
});

router.get('/admin/all', authenticate, adminOnly, async (req: AuthRequest, res: Response) => {
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 20;
  const status = req.query.status as string | undefined;
  const result = await itemService.getAllItems(page, limit, status);
  res.json(result);
});

router.get('/my/listings', authenticate, async (req: AuthRequest, res: Response) => {
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 20;
  const result = await itemService.getMyListings(req.user!.userId, page, limit);
  res.json(result);
});

router.get('/:id', async (req: Request, res: Response) => {
  let userId: string | undefined;
  try {
    const header = req.headers.authorization;
    if (header?.startsWith('Bearer ')) {
      const payload = verifyAccessToken(header.slice(7));
      userId = payload.userId;
    }
  } catch {
    /* ignore */
  }
  const item = await itemService.getItemById(req.params.id, userId);
  res.json({ item });
});

/**
 * POST /api/items: create a listing. Multipart: `data` (JSON), photos as repeated `images` (the old single `image` counts as the
 * first), optional `video`. Phase 5E E11.3, owner-directed contract change (2026-11-07): at least 3 photos, up to 8, else 400.
 * Checked in this order so a refusal never stores a file or charges the wallet: role, fields, photos, then the service.
 */
router.post('/', authenticate, listingUpload, async (req: AuthRequest, res: Response) => {
  if (req.user!.role !== 'SELLER' && req.user!.role !== 'ADMIN') {
    res.status(403).json({ message: 'Only sellers can list items' });
    return;
  }
  const parsed = itemService.createItemSchema.safeParse(
    typeof req.body.data === 'string' ? JSON.parse(req.body.data) : req.body,
  );
  if (!parsed.success) {
    res
      .status(400)
      .json({ message: 'Validation error', errors: parsed.error.flatten().fieldErrors });
    return;
  }

  const checked = checkListingFiles(req.files as Record<string, Express.Multer.File[]> | undefined);
  const media = await saveListingMedia(checked);
  const item = await itemService.createItem(req.user!.userId, parsed.data, media);
  res.status(201).json({ item });
});

// Phase 5E E8.4 (additive): the seller edits their own listing (docs/decisions/listing-edit.md).
router.patch('/:id', authenticate, async (req: AuthRequest, res: Response) => {
  res.json({ item: await itemEdit.editItem(req.params.id, req.user!.userId, req.body) });
});

router.patch('/:id/activate', authenticate, async (req: AuthRequest, res: Response) => {
  const isAdmin = req.user!.role === 'ADMIN';
  const item = await itemService.activateItem(req.params.id, req.user!.userId, isAdmin);
  res.json({ item });
});

router.delete('/:id', authenticate, async (req: AuthRequest, res: Response) => {
  const isAdmin = req.user!.role === 'ADMIN';
  const item = await itemService.removeItem(req.params.id, req.user!.userId, isAdmin);
  res.json({ item });
});

export default router;
