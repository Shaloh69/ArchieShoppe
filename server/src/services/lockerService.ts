import { LockerStatus } from '@prisma/client';
import { prisma } from '../config/db';
import { withoutSellerCode } from '../utils/sellerCode';
import { createAuditLog } from '../utils/audit';
import { broadcastToAdmins } from '../ws/broadcaster';

/**
 * Security fix, 2026-11-06: GET /api/lockers and /api/lockers/:slotId are public, and both
 * returned the slot's current item with its sellerCode (which opens that locker through
 * POST /api/items/verify-seller-code) and the list its seller's email. No client reads either
 * from these routes; the seller gets the code from their own listings, as since 2026-10-26.
 */
function publicSlot<T extends { currentItem: ({ sellerCode?: unknown } & Record<string, unknown>) | null }>(slot: T) {
  return { ...slot, currentItem: slot.currentItem ? withoutSellerCode(slot.currentItem) : null };
}

export async function getAllSlots() {
  const slots = await prisma.lockerSlot.findMany({
    orderBy: { slotId: 'asc' },
    include: {
      currentItem: {
        include: { seller: { select: { id: true, fullName: true } } },
      },
      // Rented but not yet filled: status stays EMPTY until an item is dropped in, yet the slot is not free for a new
      // listing. Only a yes/no goes out (who rents it stays private).
      subscriptions: { where: { status: 'ACTIVE' }, select: { id: true }, take: 1 },
    },
  });
  return slots.map(({ subscriptions, ...slot }) => ({ ...publicSlot(slot), rented: subscriptions.length > 0 }));
}

export async function getSlot(slotId: string) {
  const slot = await prisma.lockerSlot.findUnique({
    where: { slotId },
    include: {
      currentItem: { include: { seller: { select: { id: true, fullName: true } } } },
      events: { orderBy: { createdAt: 'desc' }, take: 20 },
    },
  });
  if (!slot) throw Object.assign(new Error('Locker slot not found'), { status: 404 });
  return publicSlot(slot);
}

export async function updateSlotStatus(
  slotId: string,
  status: string,
  source: 'ESP32' | 'ADMIN' | 'SYSTEM',
  actorId: string,
  metadata?: Record<string, unknown>,
) {
  const slot = await prisma.lockerSlot.update({
    where: { slotId },
    data: { status: status as LockerStatus, lastEvent: new Date().toISOString() },
  });

  await prisma.lockerEvent.create({
    data: { slotId, eventType: status, source, metadata: (metadata as object) ?? undefined },
  });

  await createAuditLog('LOCKER', actorId, slotId, `STATUS_${status}`, metadata ?? null);

  broadcastToAdmins({ type: 'LOCKER_UPDATE', slotId, status, source, metadata });

  return slot;
}

export async function getSubscriptionPlans() {
  return prisma.lockerSubscriptionPlan.findMany({ orderBy: { durationDays: 'asc' } });
}

export async function getLockerEvents(slotId: string, limit = 50) {
  return prisma.lockerEvent.findMany({
    where: { slotId },
    orderBy: { createdAt: 'desc' },
    take: limit,
  });
}

// Phase 4 §4.4: which physical ESP32 governs a given slot, from the kiosk device
// registry rather than the previously-hardcoded 'Kiosk-1' literal. Falls back to
// 'Kiosk-1' for a slot with no device assigned yet, matching the prior behavior exactly.
export async function resolveEspDeviceId(slotId: string): Promise<string> {
  const slot = await prisma.lockerSlot.findUnique({
    where: { slotId },
    select: { kioskDevice: { select: { deviceId: true } } },
  });
  return slot?.kioskDevice?.deviceId ?? 'Kiosk-1';
}

export async function getCameraAssignments() {
  const slots = await prisma.lockerSlot.findMany({
    orderBy: { slotId: 'asc' },
    select: { slotId: true, cameraIndex: true },
  });
  // Return as { slotId: cameraIndex } map for easy lookup
  return Object.fromEntries(slots.map((s) => [s.slotId, s.cameraIndex]));
}

/**
 * Which camera watches a locker (null = the kiosk default S-0n -> n-1, utils/slotCamera.ts). Returns null for an unknown
 * locker. Since 2026-11-10 (E8.2, assigned from the admin Lockers page) every change is audited: LOCKER / CAMERA_ASSIGNED with
 * the old and new index and who set it.
 */
export async function updateCameraAssignment(slotId: string, cameraIndex: number | null, actorId?: string) {
  const before = await prisma.lockerSlot.findUnique({ where: { slotId }, select: { cameraIndex: true } });
  if (!before) return null;
  const slot = await prisma.lockerSlot.update({
    where: { slotId },
    data: { cameraIndex },
    select: { slotId: true, cameraIndex: true },
  });
  if (actorId) await createAuditLog('LOCKER', actorId, slotId, 'CAMERA_ASSIGNED', { from: before.cameraIndex, to: cameraIndex });
  return slot;
}

export async function updateSubscriptionPlan(id: string, data: { price?: number; name?: string }) {
  const plan = await prisma.lockerSubscriptionPlan.findUnique({ where: { id } });
  if (!plan) throw Object.assign(new Error('Plan not found'), { status: 404 });
  return prisma.lockerSubscriptionPlan.update({
    where: { id },
    data: {
      ...(data.price !== undefined ? { price: data.price } : {}),
      ...(data.name !== undefined ? { name: data.name } : {}),
    },
  });
}
