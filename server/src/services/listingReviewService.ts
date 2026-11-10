import path from 'path';
import { prisma } from '../config/db';
import { env } from '../config/env';
import { createAuditLog } from '../utils/audit';
import { MEDIA_URL_PREFIX } from '../utils/storage';
import { broadcastToAdmins } from '../ws/broadcaster';
import { notify } from './notificationService';
import { photosOf } from './listingMediaService';

/**
 * The admin's listing review (Phase 5E E11.4, owner 2026-11-10: "Admin dont see Evidences Shown"). GET /api/items/admin/:id/review
 * gathers what an admin needs to approve or reject a listing; POST /api/items/admin/:id/reject removes it with a reason the seller
 * reads. Record: docs/decisions/listing-review.md. Never returns the seller code.
 */

const err = (status: number, message: string) => Object.assign(new Error(message), { status });

function captureUrl(imagePath: string): string | null {
  const root = path.resolve(env.MEDIA_DIR);
  const abs = path.resolve(imagePath);
  if (!abs.startsWith(root + path.sep)) return null;
  return `${MEDIA_URL_PREFIX}/${path.relative(root, abs).split(path.sep).join('/')}`;
}

/** Audit metadata keys that hold a locker code: never sent, not even to an admin's screen (ITEM_CREATED stores the seller code). */
const CODE_KEYS = new Set(['sellerCode', 'pickupCode', 'personalCode', 'code']);
function withoutCodes(metadata: unknown): unknown {
  if (!metadata || typeof metadata !== 'object' || Array.isArray(metadata)) return metadata;
  return Object.fromEntries(Object.entries(metadata as Record<string, unknown>).filter(([k]) => !CODE_KEYS.has(k)));
}

const ITEM_ACTIONS = ['ITEM_CREATED', 'ITEM_EDITED', 'ITEM_ACTIVATED', 'ITEM_REMOVED', 'ITEM_REJECTED', 'ITEM_RESTOCKED'];

export async function getListingReview(itemId: string) {
  const item = await prisma.item.findUnique({
    where: { id: itemId },
    include: {
      seller: { select: { id: true, fullName: true, email: true, createdAt: true, isVerified: true, deactivatedAt: true } },
      slot: { select: { slotId: true, status: true } },
      subscriptionPlan: { select: { name: true, durationDays: true, price: true } },
      orders: { select: { id: true, status: true, quantity: true, createdAt: true }, orderBy: { createdAt: 'desc' } },
      _count: { select: { wishlist: true } },
    },
  });
  if (!item) throw err(404, 'Item not found');

  const [dropOff, reviews, byStatus, openPenalties, history] = await Promise.all([
    prisma.cameraCapture.findFirst({ where: { itemId, captureType: 'PLACEMENT' }, orderBy: { createdAt: 'desc' } }),
    prisma.review.aggregate({ where: { sellerId: item.sellerId }, _avg: { rating: true }, _count: true }),
    prisma.item.groupBy({ by: ['status'], where: { sellerId: item.sellerId }, _count: true }),
    prisma.penalty.count({ where: { userId: item.sellerId, status: 'OPEN' } }),
    prisma.auditLog.findMany({ where: { entity: itemId, action: { in: ITEM_ACTIONS } }, orderBy: { createdAt: 'asc' }, take: 50 }),
  ]);

  const { sellerCode: _hidden, extractedFeatures: _features, seller, ...rest } = item;
  return {
    item: { ...rest, imageUrls: photosOf(item), savedCount: item._count.wishlist },
    seller: {
      ...seller,
      rating: reviews._avg.rating,
      reviewCount: reviews._count,
      listings: Object.fromEntries(byStatus.map((g) => [g.status, g._count])),
      openPenalties,
    },
    dropOff: dropOff
      ? { id: dropOff.id, url: captureUrl(dropOff.imagePath), createdAt: dropOff.createdAt, classification: dropOff.classificationResult ?? null }
      : null,
    history: history.map((h) => ({ action: h.action, at: h.createdAt, actorId: h.actor, metadata: withoutCodes(h.metadata) })),
  };
}

/**
 * Reject (remove) a listing with a reason the seller reads. Only DRAFT or ACTIVE: one with an order (PENDING) or already SOLD /
 * REMOVED is refused (409). No money moves (as with the admin's removal); unlike removal, a locker rented together with the listing
 * stays the seller's ACTIVE rental, so they can list a corrected item into it without paying again (docs/decisions/listing-review.md).
 */
export async function rejectListing(itemId: string, adminId: string, reason: string) {
  const text = reason?.trim() ?? '';
  if (text.length < 10 || text.length > 500) throw err(400, 'Give the seller a reason of 10 to 500 characters');
  const item = await prisma.item.findUnique({ where: { id: itemId }, select: { id: true, title: true, status: true, sellerId: true } });
  if (!item) throw err(404, 'Item not found');
  if (item.status !== 'DRAFT' && item.status !== 'ACTIVE') {
    throw err(409, item.status === 'PENDING' ? 'This listing has an open order: it cannot be rejected now' : `This listing is already ${item.status.toLowerCase()}`);
  }
  // Guarded by status so a buyer's order placed at the same moment wins cleanly (0 rows = it changed under us).
  const done = await prisma.item.updateMany({
    where: { id: itemId, status: { in: ['DRAFT', 'ACTIVE'] } },
    data: { status: 'REMOVED', slotId: null, removedReason: text, removedAt: new Date(), removedById: adminId },
  });
  if (done.count === 0) throw err(409, 'This listing changed while you were deciding: reload it');
  await createAuditLog('ORDER', adminId, itemId, 'ITEM_REJECTED', { reason: text, from: item.status });
  await notify({
    userId: item.sellerId,
    kind: 'LISTING_REVIEWED',
    title: `Your listing "${item.title}" was not approved`,
    body: text,
    href: '/listings',
  });
  broadcastToAdmins({ type: 'ITEM_UPDATE', itemId, status: 'REMOVED' });
  return prisma.item.findUniqueOrThrow({ where: { id: itemId }, select: { id: true, status: true, removedReason: true, removedAt: true } });
}
