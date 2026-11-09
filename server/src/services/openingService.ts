import crypto from 'crypto';
import fs from 'fs/promises';
import path from 'path';
import { OpeningRole, Prisma } from '@prisma/client';
import { prisma } from '../config/db';
import { env } from '../config/env';
import { createAuditLog } from '../utils/audit';
import { slotCameraIndex } from '../utils/slotCamera';
import { MEDIA_URL_PREFIX, saveMedia } from '../utils/storage';
import { broadcastToAdmins, sendToCameraServer } from '../ws/broadcaster';
import { issue } from './penaltyService';

/**
 * Locker openings and their recordings (Phase 5E E4, docs/decisions/locker-openings-and-recordings.md). Every UNLOCK_SLOT path
 * writes a row beside its command (no response or WS shape changes); the camera server, when connected, is asked to record for
 * up to 10 minutes, independently of the lock relocking, and uploads the clip over HTTP.
 */

const err = (status: number, message: string) => Object.assign(new Error(message), { status });
export const MAX_RECORDING_SECONDS = 600;
const DAY = 86_400_000;

export interface OpeningInput {
  slotId: string;
  role: OpeningRole;
  userId?: string | null;
  orderId?: string | null;
  itemId?: string | null;
  expectedQuantity?: number | null;
  delivered: boolean;
}

/**
 * Records an opening and asks for its recording. Never throws into the unlock path that called it: an opening that could not be
 * written is logged, and the locker still opens exactly as before.
 */
export async function recordOpening(input: OpeningInput) {
  try {
    const opening = await prisma.lockerOpening.create({
      data: {
        slotId: input.slotId,
        role: input.role,
        userId: input.userId ?? null,
        orderId: input.orderId ?? null,
        itemId: input.itemId ?? null,
        expectedQuantity: input.expectedQuantity ?? null,
        delivered: input.delivered,
      },
    });
    const slot = await prisma.lockerSlot.findUnique({ where: { slotId: input.slotId }, select: { cameraIndex: true } });
    let status: 'REQUESTED' | 'UNAVAILABLE' = 'UNAVAILABLE';
    let why: string | null = null;
    // The assigned camera, or the kiosk default (S-0n -> n-1) like every capture path (utils/slotCamera.ts).
    const cameraIndex = slotCameraIndex(input.slotId, slot?.cameraIndex);
    if (!slot) {
      why = 'Unknown locker';
    } else if (
      sendToCameraServer({ type: 'RECORD_SLOT', openingId: opening.id, slotId: input.slotId, cameraIndex, maxSeconds: MAX_RECORDING_SECONDS })
    ) {
      status = 'REQUESTED';
    } else {
      why = 'The camera server is not connected';
    }
    const updated = await prisma.lockerOpening.update({ where: { id: opening.id }, data: { recordingStatus: status, recordingError: why } });
    broadcastToAdmins({ type: 'OPENING_UPDATE', openingId: opening.id, slotId: input.slotId, status });
    return updated;
  } catch (e) {
    console.error('[openings] could not record an opening (the locker still opened):', e);
    return null;
  }
}

/** camera_server → RECORDING_STARTED / RECORDING_ERROR (cameraHandler). */
export async function recordingStarted(openingId: string) {
  await prisma.lockerOpening.updateMany({
    where: { id: openingId, recordingStatus: { in: ['REQUESTED', 'NONE'] } },
    data: { recordingStatus: 'RECORDING', recordingStartedAt: new Date() },
  });
}

export async function recordingFailed(openingId: string, error: string) {
  await prisma.lockerOpening.updateMany({
    where: { id: openingId, recordingStatus: { in: ['REQUESTED', 'RECORDING', 'NONE'] } },
    data: { recordingStatus: 'FAILED', recordingError: error.slice(0, 190), recordingEndedAt: new Date() },
  });
}

const VIDEO_EXT: Record<string, string> = { 'video/x-msvideo': 'avi', 'video/avi': 'avi', 'video/mp4': 'mp4', 'video/webm': 'webm' };

/** The clip from camera_server (POST /api/openings/:id/recording, camera key checked by the route). */
export async function storeRecording(openingId: string, file: { buffer: Buffer; mimetype: string }, seconds?: number) {
  const opening = await prisma.lockerOpening.findUnique({ where: { id: openingId } });
  if (!opening) throw err(404, 'Opening not found');
  if (opening.recordingStatus === 'DELETED') throw err(409, 'This opening\'s recording was already deleted');
  const ext = VIDEO_EXT[file.mimetype] ?? 'avi';
  const name = `recordings/rec-${opening.id.slice(-10)}-${crypto.randomBytes(8).toString('hex')}.${ext}`;
  const url = await saveMedia(name, file.buffer, file.mimetype in VIDEO_EXT ? file.mimetype : 'video/x-msvideo');
  const secs = Number.isFinite(seconds) ? Math.max(0, Math.min(MAX_RECORDING_SECONDS, Math.round(seconds!))) : null;
  const updated = await prisma.lockerOpening.update({
    where: { id: openingId },
    data: {
      recordingStatus: 'DONE',
      recordingUrl: url,
      recordingSeconds: secs,
      recordingEndedAt: new Date(),
      recordingStartedAt: opening.recordingStartedAt ?? new Date(Date.now() - (secs ?? 0) * 1000),
      recordingError: null,
    },
  });
  broadcastToAdmins({ type: 'OPENING_UPDATE', openingId, slotId: opening.slotId, status: 'DONE' });
  return updated;
}

/** An admin stops a recording early. */
export async function stopRecording(openingId: string) {
  const opening = await prisma.lockerOpening.findUnique({ where: { id: openingId } });
  if (!opening) throw err(404, 'Opening not found');
  const sent = sendToCameraServer({ type: 'STOP_RECORDING', openingId });
  return { sent };
}

const listInclude = {
  user: { select: { id: true, fullName: true, email: true } },
} satisfies Prisma.LockerOpeningInclude;

export async function adminList(f: { slotId?: string; role?: string; review?: string; limit?: number; page?: number }) {
  const where: Prisma.LockerOpeningWhereInput = {
    ...(f.slotId ? { slotId: f.slotId } : {}),
    ...(f.role && Object.values(OpeningRole).includes(f.role as OpeningRole) ? { role: f.role as OpeningRole } : {}),
    ...(f.review === 'pending' ? { reviewedAt: null } : f.review === 'done' ? { reviewedAt: { not: null } } : {}),
  };
  const limit = Math.min(Math.max(f.limit ?? 50, 1), 100);
  const page = Math.max(f.page ?? 1, 1);
  const [total, rows] = await Promise.all([
    prisma.lockerOpening.count({ where }),
    prisma.lockerOpening.findMany({ where, orderBy: { unlockedAt: 'desc' }, skip: (page - 1) * limit, take: limit, include: listInclude }),
  ]);
  // Items and orders are referenced by id (no FK on this audit table): load the ones on this page.
  const itemIds = [...new Set(rows.map((r) => r.itemId).filter(Boolean))] as string[];
  const orderIds = [...new Set(rows.map((r) => r.orderId).filter(Boolean))] as string[];
  const [items, orders] = await Promise.all([
    prisma.item.findMany({ where: { id: { in: itemIds } }, select: { id: true, title: true } }),
    prisma.order.findMany({ where: { id: { in: orderIds } }, select: { id: true, status: true, item: { select: { id: true, title: true } } } }),
  ]);
  const itemBy = new Map(items.map((i) => [i.id, i]));
  const orderBy = new Map(orders.map((o) => [o.id, o]));
  return {
    total,
    page,
    limit,
    openings: rows.map((r) => ({
      ...r,
      item: r.itemId ? itemBy.get(r.itemId) ?? null : r.orderId ? orderBy.get(r.orderId)?.item ?? null : null,
      order: r.orderId ? orderBy.get(r.orderId) ?? null : null,
    })),
  };
}

/** Once per opening. "Left open" issues the LOCKER_LEFT_OPEN penalty to whoever opened it (when we know who). */
export async function review(openingId: string, adminId: string, closed: boolean, note?: string) {
  const opening = await prisma.lockerOpening.findUnique({ where: { id: openingId } });
  if (!opening) throw err(404, 'Opening not found');
  const claimed = await prisma.lockerOpening.updateMany({
    where: { id: openingId, reviewedAt: null },
    data: { closedConfirmed: closed, reviewedAt: new Date(), reviewedById: adminId, reviewNote: note ?? null },
  });
  if (claimed.count === 0) throw err(409, 'This opening was already reviewed');
  let penaltyId: string | null = null;
  if (!closed && opening.userId) {
    const penalty = await issue(adminId, {
      userId: opening.userId,
      kind: 'LOCKER_LEFT_OPEN',
      reason: note && note.trim().length >= 5 ? note.trim() : `Locker ${opening.slotId} was left open`,
      ...(opening.orderId ? { orderId: opening.orderId } : {}),
      ...(opening.itemId ? { itemId: opening.itemId } : {}),
    });
    penaltyId = penalty.id;
    await prisma.lockerOpening.update({ where: { id: openingId }, data: { penaltyId } });
  }
  await createAuditLog('ADMIN', adminId, openingId, 'OPENING_REVIEWED', { closed, penaltyId });
  return prisma.lockerOpening.findUniqueOrThrow({ where: { id: openingId } });
}

/** Clips older than the retention (default 30 days) are deleted; the opening row stays, marked DELETED. */
export async function expireRecordings(now = new Date()) {
  const row = await prisma.platformConfig.findUnique({ where: { key: 'recording_retention_days' } });
  const days = Math.max(1, parseFloat(row?.value ?? '30') || 30);
  const old = await prisma.lockerOpening.findMany({
    where: { recordingStatus: 'DONE', recordingEndedAt: { lt: new Date(now.getTime() - days * DAY) } },
    select: { id: true, recordingUrl: true },
  });
  const openingIds: string[] = [];
  for (const o of old) {
    if (o.recordingUrl?.startsWith(`${MEDIA_URL_PREFIX}/`) && env.STORAGE_DRIVER === 'local') {
      const rel = o.recordingUrl.slice(MEDIA_URL_PREFIX.length + 1);
      const file = path.resolve(env.MEDIA_DIR, rel);
      if (file.startsWith(path.resolve(env.MEDIA_DIR) + path.sep)) await fs.rm(file, { force: true });
    }
    const done = await prisma.lockerOpening.updateMany({
      where: { id: o.id, recordingStatus: 'DONE' },
      data: { recordingStatus: 'DELETED', recordingUrl: null },
    });
    if (done.count) openingIds.push(o.id);
  }
  return { days, openingIds };
}
