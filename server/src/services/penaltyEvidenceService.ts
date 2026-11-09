import { prisma } from '../config/db';

/**
 * What a penalty is about (Phase 5E E11.6, owner 2026-11-10: "Admin dont see Evidences Shown"). A penalty carries orderId, itemId
 * and openingId as plain ids; neither the admin page nor the user's page showed them. This looks them up in three queries for a
 * whole page of penalties and attaches `evidence` (additive). The recording itself is for admins and that locker's seller only
 * (docs/decisions/locker-openings-and-recordings.md), so `forAdmin: false` leaves the clip out.
 */

type Ids = { id: string; orderId: string | null; itemId: string | null; openingId: string | null };

export async function attachEvidence<T extends Ids>(rows: T[], forAdmin: boolean) {
  const itemIds = [...new Set(rows.map((r) => r.itemId).filter((x): x is string => !!x))];
  const orderIds = [...new Set(rows.map((r) => r.orderId).filter((x): x is string => !!x))];
  const openingIds = [...new Set(rows.map((r) => r.openingId).filter((x): x is string => !!x))];
  const [items, orders, openings] = await Promise.all([
    itemIds.length ? prisma.item.findMany({ where: { id: { in: itemIds } }, select: { id: true, title: true, imageUrl: true, slotId: true } }) : [],
    orderIds.length ? prisma.order.findMany({ where: { id: { in: orderIds } }, select: { id: true, status: true, slotId: true, createdAt: true } }) : [],
    // A left-open penalty points the other way: the opening keeps penaltyId (openings.ts review), the penalty no openingId.
    prisma.lockerOpening.findMany({
          where: { OR: [{ id: { in: openingIds } }, { penaltyId: { in: rows.map((r) => r.id) } }] },
          select: { id: true, slotId: true, role: true, unlockedAt: true, recordingStatus: true, recordingUrl: true, recordingSeconds: true, penaltyId: true },
        }),
  ]);
  const item = new Map(items.map((i) => [i.id, i]));
  const order = new Map(orders.map((o) => [o.id, o]));
  const opening = new Map(openings.map((o) => [o.id, o]));
  const openingOfPenalty = new Map(openings.filter((o) => o.penaltyId).map((o) => [o.penaltyId as string, o]));
  return rows.map((r) => {
    const op = (r.openingId ? opening.get(r.openingId) : undefined) ?? openingOfPenalty.get(r.id) ?? null;
    return {
      ...r,
      evidence: {
        item: r.itemId ? item.get(r.itemId) ?? null : null,
        order: r.orderId ? order.get(r.orderId) ?? null : null,
        opening: op
          ? forAdmin
            ? { id: op.id, slotId: op.slotId, role: op.role, unlockedAt: op.unlockedAt, recordingStatus: op.recordingStatus, recordingUrl: op.recordingUrl, recordingSeconds: op.recordingSeconds }
            : { id: op.id, slotId: op.slotId, role: op.role, unlockedAt: op.unlockedAt, recorded: op.recordingStatus === 'DONE' }
          : null,
      },
    };
  });
}
