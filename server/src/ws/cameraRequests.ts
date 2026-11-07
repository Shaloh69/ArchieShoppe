import crypto from 'crypto';
import { sendToCameraServer } from './broadcaster';

/**
 * Request/response captures from the kiosk PC's camera_server (added 2026-11-08).
 *
 * Until now a CAPTURE_SLOT only came from admin /monitor and its CAPTURE_RESULT was broadcast to the admins. The kiosk's own
 * drop-off and return photos used the kiosk browser's getUserMedia, which the kiosk display cannot reach: it loads the app
 * over plain http from the server's Tailscale address, and browsers expose camera access only on https or localhost.
 * EngiRent (the sibling kiosk) has the kiosk PC's own Python service take the locker photo when the server asks; this is the
 * same idea on the service UniThrift already runs. The route awaits the camera server's answer by requestId.
 * Record: docs/decisions/kiosk-locker-camera-capture.md.
 */

export class CameraCaptureError extends Error {
  constructor(
    message: string,
    readonly reason: 'offline' | 'timeout' | 'camera' | 'disconnected',
  ) {
    super(message);
  }
}

interface Pending {
  resolve: (image: Buffer) => void;
  reject: (err: CameraCaptureError) => void;
  timer: NodeJS.Timeout;
}

const pending = new Map<string, Pending>();

// A capture opens the camera, reads warm-up frames and releases it (~1-2 s on the kiosk PC); one capture at a time there.
export const CAMERA_CAPTURE_TIMEOUT_MS = 15_000;

export function requestCameraCapture(
  slotId: string,
  cameraIndex: number,
  timeoutMs = CAMERA_CAPTURE_TIMEOUT_MS,
): Promise<Buffer> {
  const requestId = `kiosk-${crypto.randomUUID()}`;
  return new Promise<Buffer>((resolve, reject) => {
    const timer = setTimeout(() => {
      pending.delete(requestId);
      reject(new CameraCaptureError('The locker camera did not answer in time', 'timeout'));
    }, timeoutMs);
    pending.set(requestId, { resolve, reject, timer });

    const sent = sendToCameraServer({ type: 'CAPTURE_SLOT', requestId, slotId, cameraIndex });
    if (!sent) {
      clearTimeout(timer);
      pending.delete(requestId);
      reject(new CameraCaptureError('The locker camera service is offline', 'offline'));
    }
  });
}

/** Called for every CAPTURE_RESULT / CAPTURE_ERROR. Returns true when the message answered a kiosk request (and was used). */
export function settleCameraCapture(msg: {
  type: string;
  requestId?: string;
  imageData?: string;
  error?: string;
}): boolean {
  if (!msg.requestId) return false;
  const entry = pending.get(msg.requestId);
  if (!entry) return false;
  pending.delete(msg.requestId);
  clearTimeout(entry.timer);

  if (msg.type === 'CAPTURE_RESULT' && msg.imageData) {
    const image = Buffer.from(msg.imageData, 'base64');
    if (image.length > 0) {
      entry.resolve(image);
      return true;
    }
  }
  entry.reject(new CameraCaptureError(msg.error ?? 'The locker camera returned no picture', 'camera'));
  return true;
}

/** The camera server went away: fail every capture still waiting on it instead of letting each time out. */
export function failPendingCameraCaptures(): void {
  for (const [id, entry] of pending) {
    clearTimeout(entry.timer);
    entry.reject(new CameraCaptureError('The locker camera service disconnected', 'disconnected'));
    pending.delete(id);
  }
}
