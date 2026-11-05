import { z } from 'zod';
import { Prisma, ItemStatus } from '@prisma/client';
import { prisma } from '../config/db';
import { withoutSellerCode } from '../utils/sellerCode';
import { debitWalletInTx } from './walletService';
import { createAuditLog } from '../utils/audit';
import { broadcastToAdmins } from '../ws/broadcaster';
import { generatePersonalCode } from '../utils/codeGenerator';
import { getPlatformFeeRate } from './configService';
import { priceWithFee } from '../utils/money';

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
  subscriptionPlanId: z.string().cuid(),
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

  const where: Prisma.ItemWhereInput = { status: ItemStatus.ACTIVE };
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
        seller: { select: { id: true, fullName: true, avatarUrl: true } },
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
  imageUrl?: string,
) {
  const plan = await prisma.lockerSubscriptionPlan.findUnique({
    where: { id: data.subscriptionPlanId },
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
      const slot = await prisma.lockerSlot.findFirst({
        where: { status: 'EMPTY', currentItem: null },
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
          return tx.item.create({
            data: {
              title: data.title,
              category: data.category,
              condition: data.condition,
              price: data.price,
              description: data.description,
              imageUrl,
              sellerCode: sellerCode!,
              sellerId,
              status: 'DRAFT',
              slotId: slot.slotId,
              subscriptionPlanId: data.subscriptionPlanId,
              subscriptionEndsAt,
            },
            include: {
              seller: { select: { id: true, fullName: true } },
              slot: { select: { slotId: true } },
              subscriptionPlan: true,
            },
          });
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
 * Validate a seller's kiosk code and return the item + slot info.
 * The caller (route handler) is responsible for triggering the slot unlock via WebSocket.
 * Only works for ACTIVE items — admin must have approved the listing first.
 */
export async function verifySellerCode(code: string) {
  const item = await prisma.item.findFirst({
    where: { sellerCode: code, status: 'ACTIVE' },
    include: {
      seller: { select: { id: true, fullName: true } },
      slot: { select: { slotId: true, status: true } },
      subscriptionPlan: { select: { name: true, durationDays: true, price: true } },
    },
  });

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
  if (item.status !== 'DRAFT')
    throw Object.assign(new Error('Only DRAFT items can be activated'), { status: 400 });

  const updated = await prisma.item.update({ where: { id: itemId }, data: { status: 'ACTIVE' } });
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

  const updated = await prisma.item.update({
    where: { id: itemId },
    data: { status: 'REMOVED', slotId: null },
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
