import { z } from 'zod';
import { Prisma, ItemStatus } from '@prisma/client';
import { prisma } from '../config/db';
import { droppedOff } from './collectionService';
import { assertNotOnHold } from './penaltyService';
import { withoutSellerCode } from '../utils/sellerCode';
import { debitWalletInTx } from './walletService';
import { createAuditLog } from '../utils/audit';
import { broadcastToAdmins } from '../ws/broadcaster';
import { generatePersonalCode } from '../utils/codeGenerator';
import { getPlatformFeeRate } from './configService';
import { priceWithFee } from '../utils/money';
import { deactivatedError } from './accountStatusService';
import type { ListingMedia } from './listingMediaService';

/** Phase 5E E11.3: the item columns for a listing's photos and video; imageUrl stays the first photo so every older reader works. */
function mediaColumns(media: ListingMedia) {
  return {
    imageUrl: media.imageUrls[0] ?? null,
    imageUrls: media.imageUrls.length ? media.imageUrls : Prisma.JsonNull,
    videoUrl: media.videoUrl,
  };
}

export function withDisplayPrice<T extends { price: { toNumber(): number } }>(
  item: T,
  feeRate: number,
) {
  // The same sum the order charges (utils/money.ts): shown total = charged total.
  const { serviceFee, totalAmount } = priceWithFee(item.price.toNumber(), feeRate);
  return {
    ...item,
    displayPrice: totalAmount,
    serviceFee,
  };
}

export const createItemSchema = z.object({
  title: z.string().min(3).max(200),
  category: z.string().min(1).max(100),
  condition: z.enum(['NEW', 'LIKE_NEW', 'GOOD', 'FAIR']),
  price: z.number().positive().max(100000),
  description: z.string().min(10).max(2000),
  // Required unless the listing reuses a locker the seller already rents (Phase 5E E2, additive).
  subscriptionPlanId: z.string().cuid().optional(),
  lockerSubscriptionId: z.string().min(1).optional(),
  replaceItemId: z.string().min(1).optional(),
  // Phase 5E E5: how many identical units go in the locker (null/omitted = one, as before).
  stock: z.number().int().min(1).max(999).optional(),
}).superRefine((d, ctx) => {
  if (!d.lockerSubscriptionId && !d.subscriptionPlanId) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['subscriptionPlanId'], message: 'Choose a locker plan or one of your lockers' });
  }
  if (d.replaceItemId && !d.lockerSubscriptionId) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['replaceItemId'], message: 'Replacing needs the locker it is in' });
  }
});

export const updateItemSchema = z.object({
  title: z.string().min(3).max(200).optional(),
  category: z.string().min(1).max(100).optional(),
  condition: z.enum(['NEW', 'LIKE_NEW', 'GOOD', 'FAIR']).optional(),
  price: z.number().positive().max(100000).optional(),
  description: z.string().min(10).max(2000).optional(),
});

export const browseSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
  category: z.string().optional(),
  condition: z.string().optional(),
  minPrice: z.coerce.number().optional(),
  maxPrice: z.coerce.number().optional(),
  search: z.string().optional(),
  sortBy: z.enum(['price_asc', 'price_desc', 'newest']).default('newest'),
});

export async function browseItems(query: z.infer<typeof browseSchema>, userId?: string) {
  const { page, limit, category, condition, minPrice, maxPrice, search, sortBy } = query;
  const skip = (page - 1) * limit;

  // Phase 5E E8.3: a deactivated seller's listings are hidden (owner's policy), not ended: reactivation shows them again.
  const where: Prisma.ItemWhereInput = { status: ItemStatus.ACTIVE, seller: { deactivatedAt: null } };
  if (category) where.category = category;
  if (condition) where.condition = condition;
  if (minPrice !== undefined || maxPrice !== undefined) {
    where.price = {
      ...(minPrice !== undefined ? { gte: minPrice } : {}),
      ...(maxPrice !== undefined ? { lte: maxPrice } : {}),
    };
  }
  if (search) {
    where.OR = [{ title: { contains: search } }, { description: { contains: search } }];
  }

  const orderBy =
    sortBy === 'price_asc'
      ? { price: 'asc' as const }
      : sortBy === 'price_desc'
        ? { price: 'desc' as const }
        : { createdAt: 'desc' as const };

  const [total, raw, feeRate] = await Promise.all([
    prisma.item.count({ where }),
    prisma.item.findMany({
      where,
      orderBy,
      skip,
      take: limit,
      include: {
        seller: { select: { id: true, fullName: true, avatarUrl: true } },
        slot: { select: { slotId: true, status: true } },
        _count: { select: { wishlist: true } },
      },
    }),
    getPlatformFeeRate(),
  ]);

  let savedSet = new Set<string>();
  if (userId) {
    const saved = await prisma.wishlist.findMany({
      where: { userId, itemId: { in: raw.map((i) => i.id) } },
      select: { itemId: true },
    });
    savedSet = new Set(saved.map((s) => s.itemId));
  }

  return {
    total,
    page,
    limit,
    items: raw.map((item) => ({
      ...withDisplayPrice(withoutSellerCode(item), feeRate),
      savedCount: item._count.wishlist,
      isSaved: savedSet.has(item.id),
    })),
  };
}

/**
 * ADDITIVE read-only field, not a contract change.
 *
 * TEMPLATE-LINKS.md's entry for the item-detail route asks for a "verified by AI on
 * placement" trust badge and says explicitly: this "ties directly to the CV verification
 * pipeline ... make this visible to buyers, it's a real differentiator, don't hide the
 * tech." The buyer-facing payload carried no verification signal at all, so the badge had
 * nothing to render from.
 *
 * `verifiedOnPlacement` is derived from data that already exists — a PLACEMENT capture
 * whose classification did NOT fail the quality gate. Nothing is written, no schema
 * changes, no existing field's shape changes, and no new endpoint is added; one boolean is
 * added to an existing response. CLAUDE.md §2 rules out changing API contracts, and this
 * is the narrowest thing that satisfies the phase file's requirement without doing that.
 *
 * It reports the QUALITY GATE outcome, not a similarity score: at placement there is
 * nothing to compare against yet — the pipeline is recording the item's fingerprint, and
 * scoring only happens later, on a return. Claiming more than that to a buyer would be
 * overstating what the system actually did.
 */
export async function getItemById(itemId: string, userId?: string) {
  const [item, feeRate, placementCapture] = await Promise.all([
    prisma.item.findUnique({
      where: { id: itemId },
      include: {
        seller: { select: { id: true, fullName: true, avatarUrl: true, deactivatedAt: true } },
        slot: { select: { slotId: true, status: true } },
        subscriptionPlan: true,
        _count: { select: { wishlist: true } },
      },
    }),
    getPlatformFeeRate(),
    prisma.cameraCapture.findFirst({
      where: { itemId, captureType: 'PLACEMENT' },
      select: { createdAt: true, classificationResult: true },
      orderBy: { createdAt: 'desc' },
    }),
  ]);
  if (!item) throw Object.assign(new Error('Item not found'), { status: 404 });
  // Phase 5E E8.3: hidden while its seller is deactivated (the response keeps its shape: the flag is not sent).
  if (item.seller?.deactivatedAt) throw Object.assign(new Error('Item not found'), { status: 404 });
  delete (item.seller as { deactivatedAt?: Date | null }).deactivatedAt;

  let isSaved = false;
  if (userId) {
    const entry = await prisma.wishlist.findUnique({
      where: { userId_itemId: { userId, itemId } },
    });
    isSaved = !!entry;
  }

  const capture = placementCapture?.classificationResult as
    | { decision?: string; quality_issues?: { passed?: boolean }[] }
    | null
    | undefined;

  // A capture exists AND it cleared the quality gate. RETRY means the image was too blurry
  // or too dark to work with, which is precisely the case where a "verified" badge would
  // be a lie.
  const gatePassed =
    !!placementCapture &&
    capture?.decision !== 'RETRY' &&
    !(capture?.quality_issues ?? []).some((q) => q.passed === false);

  return {
    ...withDisplayPrice(userId === item.sellerId ? item : withoutSellerCode(item), feeRate),
    savedCount: item._count.wishlist,
    isSaved,
    verifiedOnPlacement: gatePassed,
    verifiedAt: gatePassed ? placementCapture!.createdAt : null,
  };
}

export async function createItem(
  sellerId: string,
  data: z.infer<typeof createItemSchema>,
  media: ListingMedia = { imageUrls: [], videoUrl: null },
) {
  // Phase 5E E3 (+ 2026-11-15: an unpaid penalty or an unverified ID too): an account on hold cannot list.
  await assertNotOnHold(sellerId);
  if (data.lockerSubscriptionId) return createInMyLocker(sellerId, data, media);

  const plan = await prisma.lockerSubscriptionPlan.findUnique({
    where: { id: data.subscriptionPlanId! },
  });
  if (!plan) throw Object.assign(new Error('Subscription plan not found'), { status: 404 });

  const planPrice = plan.price.toNumber();
  const subscriptionEndsAt = new Date(Date.now() + plan.durationDays * 24 * 60 * 60 * 1000);

  /*
   * The slot-rental charge and the listing it pays for commit TOGETHER, or not at all.
   *
   * This used to pick a free slot, debit the wallet in its own transaction, and only THEN create
   * the item. Nothing reserved the slot in between, and Item.slotId is unique, so two sellers
   * listing at the same moment could be handed the same slot: the loser's item insert failed
   * (409) AFTER their wallet had already been debited — charged for a slot they never got, with
   * no listing and no refund. Found when a test that had previously skipped started really
   * creating listings in parallel.
   *
   * Now: choose a slot, then debit + insert inside one transaction. If another request wins the
   * slot first, the unique constraint aborts this transaction, the debit rolls back with it, and
   * we simply pick the next free slot. Nothing is ever charged without a listing.
   */
  const MAX_ATTEMPTS = 8; // more than the six lockers plus a seller-code collision or two
  const created = await (async () => {
    for (let attempt = 1; ; attempt++) {
      // A locker someone rents (an ACTIVE subscription) is not free even when it is empty (Phase 5E E2).
      const slot = await prisma.lockerSlot.findFirst({
        where: { status: 'EMPTY', currentItem: null, subscriptions: { none: { status: 'ACTIVE' } } },
      });
      if (!slot) throw Object.assign(new Error('No locker slots available'), { status: 503 });

      // Generate unique seller kiosk code — shown in the app, entered at the kiosk to unlock the slot
      let sellerCode: string;
      let codeTries = 0;
      do {
        sellerCode = generatePersonalCode();
        const exists = await prisma.item.findUnique({ where: { sellerCode } });
        if (!exists) break;
        codeTries++;
      } while (codeTries < 10);

      try {
        const item = await prisma.$transaction(async (tx) => {
          await debitWalletInTx(
            tx,
            sellerId,
            planPrice,
            'SLOT_RENTAL',
            undefined,
            `Slot rental: ${plan.name} (${plan.durationDays}d @ \u20b1${(planPrice / plan.durationDays).toFixed(2)}/day)`,
          );
          // The rental becomes the seller's subscription, so the locker can outlive this listing (Phase 5E E2). Its unique
          // activeSlotId collides like Item.slotId does when another request took the slot: same retry below.
          const subscription = await tx.lockerSubscription.create({
            data: {
              userId: sellerId,
              slotId: slot.slotId,
              planId: plan.id,
              startsAt: new Date(),
              endsAt: subscriptionEndsAt,
              status: 'ACTIVE',
              activeSlotId: slot.slotId,
            },
          });
          const made = await tx.item.create({
            data: {
              title: data.title,
              category: data.category,
              condition: data.condition,
              price: data.price,
              description: data.description,
              ...mediaColumns(media),
              sellerCode: sellerCode!,
              sellerId,
              status: 'DRAFT',
              slotId: slot.slotId,
              subscriptionPlanId: plan.id,
              subscriptionEndsAt,
              lockerSubscriptionId: subscription.id,
              ...(data.stock ? { stock: data.stock } : {}),
            },
            include: {
              seller: { select: { id: true, fullName: true } },
              slot: { select: { slotId: true } },
              subscriptionPlan: true,
            },
          });
          // Rented in this same request: removing this listing ends the rental, as it always freed the locker.
          await tx.lockerSubscription.update({ where: { id: subscription.id }, data: { rentedWithItemId: made.id } });
          return made;
        });

        return { item, slotId: slot.slotId, sellerCode: sellerCode! };
      } catch (err) {
        // Another request took this slot (or, very rarely, drew the same seller code) between our
        // lookup and our insert. The transaction has already rolled back, debit included, so there
        // is nothing to undo: just choose again. Anything else - insufficient balance, a bad plan -
        // is a real error and propagates.
        const lostRace =
          err instanceof Prisma.PrismaClientKnownRequestError &&
          (err.code === 'P2002' || err.code === 'P2034');
        if (lostRace && attempt < MAX_ATTEMPTS) continue;
        throw err;
      }
    }
  })();

  // Everything below runs exactly once, AFTER the commit, outside the retry. If it lived inside the
  // try above, a unique-constraint error from any of it would be mistaken for a lost slot race and
  // trigger a second listing and a second charge.
  const { item } = created;
  await createAuditLog('ORDER', sellerId, item.id, 'ITEM_CREATED', {
    slotId: created.slotId,
    plan: plan.planKey,
    sellerCode: created.sellerCode,
  });
  broadcastToAdmins({ type: 'ITEM_UPDATE', itemId: item.id, status: 'DRAFT' });

  const feeRate = await getPlatformFeeRate();
  return withDisplayPrice(item, feeRate);
}

/**
 * A listing in a locker the seller already rents (Phase 5E E2, docs/decisions/locker-subscriptions.md): no charge; the locker,
 * plan and end date are the subscription's. One kind of item per locker: if the locker holds a listing, the seller must name it
 * in `replaceItemId`, and it leaves the locker (a SOLD one stays SOLD, anything else is REMOVED) unless it is PENDING (an open
 * order: refused). Two listings racing for one locker: Item.slotId is unique, the second gets 409 and is never moved elsewhere.
 */
async function createInMyLocker(sellerId: string, data: z.infer<typeof createItemSchema>, media: ListingMedia) {
  const err = (status: number, message: string) => Object.assign(new Error(message), { status });
  const sub = await prisma.lockerSubscription.findUnique({ where: { id: data.lockerSubscriptionId! } });
  if (!sub) throw err(404, 'Locker rental not found');
  if (sub.userId !== sellerId) throw err(403, 'Access denied');
  if (sub.status !== 'ACTIVE' || sub.endsAt <= new Date()) throw err(409, 'This locker rental has ended: renew it first');

  const occupant = await prisma.item.findUnique({ where: { slotId: sub.slotId } });
  if (occupant) {
    if (!data.replaceItemId || data.replaceItemId !== occupant.id) {
      throw err(409, 'This locker already holds a listing: replace it or choose another locker');
    }
    if (occupant.status === 'PENDING') throw err(409, 'The listing in this locker has an open order');
  } else if (data.replaceItemId) {
    throw err(409, 'That listing is no longer in this locker');
  }

  let sellerCode = generatePersonalCode();
  for (let tries = 0; tries < 10 && (await prisma.item.findUnique({ where: { sellerCode } })); tries++) {
    sellerCode = generatePersonalCode();
  }

  let item;
  try {
    item = await prisma.$transaction(async (tx) => {
      if (occupant) {
        const moved = await tx.item.updateMany({
          where: { id: occupant.id, slotId: sub.slotId, status: { not: 'PENDING' } },
          data: { slotId: null, status: occupant.status === 'SOLD' ? 'SOLD' : 'REMOVED' },
        });
        if (moved.count === 0) throw err(409, 'The listing in this locker changed: try again');
      }
      // Reused for another listing: the locker is the seller's to keep now, whatever happens to either listing.
      await tx.lockerSubscription.update({ where: { id: sub.id }, data: { rentedWithItemId: null } });
      return tx.item.create({
        data: {
          title: data.title,
          category: data.category,
          condition: data.condition,
          price: data.price,
          description: data.description,
          ...mediaColumns(media),
          sellerCode,
          sellerId,
          status: 'DRAFT',
          slotId: sub.slotId,
          subscriptionPlanId: sub.planId,
          subscriptionEndsAt: sub.endsAt,
          lockerSubscriptionId: sub.id,
          ...(data.stock ? { stock: data.stock } : {}),
        },
        include: {
          seller: { select: { id: true, fullName: true } },
          slot: { select: { slotId: true } },
          subscriptionPlan: true,
        },
      });
    });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && (e.code === 'P2002' || e.code === 'P2034')) {
      throw err(409, 'This locker was just taken by another listing');
    }
    throw e;
  }

  await createAuditLog('ORDER', sellerId, item.id, 'ITEM_CREATED', {
    slotId: sub.slotId,
    subscriptionId: sub.id,
    reused: true,
    replaced: occupant?.id ?? null,
  });
  if (occupant) await createAuditLog('ORDER', sellerId, occupant.id, 'ITEM_REPLACED', { by: item.id, slotId: sub.slotId });
  broadcastToAdmins({ type: 'ITEM_UPDATE', itemId: item.id, status: 'DRAFT' });
  return withDisplayPrice(item, await getPlatformFeeRate());
}

/**
 * Validate a seller's kiosk code and return the item + slot info.
 * The caller (route handler) is responsible for triggering the slot unlock via WebSocket.
 * Only works for ACTIVE items — admin must have approved the listing first — and (Phase 5E E11.22) for a listing whose rental
 * ended with the item still inside, awaiting collection: the code opens it so the seller can take the item back.
 */
export async function verifySellerCode(code: string) {
  const item = await prisma.item.findFirst({
    // Owner 2026-12-01: a returned item reported damaged (off sale, still in its locker) opens too, to replace it or take it out.
    where: {
      sellerCode: code,
      OR: [
        { status: 'ACTIVE' },
        { awaitingCollectionSince: { not: null }, slotId: { not: null } },
        { status: 'DRAFT', returnedDamagedAt: { not: null }, slotId: { not: null } },
      ],
    },
    include: {
      seller: { select: { id: true, fullName: true, deactivatedAt: true } },
      slot: { select: { slotId: true, status: true } },
      subscriptionPlan: { select: { name: true, durationDays: true, price: true } },
    },
  });

  // Phase 5E E8.3: a deactivated seller's code opens nothing.
  if (item?.seller.deactivatedAt) throw deactivatedError();
  if (item) delete (item.seller as { deactivatedAt?: Date | null }).deactivatedAt;

  if (!item) {
    throw Object.assign(new Error('Invalid seller code or item not yet approved by admin'), {
      status: 404,
    });
  }
  if (!item.slotId) {
    throw Object.assign(new Error('No locker slot assigned to this item'), { status: 400 });
  }

  await createAuditLog('LOCKER', item.sellerId, item.slotId, 'SELLER_KIOSK_ACCESS', {
    itemId: item.id,
    sellerCode: code,
  });

  return item;
}

export async function activateItem(itemId: string, actorId: string, isAdmin = false) {
  const item = await prisma.item.findUnique({ where: { id: itemId } });
  if (!item) throw Object.assign(new Error('Item not found'), { status: 404 });
  if (!isAdmin && item.sellerId !== actorId)
    throw Object.assign(new Error('Access denied'), { status: 403 });
  if (!isAdmin) await assertNotOnHold(actorId);
  if (item.status !== 'DRAFT')
    throw Object.assign(new Error('Only DRAFT items can be activated'), { status: 400 });

  // Owner 2026-12-01: making a returned (damaged) listing live again means the seller replaced it; the mark is cleared.
  const updated = await prisma.item.update({ where: { id: itemId }, data: { status: 'ACTIVE', activatedAt: new Date(), returnedDamagedAt: null } });
  broadcastToAdmins({ type: 'ITEM_UPDATE', itemId, status: 'ACTIVE' });
  return updated;
}

export async function removeItem(itemId: string, actorId: string, isAdmin: boolean) {
  const item = await prisma.item.findUnique({ where: { id: itemId } });
  if (!item) throw Object.assign(new Error('Item not found'), { status: 404 });
  if (!isAdmin && item.sellerId !== actorId)
    throw Object.assign(new Error('Access denied'), { status: 403 });
  if (item.status === 'PENDING')
    throw Object.assign(new Error('Cannot remove item with pending order'), { status: 400 });

  const updated = await prisma.$transaction(async (tx) => {
    // Phase 5E E11.22: a listing that was dropped off keeps its locker, awaiting collection (the item is still inside; the seller's
    // code opens it to take it back), so the locker is never offered to another seller with it inside. Otherwise it leaves, as before.
    // 2026-12-01: a returned item reported damaged is inside by definition (the buyer put it back at the kiosk), drop-off record
    // or not.
    const inside = !!item.slotId && (!!item.returnedDamagedAt || (item.status === 'ACTIVE' && (await droppedOff(tx, itemId))));
    const removed = await tx.item.update({
      where: { id: itemId },
      data: inside ? { status: 'REMOVED', awaitingCollectionSince: new Date() } : { status: 'REMOVED', slotId: null },
    });
    // Phase 5E E2: a locker rented together with this listing (the old one-step flow) is released with it, exactly as removing
    // a listing always freed its locker. A locker rented on its own, or reused, stays the seller's.
    if (item.lockerSubscriptionId) {
      await tx.lockerSubscription.updateMany({
        where: { id: item.lockerSubscriptionId, rentedWithItemId: itemId, status: 'ACTIVE' },
        data: { status: 'ENDED', endedAt: new Date(), activeSlotId: null },
      });
    }
    return removed;
  });
  await createAuditLog('ORDER', actorId, itemId, 'ITEM_REMOVED', null);
  broadcastToAdmins({ type: 'ITEM_UPDATE', itemId, status: 'REMOVED' });
  return updated;
}

export async function getMyListings(sellerId: string, page = 1, limit = 20) {
  const skip = (page - 1) * limit;
  const [total, items] = await Promise.all([
    prisma.item.count({ where: { sellerId } }),
    prisma.item.findMany({
      where: { sellerId },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
      include: {
        slot: { select: { slotId: true, status: true } },
        subscriptionPlan: { select: { name: true, durationDays: true, price: true } },
        orders: { select: { id: true, status: true }, orderBy: { createdAt: 'desc' }, take: 1 },
      },
    }),
  ]);
  const feeRate = await getPlatformFeeRate();
  return {
    total,
    page,
    limit,
    items: items.map((item) => ({
      ...withDisplayPrice(item, feeRate),
      sellerCode: item.sellerCode,
      subscriptionPlan: item.subscriptionPlan
        ? {
            ...item.subscriptionPlan,
            dailyRate:
              Math.ceil(
                (item.subscriptionPlan.price.toNumber() / item.subscriptionPlan.durationDays) * 100,
              ) / 100,
          }
        : null,
    })),
  };
}

export async function getAllItems(page = 1, limit = 20, status?: string) {
  const where = status ? { status: status as ItemStatus } : {};
  const skip = (page - 1) * limit;
  const [total, items] = await Promise.all([
    prisma.item.count({ where }),
    prisma.item.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
      include: {
        seller: { select: { id: true, fullName: true, email: true } },
        slot: { select: { slotId: true, status: true } },
      },
    }),
  ]);
  const feeRate = await getPlatformFeeRate();
  return { total, page, limit, items: items.map((item) => withDisplayPrice(item, feeRate)) };
}

export async function getSubscriptionPlansWithDailyRate() {
  const plans = await prisma.lockerSubscriptionPlan.findMany({ orderBy: { durationDays: 'asc' } });
  return plans.map((p) => ({
    ...p,
    dailyRate: Math.ceil((p.price.toNumber() / p.durationDays) * 100) / 100,
  }));
}

// --- Summary (Phase 5D, pages/shop-home): real counts for the shop front, additive -------------
// Counts over ACTIVE items, the same rule as browseItems: per category (every category that has
// one) and per price band by base price (lte, as browseItems' maxPrice). Public, nothing private.
export const SUMMARY_PRICE_BANDS = [100, 300, 500, 1000] as const;

export async function itemsSummary() {
  const active = { status: ItemStatus.ACTIVE };
  const [total, byCategory, bands] = await Promise.all([
    prisma.item.count({ where: active }),
    prisma.item.groupBy({ by: ['category'], where: active, _count: { _all: true } }),
    Promise.all(SUMMARY_PRICE_BANDS.map((max) => prisma.item.count({ where: { ...active, price: { lte: max } } }))),
  ]);
  return {
    total,
    categories: byCategory
      .map((c) => ({ name: c.category, count: c._count._all }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)),
    priceBuckets: SUMMARY_PRICE_BANDS.map((max, i) => ({ max, count: bands[i] })),
  };
}
