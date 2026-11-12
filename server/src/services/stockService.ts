import { prisma } from '../config/db';
import { createAuditLog } from '../utils/audit';
import { priceWithFee } from '../utils/money';
import { broadcastToAdmins } from '../ws/broadcaster';
import { getPlatformFeeRate } from './configService';
import { configAmount, issue } from './penaltyService';
import { notify } from './notificationService';

/**
 * Phase 5E E5.2 (docs/decisions/locker-stock.md): restocking, counting what is really in the locker, and shortfall reports with
 * the locker's openings since the last count, so the seller and an admin can see who took more than they paid for.
 */

const err = (status: number, message: string) => Object.assign(new Error(message), { status });

async function ownStocked(itemId: string, sellerId: string) {
  const item = await prisma.item.findUnique({ where: { id: itemId } });
  if (!item) throw err(404, 'Item not found');
  if (item.sellerId !== sellerId) throw err(403, 'Access denied');
  if (item.stock === null || item.stock === undefined) throw err(409, 'This listing has one unit: it has no stock to manage');
  if (!item.slotId || item.status === 'REMOVED' || item.status === 'SOLD') throw err(409, 'This listing is no longer in a locker');
  return item;
}

/**
 * The seller adds units (put in the locker at the kiosk); a sold-out listing goes back on sale. Phase 5E E8.4 (owner 2026-11-10:
 * "add more stock"): a single-unit listing still for sale (stock null, ACTIVE) becomes stocked with 1 + the units added; a bought
 * single unit (PENDING) cannot, its one unit belongs to the buyer.
 */
export async function restock(itemId: string, sellerId: string, add: number) {
  const single = await prisma.item.findUnique({ where: { id: itemId }, select: { sellerId: true, stock: true, status: true, slotId: true } });
  if (single && single.sellerId === sellerId && single.stock === null && single.status === 'ACTIVE' && single.slotId) {
    // Conditional: a purchase landing at the same moment wins (the listing is then PENDING, not ACTIVE).
    const done = await prisma.item.updateMany({ where: { id: itemId, stock: null, status: 'ACTIVE' }, data: { stock: 1 + add } });
    if (done.count === 0) throw err(409, 'This listing was just bought: its one unit belongs to the buyer');
    await createAuditLog('ORDER', sellerId, itemId, 'STOCK_RESTOCKED', { add, from: 'single' });
    return prisma.item.findUniqueOrThrow({ where: { id: itemId } });
  }
  await ownStocked(itemId, sellerId);
  await prisma.$transaction(async (tx) => {
    await tx.item.update({ where: { id: itemId }, data: { stock: { increment: add } } });
    await tx.item.updateMany({ where: { id: itemId, status: 'PENDING', stock: { gt: 0 } }, data: { status: 'ACTIVE' } });
  });
  await createAuditLog('ORDER', sellerId, itemId, 'STOCK_RESTOCKED', { add });
  return prisma.item.findUniqueOrThrow({ where: { id: itemId } });
}

/** The locker's openings since the item's previous count (or since it was listed). */
async function openingsSince(item: { id: string; slotId: string | null; createdAt: Date }, before?: Date) {
  const last = await prisma.stockCount.findFirst({
    where: { itemId: item.id, ...(before ? { createdAt: { lt: before } } : {}) },
    orderBy: { createdAt: 'desc' },
  });
  return prisma.lockerOpening.findMany({
    where: {
      slotId: item.slotId ?? '',
      unlockedAt: { gte: last?.createdAt ?? item.createdAt, ...(before ? { lte: before } : {}) },
    },
    orderBy: { unlockedAt: 'asc' },
    include: { user: { select: { id: true, fullName: true, email: true } } },
  });
}

/**
 * The seller counts what is in the locker. Fewer than expected opens a report for an admin (OPEN) and the stock becomes what was
 * counted (buyers can only buy what is there); a count at or above the expected stock is recorded only (NONE), and a surplus is
 * added (the seller restocked at the locker).
 */
export async function count(itemId: string, sellerId: string, counted: number, note?: string) {
  const item = await ownStocked(itemId, sellerId);
  const expected = item.stock ?? 0;
  const shortfall = Math.max(0, expected - counted);
  const row = await prisma.$transaction(async (tx) => {
    const c = await tx.stockCount.create({
      data: { itemId, sellerId, expected, counted, shortfall, status: shortfall > 0 ? 'OPEN' : 'NONE', note: note ?? null },
    });
    await tx.item.update({ where: { id: itemId }, data: { stock: counted } });
    if (counted === 0) await tx.item.updateMany({ where: { id: itemId, status: 'ACTIVE' }, data: { status: 'PENDING' } });
    else await tx.item.updateMany({ where: { id: itemId, status: 'PENDING' }, data: { status: 'ACTIVE' } });
    return c;
  });
  await createAuditLog('ORDER', sellerId, itemId, 'STOCK_COUNTED', { expected, counted, shortfall });
  if (shortfall > 0) broadcastToAdmins({ type: 'STOCK_REPORT', countId: row.id, itemId, shortfall });
  return row;
}

/** The seller's view: stock, counts, the open report, the openings since the last count. */
export async function view(itemId: string, sellerId: string) {
  const item = await prisma.item.findUnique({ where: { id: itemId } });
  if (!item) throw err(404, 'Item not found');
  if (item.sellerId !== sellerId) throw err(403, 'Access denied');
  const [counts, openings] = await Promise.all([
    prisma.stockCount.findMany({ where: { itemId }, orderBy: { createdAt: 'desc' }, take: 50 }),
    openingsSince(item),
  ]);
  return {
    stock: item.stock,
    counts,
    openReport: counts.find((c) => c.status === 'OPEN') ?? null,
    openingsSinceLastCount: openings.map((o) => ({ ...o, user: o.user && { fullName: o.user.fullName } })),
  };
}

/** Admin: shortfall reports, each with its item and the openings between the previous count and this one. */
export async function reports(status?: string) {
  const rows = await prisma.stockCount.findMany({
    where: status && ['OPEN', 'RESOLVED'].includes(status) ? { status: status as 'OPEN' } : { status: { in: ['OPEN', 'RESOLVED'] } },
    orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
    take: 100,
  });
  const out = [];
  for (const r of rows) {
    const item = await prisma.item.findUnique({
      where: { id: r.itemId },
      select: { id: true, title: true, slotId: true, price: true, createdAt: true, seller: { select: { id: true, fullName: true, email: true } } },
    });
    const openings = item ? await openingsSince({ id: item.id, slotId: item.slotId, createdAt: item.createdAt }, r.createdAt) : [];
    out.push({ ...r, item, openings });
  }
  return { reports: out };
}

/** Admin resolves a report once; optionally charges the person behind one opening the missing units + the shortfall fee. */
export async function resolve(countId: string, adminId: string, note: string, penaliseOpeningId?: string) {
  const report = await prisma.stockCount.findUnique({ where: { id: countId } });
  if (!report) throw err(404, 'Report not found');
  const claimed = await prisma.stockCount.updateMany({
    where: { id: countId, status: 'OPEN' },
    data: { status: 'RESOLVED', resolvedById: adminId, resolvedAt: new Date(), resolveNote: note },
  });
  if (claimed.count === 0) throw err(409, 'This report is not open');
  let penaltyId: string | null = null;
  if (penaliseOpeningId) {
    const opening = await prisma.lockerOpening.findUnique({ where: { id: penaliseOpeningId } });
    if (!opening?.userId) throw err(400, 'That opening has nobody to charge');
    const item = await prisma.item.findUniqueOrThrow({ where: { id: report.itemId } });
    const unit = priceWithFee(item.price.toNumber(), await getPlatformFeeRate()).totalAmount;
    const amount = Math.min(1000, Math.round((unit * report.shortfall + (await configAmount('penalty_shortfall_fee'))) * 100) / 100);
    const penalty = await issue(adminId, {
      userId: opening.userId,
      kind: 'STOCK_SHORTFALL',
      amount,
      reason: note.length >= 5 ? note : `${report.shortfall} unit(s) of ${item.title} were missing after this opening`,
      itemId: item.id,
      ...(opening.orderId ? { orderId: opening.orderId } : {}),
    });
    penaltyId = penalty.id;
    await prisma.stockCount.update({ where: { id: countId }, data: { penaltyId } });
  }
  await createAuditLog('ADMIN', adminId, countId, 'STOCK_REPORT_RESOLVED', { penaltyId });
  // E11.14: the seller who reported is told the outcome, never who was charged.
  await notify({
    userId: report.sellerId,
    kind: 'STOCK_REPORT_DECIDED',
    title: 'Your stock report was resolved',
    body: `${penaltyId ? `${report.shortfall} missing unit(s) were charged to the person who opened the locker.` : 'Nobody was charged.'} ${note}`.slice(0, 1000),
    href: '/listings',
  });
  return prisma.stockCount.findUniqueOrThrow({ where: { id: countId } });
}
