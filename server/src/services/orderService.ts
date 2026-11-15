import { z } from 'zod';
import { OrderStatus, Prisma } from '@prisma/client';
import { prisma } from '../config/db';
import { generatePersonalCode } from '../utils/codeGenerator';
import { createAuditLog } from '../utils/audit';
import { debitWalletInTx, creditWallet, creditWalletInTx } from './walletService';
import { broadcastToAdmins } from '../ws/broadcaster';
import { getPlatformFeeRate } from './configService';
import { priceWithFee } from '../utils/money';

/**
 * Phase 5E E1.4 (docs/decisions/return-deadline.md): the order lists add `refund.returnDeadline`, when the item must be back in
 * its locker (requestedAt + the return window), so the shop can say it. Additive: an optional field on the existing refund.
 * Read here directly rather than from refundService, which imports this file.
 */
async function returnWindowHours(): Promise<number> {
  const row = await prisma.platformConfig.findUnique({ where: { key: 'return_window_hours' } });
  const h = parseFloat(row?.value ?? '24');
  return isNaN(h) ? 24 : Math.max(1, Math.min(168, h));
}

function withReturnDeadline<T extends { refund?: { requestedAt: Date } | null }>(order: T, windowHours: number): T {
  if (!order.refund) return order;
  return {
    ...order,
    refund: { ...order.refund, returnDeadline: new Date(order.refund.requestedAt.getTime() + windowHours * 3600_000) },
  };
}
import { withoutPersonalCode } from '../utils/personalCode';
import { notify } from './notificationService';
import { withoutSellerCode } from '../utils/sellerCode';
import { assertNotOnHold } from './penaltyService';
import { deactivatedError } from './accountStatusService';

export const createOrderSchema = z.object({
  itemId: z.string().cuid(),
  // Phase 5E E5 (docs/decisions/locker-stock.md): units to buy from a stocked listing; omitted = one.
  quantity: z.number().int().min(1).max(99).optional(),
});

// Phase 5E E11.15 (docs/decisions/pickup-clock-and-collection.md): a purchase waits 48 h at its locker; once picked up, the buyer
// has 24 h to report a problem before the sale completes and the seller is paid.
export const PICKUP_WINDOW_HOURS = 48;
export const INSPECTION_HOURS = 24;
const HOUR = 60 * 60 * 1000;
/** Openings that mean the buyer opened the locker for this order: the kiosk code (BUYER) or the ESP keypad (KEYPAD). */
const PICKUP_ROLES = ['BUYER', 'KEYPAD'] as const;

export async function createOrder(buyerId: string, data: z.infer<typeof createOrderSchema>) {
  // Phase 5E E3 (+ 2026-11-15: an unpaid penalty or an unverified ID too): an account on hold cannot buy (docs/decisions/penalties-and-manual-payments.md).
  await assertNotOnHold(buyerId);
  const item = await prisma.item.findUnique({
    where: { id: data.itemId },
    include: { seller: { select: { id: true, deactivatedAt: true } } },
  });
  if (!item) throw Object.assign(new Error('Item not found'), { status: 404 });
  // Phase 5E E8.3: a deactivated seller's listing is hidden, so it cannot be bought (same answer as a listing not on sale).
  if (item.status !== 'ACTIVE' || item.seller.deactivatedAt)
    throw Object.assign(new Error('Item is not available'), { status: 400 });
  if (item.sellerId === buyerId)
    throw Object.assign(new Error('Cannot buy your own item'), { status: 400 });
  if (!item.slotId)
    throw Object.assign(new Error('Item has no locker slot assigned'), { status: 400 });

  const quantity = data.quantity ?? 1;
  const stocked = item.stock !== null && item.stock !== undefined;
  if (!stocked && quantity > 1) throw Object.assign(new Error('This listing has one unit'), { status: 400 });

  const feeRate = await getPlatformFeeRate();
  // What the buyer pays: the item's price plus the fee, exactly the displayPrice they were shown, times the units bought.
  const unit = priceWithFee(item.price.toNumber(), feeRate);
  const round2 = (n: number) => Math.round(n * 100) / 100;
  const basePrice = round2(unit.basePrice * quantity);
  const serviceFee = round2(unit.serviceFee * quantity);
  const totalAmount = round2(unit.totalAmount * quantity);
  const holdEndsAt = new Date(Date.now() + PICKUP_WINDOW_HOURS * HOUR);

  let personalCode: string;
  let attempts = 0;
  do {
    personalCode = generatePersonalCode();
    const exists = await prisma.order.findUnique({ where: { personalCode } });
    if (!exists) break;
    attempts++;
  } while (attempts < 10);

  // Claim the item, charge the buyer and create the order in ONE transaction (fixed
  // 2026-10-29). The debit used to run on its own before this, so a failure afterwards
  // (e.g. a code collision on create) left the buyer charged with no order, and two buyers
  // tapping the same item at once both passed the ACTIVE check above and were both
  // charged for it (Order.itemId is not unique). Now the item is claimed only if it is
  // still ACTIVE, and if anything fails nothing is charged.
  const order = await prisma.$transaction(async (tx) => {
    if (stocked) {
      // Phase 5E E5: take the units only if that many are left (two buyers for the last unit cannot both win).
      const taken = await tx.item.updateMany({
        where: { id: item.id, status: 'ACTIVE', stock: { gte: quantity } },
        data: { stock: { decrement: quantity } },
      });
      if (taken.count === 0) {
        throw Object.assign(new Error('Not that many are left'), { status: 409 });
      }
      await tx.item.updateMany({ where: { id: item.id, stock: 0 }, data: { status: 'PENDING' } });
    } else {
      const claimed = await tx.item.updateMany({
        where: { id: item.id, status: 'ACTIVE' },
        data: { status: 'PENDING' },
      });
      if (claimed.count === 0) {
        throw Object.assign(new Error('Someone else just bought this item'), { status: 409 });
      }
    }
    const created = await tx.order.create({
      data: {
        itemId: item.id,
        buyerId,
        sellerId: item.sellerId,
        amount: totalAmount, // total charged to buyer (base + service fee)
        slotId: item.slotId!,
        personalCode: personalCode!,
        holdEndsAt,
        status: 'HELD',
        ...(stocked ? { quantity } : {}),
      },
      include: {
        item: { select: { id: true, title: true, slotId: true } },
        buyer: { select: { id: true, fullName: true } },
        seller: { select: { id: true, fullName: true } },
      },
    });
    // Buyer pays base price + 5% service fee. After the order exists so the ledger row points at it (2026-11-11, money-returns
    // audit: the PURCHASE row was the one debit with no referenceId); still the same transaction, so a refused debit (not enough
    // in the wallet) rolls the order and the claimed item back.
    await debitWalletInTx(
      tx,
      buyerId,
      totalAmount,
      'PURCHASE',
      created.id,
      `Purchase: ${quantity > 1 ? `${quantity} x ` : ''}${item.title} (incl. ₱${serviceFee} service fee)`,
    );
    return created;
  });

  await prisma.orderEvent.create({
    data: {
      orderId: order.id,
      event: 'ORDER_CREATED',
      actor: buyerId,
      // basePrice is what the seller is paid (saleSplit): price x quantity for a stocked listing.
      metadata: { basePrice, serviceFee, totalAmount, ...(stocked ? { unitPrice: unit.basePrice, quantity } : {}) },
    },
  });

  await createAuditLog('ORDER', buyerId, order.id, 'ORDER_CREATED', {
    itemId: item.id,
    basePrice,
    serviceFee,
    totalAmount,
  });
  broadcastToAdmins({ type: 'ORDER_UPDATE', orderId: order.id, status: 'HELD' });

  return { ...order, serviceFee, basePrice };
}

/**
 * What a sale pays out: the seller gets the item's price as it stood when the buyer paid (the
 * ORDER_CREATED event's basePrice; for orders from before that was recorded, the item's price,
 * which no route changes once an order holds the item), and the platform keeps the rest of
 * what the buyer paid. Fixed 2026-10-31: this was totalAmount / (1 + the fee rate at
 * completion), so an admin changing the fee between a purchase and its pickup paid the seller
 * a different price than the one they listed (docs/decisions/sale-payout-at-purchase-price.md).
 */
export async function saleSplit(order: { id: string; amount: Prisma.Decimal; item: { price: Prisma.Decimal } }) {
  const total = order.amount.toNumber();
  const created = await prisma.orderEvent.findFirst({
    where: { orderId: order.id, event: 'ORDER_CREATED' },
    select: { metadata: true },
  });
  const recorded = Number((created?.metadata as { basePrice?: unknown } | null)?.basePrice);
  const base = Number.isFinite(recorded) && recorded > 0 ? recorded : order.item.price.toNumber();
  const sellerPayout = Math.min(base, total);
  const platformCommission = Math.round((total - sellerPayout) * 100) / 100;
  return { sellerPayout, platformCommission };
}

type Tx = Parameters<Parameters<typeof prisma.$transaction>[0]>[0];
type SettleBy = { event: string; description: (title: string) => string; source?: string };

/**
 * The settlement itself, inside a caller's transaction (2026-11-11): claim the order (conditional, so it settles once), mark the
 * item SOLD when nothing is left, pay the seller, record the commission and the order's event. completeOrder runs it alone; a
 * denied refund runs it in the same transaction as the refund's decision (refundService.processRefund).
 */
export async function settleSaleInTx(
  tx: Tx,
  order: { id: string; itemId: string; sellerId: string; item: { title: string; stock: number | null } },
  actorId: string,
  from: OrderStatus[],
  settledBy: SettleBy,
  split: { sellerPayout: number; platformCommission: number },
) {
  const orderId = order.id;
  const claimed = await tx.order.updateMany({ where: { id: orderId, status: { in: from } }, data: { status: 'COMPLETED' } });
  if (claimed.count === 0) throw Object.assign(new Error('Order cannot be completed'), { status: 400 });

  // Phase 5E E5: a stocked listing is SOLD only once nothing is left and no other order on it is still open.
  const stocked = order.item.stock !== null && order.item.stock !== undefined;
  const others = stocked
    ? await tx.order.count({ where: { itemId: order.itemId, id: { not: orderId }, status: { in: ['HELD', 'REFUND_REQUESTED'] } } })
    : 0;
  const left = stocked ? (await tx.item.findUnique({ where: { id: order.itemId }, select: { stock: true } }))?.stock ?? 0 : 0;
  if (others === 0 && left === 0) await tx.item.update({ where: { id: order.itemId }, data: { status: 'SOLD' } });

  // 2026-11-11 (money-returns audit): the payout, the commission row and the order's event commit WITH the claim. They were
  // separate writes after it, so a failure in between left the order COMPLETED and the seller never paid (nothing retries a
  // COMPLETED order).
  await creditWalletInTx(tx, order.sellerId, split.sellerPayout, 'SELLER_PAYOUT', orderId, settledBy.description(order.item.title));
  await tx.walletTransaction.create({
    data: { userId: order.sellerId, type: 'COMMISSION', amount: split.platformCommission, referenceId: orderId, description: 'Platform commission' },
  });
  await tx.orderEvent.create({ data: { orderId, event: settledBy.event, actor: actorId } });
}


/**
 * Settles a sale: order COMPLETED, item SOLD, the seller paid and the commission recorded.
 * `from` is the statuses it may settle from: HELD for the admin's "complete", and
 * REFUND_REQUESTED when an admin denies a refund (the sale stands, so the seller is paid the
 * same way; refundService.processRefund). The order is claimed with a conditional update, so
 * two concurrent calls (a double click, two admins) settle it once (fixed 2026-10-31).
 * The hold-release cron settles through here too (`settledBy`), so it claims, pays and
 * records the commission exactly as an admin's completion does.
 */
export async function completeOrder(
  orderId: string,
  actorId: string,
  from: OrderStatus[] = ['HELD'],
  settledBy: { event: string; description: (title: string) => string; source?: string } = {
    event: 'ORDER_COMPLETED',
    description: (title) => `Sale: ${title}`,
  },
) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { item: true },
  });
  if (!order) throw Object.assign(new Error('Order not found'), { status: 404 });
  if (!from.includes(order.status))
    throw Object.assign(new Error('Order cannot be completed'), { status: 400 });

  const split = await saleSplit(order);
  await prisma.$transaction((tx) => settleSaleInTx(tx, order, actorId, from, settledBy, split));

  await createAuditLog('ORDER', actorId, orderId, 'ORDER_COMPLETED', null);
  broadcastToAdmins({
    type: 'ORDER_UPDATE',
    orderId,
    status: 'COMPLETED',
    ...(settledBy.source ? { source: settledBy.source } : {}),
  });

  return prisma.order.findUnique({
    where: { id: orderId },
    include: {
      item: { select: { id: true, title: true, imageUrl: true } },
      buyer: { select: { id: true, fullName: true } },
      seller: { select: { id: true, fullName: true } },
    },
  });
}

/**
 * Phase 5E E11.19 (owner 2026-11-11: "buyer cancel should be free and return money also"). The buyer cancels an order waiting for
 * pickup, as long as its locker was never opened for them: everything they paid comes back to their wallet (one REFUND ledger
 * row), the unit goes back on sale, the order is CANCELLED with its own timeline event, all in one transaction. The pickup code
 * stops working (verifyPersonalCode matches HELD only). Once the locker was opened for the buyer, the refund process applies.
 * docs/decisions/money-returns-audit.md.
 */
export async function cancelByBuyer(orderId: string, buyerId: string) {
  const order = await prisma.order.findUnique({ where: { id: orderId }, select: { buyerId: true, status: true } });
  if (!order) throw Object.assign(new Error('Order not found'), { status: 404 });
  if (order.buyerId !== buyerId) throw Object.assign(new Error('Access denied'), { status: 403 });
  if (order.status !== 'HELD') throw Object.assign(new Error('Only an order waiting for pickup can be cancelled'), { status: 409 });
  return cancelHeldOrder(orderId, buyerId, 'BUYER');
}

/**
 * Cancels a HELD order that was never picked up and pays the buyer back in full, in one transaction: the buyer's own cancel
 * (E11.19) and the pickup deadline passing (E11.15, by SYSTEM, reason NOT_COLLECTED). Refused once the locker was opened for the
 * buyer (a BUYER or KEYPAD opening that was delivered).
 */
async function cancelHeldOrder(orderId: string, actor: string, by: 'BUYER' | 'SYSTEM') {
  const order = await prisma.order.findUnique({ where: { id: orderId }, include: { item: true } });
  if (!order) throw Object.assign(new Error('Order not found'), { status: 404 });
  const amount = order.amount.toNumber();
  const reason = by === 'BUYER' ? 'BUYER_CANCELLED' : 'NOT_COLLECTED';

  await prisma.$transaction(async (tx) => {
    const opened = await tx.lockerOpening.count({ where: { orderId, role: { in: [...PICKUP_ROLES] }, delivered: true } });
    if (opened > 0) {
      throw Object.assign(new Error('The locker was already opened for this order: ask for a refund instead'), { status: 409 });
    }
    // Conditional claim: a pickup, an admin completion or the hold release landing at the same moment wins, and nothing moves.
    const claimed = await tx.order.updateMany({ where: { id: orderId, status: 'HELD', pickedUpAt: null }, data: { status: 'CANCELLED' } });
    if (claimed.count === 0) throw Object.assign(new Error('Only an order waiting for pickup can be cancelled'), { status: 409 });
    const why = by === 'BUYER' ? 'Cancelled before pickup' : 'Not picked up in time';
    await creditWalletInTx(tx, order.buyerId, amount, 'REFUND', orderId, `${why}: ${order.item.title}`);
    const stocked = order.item.stock !== null && order.item.stock !== undefined;
    await tx.item.updateMany({
      where: { id: order.itemId, status: { in: ['PENDING', 'ACTIVE'] } },
      data: { status: 'ACTIVE', ...(stocked ? { stock: { increment: order.quantity ?? 1 } } : {}) },
    });
    await tx.orderEvent.create({ data: { orderId, event: 'ORDER_CANCELLED', actor, metadata: { refunded: amount, by, reason } } });
  });

  await createAuditLog('ORDER', actor, orderId, 'ORDER_CANCELLED', { refunded: amount, itemId: order.itemId, by, reason });
  broadcastToAdmins({ type: 'ORDER_UPDATE', orderId, status: 'CANCELLED' });
  return {
    order: withoutPersonalCode(await prisma.order.findUniqueOrThrow({ where: { id: orderId } })),
    refunded: amount,
    item: order.item,
    sellerId: order.sellerId,
    buyerId: order.buyerId,
  };
}

/**
 * Phase 5E E11.15: the first delivered pickup opening. The order counts as picked up from now, and its hold ends at the end of the
 * inspection window (pickedUpAt + 24 h) instead of the pickup deadline. Once only (conditional update). True when this call
 * recorded it.
 */
export async function markPickedUp(orderId: string, at: Date = new Date()) {
  const done = await prisma.order.updateMany({
    where: { id: orderId, status: 'HELD', pickedUpAt: null },
    data: { pickedUpAt: at, holdEndsAt: new Date(at.getTime() + INSPECTION_HOURS * HOUR) },
  });
  if (done.count === 0) return false;
  await prisma.orderEvent.create({ data: { orderId, event: 'PICKED_UP', actor: 'KIOSK' } });
  return true;
}

/** Phase 5E E11.15: the buyer says all is well ("All good"): the sale completes now instead of at the end of the window. */
export async function confirmByBuyer(orderId: string, buyerId: string) {
  const order = await prisma.order.findUnique({ where: { id: orderId }, select: { buyerId: true, status: true, pickedUpAt: true } });
  if (!order) throw Object.assign(new Error('Order not found'), { status: 404 });
  if (order.buyerId !== buyerId) throw Object.assign(new Error('Access denied'), { status: 403 });
  if (order.status !== 'HELD' || !order.pickedUpAt) {
    throw Object.assign(new Error('Only an order you have picked up and not yet settled can be confirmed'), { status: 409 });
  }
  return completeOrder(orderId, buyerId, ['HELD'], { event: 'BUYER_CONFIRMED', description: (t) => `Sale: ${t}` });
}

/**
 * Phase 5E E11.15: one reminder each, 24 h and 2 h before the pickup deadline, for a purchase still waiting at its locker
 * (deduplicated by the order's PICKUP_REMINDER_24H / _2H event). Returns how many were sent.
 */
export async function sendPickupReminders(now: Date = new Date()) {
  let sent = 0;
  const windows: [number, string][] = [[24, 'PICKUP_REMINDER_24H'], [2, 'PICKUP_REMINDER_2H']];
  for (const [hours, event] of windows) {
    const due = await prisma.order.findMany({
      where: {
        status: 'HELD',
        pickedUpAt: null,
        holdEndsAt: { gt: now, lte: new Date(now.getTime() + hours * HOUR) },
        events: { none: { event } },
      },
      include: { item: { select: { title: true } } },
    });
    for (const o of due) {
      // The event first: a second pass finds it and does not remind twice.
      await prisma.orderEvent.create({ data: { orderId: o.id, event, actor: 'SYSTEM' } });
      const by = o.holdEndsAt.toLocaleString('en-PH', { timeZone: 'Asia/Manila', weekday: 'short', hour: 'numeric', minute: '2-digit' });
      await notify({
        userId: o.buyerId,
        kind: 'PICKUP_REMINDER',
        title: hours === 24 ? 'Your order is waiting at its locker' : 'Last call: pick up your order',
        body: `${o.item.title} is in locker ${o.slotId}. Pick it up by ${by}, or the order is cancelled and refunded.`,
        href: '/history',
      });
      sent++;
    }
  }
  return sent;
}

export async function getOrdersByBuyer(buyerId: string, page = 1, limit = 20) {
  const skip = (page - 1) * limit;
  const [total, orders] = await Promise.all([
    prisma.order.count({ where: { buyerId } }),
    prisma.order.findMany({
      where: { buyerId },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
      include: {
        item: { select: { id: true, title: true, imageUrl: true, category: true } },
        seller: { select: { id: true, fullName: true, avatarUrl: true } },
        refund: { include: { evidence: { orderBy: { createdAt: 'asc' }, select: { id: true, kind: true, url: true, mimeType: true, createdAt: true } } } }, // E11.1: + the buyer's photos/videos
        review: { select: { id: true, rating: true, comment: true, createdAt: true } },
        events: { orderBy: { createdAt: 'asc' } },
      },
    }),
  ]);
  const windowHours = await returnWindowHours();
  return { total, page, limit, orders: orders.map((o) => withReturnDeadline(o, windowHours)) };
}

export async function getOrdersBySeller(sellerId: string, page = 1, limit = 20) {
  const skip = (page - 1) * limit;
  const [total, orders] = await Promise.all([
    prisma.order.count({ where: { sellerId } }),
    prisma.order.findMany({
      where: { sellerId },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
      include: {
        // price and category added 2026-11-06 (additive): the seller's Orders page shows what the sale pays them
        // (saleSplit: the recorded basePrice, else this price) and the category placeholder.
        item: { select: { id: true, title: true, imageUrl: true, price: true, category: true } },
        buyer: { select: { id: true, fullName: true, avatarUrl: true } },
        refund: { include: { evidence: { orderBy: { createdAt: 'asc' }, select: { id: true, kind: true, url: true, mimeType: true, createdAt: true } } } }, // E11.1: + the buyer's photos/videos
        events: { orderBy: { createdAt: 'asc' } },
      },
    }),
  ]);
  // The pickup code is the buyer's: a seller holding it could open the locker (utils/personalCode.ts).
  const windowHours = await returnWindowHours();
  return { total, page, limit, orders: orders.map((o) => withReturnDeadline(withoutPersonalCode(o), windowHours)) };
}

export async function getOrderById(orderId: string, userId: string) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      item: true,
      buyer: { select: { id: true, fullName: true, email: true } },
      seller: { select: { id: true, fullName: true, email: true } },
      refund: { include: { evidence: { orderBy: { createdAt: 'asc' }, select: { id: true, kind: true, url: true, mimeType: true, createdAt: true } } } }, // E11.1: + the buyer's photos/videos
      events: { orderBy: { createdAt: 'asc' } },
    },
  });
  if (!order) throw Object.assign(new Error('Order not found'), { status: 404 });
  if (order.buyerId !== userId && order.sellerId !== userId) {
    throw Object.assign(new Error('Access denied'), { status: 403 });
  }
  // A refund puts the item back to ACTIVE, so the buyer must never see its sellerCode; the
  // seller never sees the buyer's pickup code (utils/personalCode.ts).
  return userId === order.sellerId ? withoutPersonalCode(order) : { ...order, item: withoutSellerCode(order.item) };
}

export interface AdminOrderFilters {
  status?: OrderStatus;
  /** Phase 5E E11.7a (additive): matches the buyer's or seller's name or email, the item's title, or the order id. */
  q?: string;
  /** Orders created on or after `from` and before `to` (the API rounds nothing: the client sends day bounds). */
  from?: Date;
  to?: Date;
}

/**
 * Admin order list. Phase 5E E11.7a (admin /orders) added the search and date filters and `counts` (every status under the
 * same search and dates, so the page's status filter can show how many each holds); the response keeps every field it had.
 */
export async function getAllOrders(page = 1, limit = 20, filters: AdminOrderFilters = {}) {
  const q = filters.q?.trim();
  const base: Prisma.OrderWhereInput = {
    ...(filters.from || filters.to ? { createdAt: { ...(filters.from ? { gte: filters.from } : {}), ...(filters.to ? { lt: filters.to } : {}) } } : {}),
    ...(q
      ? {
          OR: [
            { id: { endsWith: q } },
            { item: { title: { contains: q } } },
            { buyer: { fullName: { contains: q } } },
            { buyer: { email: { contains: q } } },
            { seller: { fullName: { contains: q } } },
            { seller: { email: { contains: q } } },
          ],
        }
      : {}),
  };
  const where: Prisma.OrderWhereInput = filters.status ? { ...base, status: filters.status } : base;
  const skip = (page - 1) * limit;
  const [total, orders, grouped] = await Promise.all([
    prisma.order.count({ where }),
    prisma.order.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
      include: {
        item: { select: { id: true, title: true, imageUrl: true } },
        buyer: { select: { id: true, fullName: true, email: true } },
        seller: { select: { id: true, fullName: true, email: true } },
      },
    }),
    prisma.order.groupBy({ by: ['status'], where: base, _count: { _all: true } }),
  ]);
  const counts = Object.fromEntries(Object.values(OrderStatus).map((st) => [st, 0])) as Record<OrderStatus, number>;
  for (const g of grouped) counts[g.status] = g._count._all;
  return { total, page, limit, orders, counts };
}

/**
 * Kiosk pickup/return: buyer enters their 6-char personalCode on the touchscreen.
 * No physical keypad exists on the ESP32 yet (PERSONAL_CODE_ENTERED in the firmware
 * protocol is reserved for one — esp32/unithrift_kiosk/src/main.cpp calls it "future:
 * keypad") so the kiosk browser app IS the code-entry surface for now, mirroring
 * itemService.verifySellerCode's "the code is the credential" pattern for sellers.
 * Matches HELD (first pickup) and REFUND_REQUESTED (bringing the item back for a
 * return) — the same physical locker, entered with the same code either time.
 */
export async function verifyPersonalCode(code: string) {
  const order = await prisma.order.findFirst({
    where: { personalCode: code, status: { in: ['HELD', 'REFUND_REQUESTED'] } },
    include: {
      item: { select: { id: true, title: true, imageUrl: true } },
      buyer: { select: { id: true, fullName: true, deactivatedAt: true } },
      seller: { select: { id: true, fullName: true } },
    },
  });

  // Phase 5E E8.3: a deactivated buyer's code stops working (their hold or return runs out as usual); a deactivated seller's
  // buyer still collects.
  if (order?.buyer.deactivatedAt) throw deactivatedError();
  if (order) delete (order.buyer as { deactivatedAt?: Date | null }).deactivatedAt;

  if (!order) {
    throw Object.assign(new Error('Invalid code or nothing to unlock right now'), {
      status: 404,
    });
  }

  await createAuditLog('LOCKER', order.buyerId, order.slotId, 'BUYER_KIOSK_ACCESS', {
    orderId: order.id,
    personalCode: code,
    context: order.status === 'REFUND_REQUESTED' ? 'RETURN' : 'PICKUP',
  });

  return order;
}

export async function releaseExpiredHolds() {
  const now = new Date();
  const expired = await prisma.order.findMany({
    where: { status: 'HELD', holdEndsAt: { lt: now } },
    include: { item: true },
  });
  // Each expired hold settles through completeOrder (fixed 2026-10-31): it used to update the
  // order unconditionally (an admin completing it at the same moment paid the seller twice),
  // paid from the fee rate of the moment, and wrote no COMMISSION row, so /money's books
  // check lost every auto-released sale's commission. A hold someone else settled first is
  // skipped, not counted.
  // Phase 5E E11.15: only a PICKED-UP order completes (its inspection window ended). One never picked up by its deadline is
  // cancelled and the buyer paid back in full, like a locker parcel returned to its sender.
  let released = 0;
  for (const order of expired) {
    try {
      if (order.pickedUpAt) {
        await completeOrder(order.id, 'SYSTEM', ['HELD'], {
          event: 'HOLD_EXPIRED_AUTO_COMPLETE',
          description: (title) => `Auto-release: ${title}`,
          source: 'CRON',
        });
      } else {
        const r = await cancelHeldOrder(order.id, 'SYSTEM', 'SYSTEM');
        await notify({ userId: r.buyerId, kind: 'ORDER_CANCELLED', title: 'Your order was cancelled: not picked up in time',
          body: `₱${r.refunded.toFixed(2)} for ${r.item.title} is back in your wallet.`, href: '/history' });
        await notify({ userId: r.sellerId, kind: 'ORDER_CANCELLED', title: 'A buyer did not pick up',
          body: `${r.item.title} is back on sale in its locker. Nothing was paid out for this order.`, href: '/listings' });
      }
      released++;
    } catch (err) {
      const status = (err as { status?: number }).status;
      // 400/409: someone else settled it first (an admin, the buyer, another pass): skipped. Anything else (a dropped DB
      // connection, an expired transaction) is logged and the pass goes on with the other orders; this one is retried on the
      // next pass, since its conditional claim never committed (session 19: one such error used to abort the whole batch).
      if (status !== 400 && status !== 409) console.error(`[cron] hold release: order ${order.id} not settled this pass`, err);
    }
  }
  return released;
}
