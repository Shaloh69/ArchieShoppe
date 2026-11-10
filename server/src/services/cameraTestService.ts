import { prisma } from '../config/db';
import { createAuditLog } from '../utils/audit';
import { slotCameraIndex } from '../utils/slotCamera';
import { CameraCaptureError, requestCameraCapture } from '../ws/cameraRequests';
import { cameraServerHealth, CameraServerHealth } from '../ws/wsState';

/**
 * Admin camera test (Phase 5E E8.2, owner 2026-11-10: "add a button to test the Cameras"). One frame from a locker's USB camera
 * through the kiosk PC's camera_server, shown to the admin and NOT stored as a capture (a test is not evidence for an item).
 * Every attempt, ok or failed, leaves a LOCKER audit row (action CAMERA_TEST), which is also where the page reads each locker's
 * last test from. Record: docs/decisions/admin-lockers-revamp.md.
 */

export const CAMERA_TEST_ACTION = 'CAMERA_TEST';
export const MAX_CAMERA_INDEX = 9;

const err = (status: number, message: string, extra: Record<string, unknown> = {}) => Object.assign(new Error(message), { status, ...extra });

export interface CameraTestResult {
  slotId: string;
  cameraIndex: number;
  assigned: boolean;
  image: string; // data:image/jpeg;base64,...
  bytes: number;
  ms: number;
  takenAt: string;
}

export async function testSlotCamera(slotId: string, actorId: string, overrideIndex?: number): Promise<CameraTestResult> {
  const slot = await prisma.lockerSlot.findUnique({ where: { slotId }, select: { slotId: true, cameraIndex: true } });
  if (!slot) throw err(404, 'Locker not found');
  const cameraIndex = overrideIndex ?? slotCameraIndex(slotId, slot.cameraIndex);
  const assigned = overrideIndex === undefined && slot.cameraIndex !== null;
  const began = Date.now();
  try {
    const image = await requestCameraCapture(slotId, cameraIndex);
    const ms = Date.now() - began;
    await createAuditLog('LOCKER', actorId, slotId, CAMERA_TEST_ACTION, { ok: true, cameraIndex, ms, bytes: image.length });
    return {
      slotId,
      cameraIndex,
      assigned,
      image: `data:image/jpeg;base64,${image.toString('base64')}`,
      bytes: image.length,
      ms,
      takenAt: new Date().toISOString(),
    };
  } catch (e) {
    const reason = e instanceof CameraCaptureError ? e.reason : 'camera';
    const message = e instanceof Error ? e.message : 'The locker camera failed';
    await createAuditLog('LOCKER', actorId, slotId, CAMERA_TEST_ACTION, { ok: false, cameraIndex, ms: Date.now() - began, reason, message });
    throw err(503, message, { reason, cameraIndex });
  }
}

type LastTest = { at: string; ok: boolean; cameraIndex: number | null; ms: number | null; reason: string | null; message: string | null; by: string };

/**
 * 2026-11-11 (owner: re-verify cameras that moved; docs/decisions/camera-identity-by-usb-path.md). What the admin sees for a
 * locker's camera:
 * - `unknown`: the camera service is offline;
 * - `missing`: the camera service has not seen this camera number for two scans (unplugged, or moved and not matched);
 * - `absent`: no camera with this number at all (e.g. camera 7 with six plugged in);
 * - `moved`: the camera changed USB port after this locker's last successful test of it: test it again;
 * - `ok`.
 */
export type CameraState = 'ok' | 'moved' | 'missing' | 'absent' | 'unknown';

export function slotCameraState(cameraIndex: number, lastTest: LastTest | null, health: Pick<CameraServerHealth, 'connected' | 'cameras' | 'missing'>): CameraState {
  if (!health.connected) return 'unknown';
  if (health.missing.some((m) => m.index === cameraIndex)) return 'missing';
  const cam = health.cameras.find((c) => c.index === cameraIndex);
  if (!cam) return 'absent';
  if (cam.movedAt) {
    const moved = Date.parse(cam.movedAt);
    const testedAfter = lastTest?.ok && lastTest.cameraIndex === cameraIndex && Date.parse(lastTest.at) >= moved;
    if (Number.isFinite(moved) && !testedAfter) return 'moved';
  }
  return 'ok';
}

export interface SlotCameraStatus {
  slotId: string;
  cameraIndex: number;
  assigned: boolean;
  lastTest: LastTest | null;
  cameraState: CameraState;
}

/** The camera service's state and, per locker, its camera and last test (from the audit rows). */
export async function cameraStatus() {
  const slots = await prisma.lockerSlot.findMany({ select: { slotId: true, cameraIndex: true }, orderBy: { slotId: 'asc' } });
  const tests = await prisma.auditLog.findMany({
    where: { type: 'LOCKER', action: CAMERA_TEST_ACTION, entity: { in: slots.map((s) => s.slotId) } },
    orderBy: { createdAt: 'desc' },
    take: 200,
  });
  const last = new Map<string, (typeof tests)[number]>();
  for (const t of tests) if (!last.has(t.entity)) last.set(t.entity, t);
  return {
    online: cameraServerHealth.connected,
    lastSeen: cameraServerHealth.lastSeen ? new Date(cameraServerHealth.lastSeen).toISOString() : null,
    cameras: cameraServerHealth.cameras,
    missing: cameraServerHealth.missing,
    slots: slots.map<SlotCameraStatus>((s) => {
      const t = last.get(s.slotId);
      const m = (t?.metadata ?? {}) as Record<string, unknown>;
      const cameraIndex = slotCameraIndex(s.slotId, s.cameraIndex);
      const lastTest: LastTest | null = t
        ? {
            at: t.createdAt.toISOString(),
            ok: m.ok === true,
            cameraIndex: typeof m.cameraIndex === 'number' ? m.cameraIndex : null,
            ms: typeof m.ms === 'number' ? m.ms : null,
            reason: typeof m.reason === 'string' ? m.reason : null,
            message: typeof m.message === 'string' ? m.message : null,
            by: t.actor,
          }
        : null;
      return {
        slotId: s.slotId,
        cameraIndex,
        assigned: s.cameraIndex !== null,
        lastTest,
        cameraState: slotCameraState(cameraIndex, lastTest, cameraServerHealth),
      };
    }),
  };
}
