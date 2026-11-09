/**
 * Which USB camera on the kiosk PC watches a locker slot.
 *
 * An admin can assign one (`locker_slots.cameraIndex`, PATCH /api/lockers/camera-assignments/:slotId); when none is assigned the
 * kiosk's own default applies: S-01 -> camera 0 ... S-06 -> camera 5 (the order the six cameras enumerate on the kiosk PC,
 * checked by eye 2026-11-10). Every path that asks the camera server for a frame or a recording uses this one rule: captures,
 * opening recordings and the admin camera test. Before 2026-11-10 recordings used only the assigned index, and the live DB has
 * none assigned, so no opening there was ever recorded.
 */
export function slotCameraIndex(slotId: string, assigned: number | null | undefined): number {
  if (assigned !== null && assigned !== undefined) return assigned;
  const digits = Number(slotId.replace(/\D/g, ''));
  return Number.isFinite(digits) && digits > 0 ? digits - 1 : 0;
}
