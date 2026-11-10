import { IncomingMessage } from 'http';
import { TaggedWebSocket, cameraConnection, setCameraConnection, cameraServerHealth, CameraInfo, MissingCamera } from './wsState';
import { broadcastToAdmins } from './broadcaster';
import { env } from '../config/env';
import { saveMedia } from '../utils/storage';
import { secretsMatch } from '../utils/secretCompare';
import crypto from 'crypto';
import { settleCameraCapture, failPendingCameraCaptures } from './cameraRequests';
import { recordingFailed, recordingStarted } from '../services/openingService';

interface CameraMessage {
  type: string;
  requestId?: string;
  slotId?: string;
  imageData?: string; // base64-encoded JPEG
  error?: string;
  cameras?: unknown;
  missing?: unknown;
  openingId?: string;
}

/**
 * CAMERA_CONNECTED's lists, checked field by field (2026-11-11: the camera server now adds `key`, `movedAt` and a `missing`
 * list; docs/decisions/camera-identity-by-usb-path.md). The sender holds the camera key, but its lists reach every admin's
 * screen, so only the expected fields of the expected types are kept, strings capped.
 */
const str = (v: unknown, max = 200) => (typeof v === 'string' ? v.slice(0, max) : null);
const camIndex = (v: unknown) => (typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= 99 ? v : null);

export function parseCameras(raw: unknown): CameraInfo[] {
  if (!Array.isArray(raw)) return [];
  const out: CameraInfo[] = [];
  for (const c of raw.slice(0, 20)) {
    const index = camIndex(c?.index);
    if (index === null) continue;
    const cam: CameraInfo = { index, name: str(c.name) ?? `Camera ${index}` };
    const key = str(c.key, 300);
    if (key) cam.key = key;
    if (key) cam.movedAt = str(c.movedAt, 40);
    out.push(cam);
  }
  return out;
}

export function parseMissing(raw: unknown): MissingCamera[] {
  if (!Array.isArray(raw)) return [];
  const out: MissingCamera[] = [];
  for (const c of raw.slice(0, 20)) {
    const index = camIndex(c?.index);
    const key = str(c?.key, 300);
    if (index === null || !key) continue;
    out.push({ index, name: str(c.name) ?? `Camera ${index}`, key, since: str(c.since, 40) });
  }
  return out;
}

export function handleCameraConnection(ws: TaggedWebSocket, req: IncomingMessage): void {
  const urlParams = new URLSearchParams(req.url?.split('?')[1] ?? '');
  const key = urlParams.get('key');

  // Simple shared-secret auth — camera server sets CAMERA_WS_SECRET in its .env.
  // Compared in constant time: a plain !== leaks, through how long the reject takes, how
  // many leading characters of a guessed key are right, which is enough to recover the
  // secret one character at a time. Same class of bug as the PayMongo webhook comparison
  // fixed in Phase 0 §0.2.
  if (!key || !secretsMatch(key, env.CAMERA_WS_SECRET)) {
    ws.close(4001, 'Unauthorized');
    console.warn('[ws/camera] Rejected connection — invalid key');
    return;
  }

  ws.role = 'CAMERA';
  ws.isAlive = true;
  setCameraConnection(ws);

  cameraServerHealth.connected = true;
  cameraServerHealth.lastSeen = Date.now();

  console.log('[ws/camera] Camera server connected');

  // Tell admins the camera server is online
  broadcastToAdmins({
    type: 'CAMERA_SERVER_STATUS',
    online: true,
    lastSeen: cameraServerHealth.lastSeen,
    cameras: cameraServerHealth.cameras,
    missing: cameraServerHealth.missing,
  });

  ws.on('pong', () => {
    ws.isAlive = true;
    cameraServerHealth.lastSeen = Date.now();
  });

  ws.on('message', (raw) => {
    try {
      const msg = JSON.parse(raw.toString()) as CameraMessage;
      handleCameraMessage(msg).catch((err: unknown) =>
        console.error('[ws/camera] handler error:', err),
      );
    } catch {
      console.warn('[ws/camera] non-JSON message');
    }
  });

  ws.on('close', () => {
    // A camera server that reconnected replaced this socket already; the old one's late close must not mark the new one
    // offline (or fail the captures sent to it).
    if (cameraConnection !== ws) return;
    setCameraConnection(null);
    failPendingCameraCaptures();
    cameraServerHealth.connected = false;
    cameraServerHealth.cameras = [];
    cameraServerHealth.missing = [];
    console.log('[ws/camera] Camera server disconnected');

    broadcastToAdmins({
      type: 'CAMERA_SERVER_STATUS',
      online: false,
      lastSeen: cameraServerHealth.lastSeen,
      cameras: [],
      missing: [],
    });
  });
}

async function handleCameraMessage(msg: CameraMessage): Promise<void> {
  switch (msg.type) {
    case 'CAMERA_CONNECTED': {
      if (msg.cameras) {
        cameraServerHealth.cameras = parseCameras(msg.cameras);
        cameraServerHealth.missing = parseMissing(msg.missing);
        cameraServerHealth.lastSeen = Date.now();
      }
      broadcastToAdmins({
        type: 'CAMERA_SERVER_STATUS',
        online: true,
        lastSeen: cameraServerHealth.lastSeen,
        cameras: cameraServerHealth.cameras,
        missing: cameraServerHealth.missing,
      });
      console.log(
        `[ws/camera] Detected cameras: ${cameraServerHealth.cameras.map((c) => c.index).join(',') || 'none'}` +
          (cameraServerHealth.missing.length ? `; missing: ${cameraServerHealth.missing.map((c) => c.index).join(',')}` : ''),
      );
      break;
    }

    // Phase 5E E4: the camera server's recording lifecycle (the clip itself arrives over HTTP).
    case 'RECORDING_STARTED': {
      if (msg.openingId) await recordingStarted(msg.openingId);
      break;
    }

    case 'RECORDING_ERROR': {
      if (msg.openingId) await recordingFailed(msg.openingId, msg.error ?? 'Recording failed');
      break;
    }

    case 'CAPTURE_RESULT': {
      // A kiosk drop-off/return photo the API itself asked for (cameraRequests.ts): the route stores it.
      if (settleCameraCapture(msg)) break;
      if (!msg.imageData || !msg.slotId) break;

      // Decode base64 → Buffer → store (local disk by default; see utils/storage.ts).
      // slotId comes from the camera server, so it is NOT trusted as a path component: it is
      // reduced to filename-safe characters before it goes anywhere near the filesystem.
      const buffer = Buffer.from(msg.imageData, 'base64');
      const safeSlot = msg.slotId.replace(/[^A-Za-z0-9_-]/g, '');
      const filename = `captures/cam-${safeSlot}-${crypto.randomBytes(8).toString('hex')}.jpg`;

      let imageUrl: string;
      try {
        imageUrl = await saveMedia(filename, buffer, 'image/jpeg');
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        console.error('[ws/camera] capture upload failed:', message);
        broadcastToAdmins({
          type: 'CAPTURE_ERROR',
          requestId: msg.requestId,
          slotId: msg.slotId,
          error: `Upload failed: ${message}`,
        });
        break;
      }

      broadcastToAdmins({
        type: 'CAPTURE_RESULT',
        requestId: msg.requestId,
        slotId: msg.slotId,
        imageUrl,
        ts: Date.now(),
      });
      break;
    }

    case 'CAPTURE_ERROR': {
      if (settleCameraCapture(msg)) break;
      broadcastToAdmins({
        type: 'CAPTURE_ERROR',
        requestId: msg.requestId,
        slotId: msg.slotId,
        error: msg.error ?? 'Capture failed',
      });
      break;
    }

    case 'HEARTBEAT': {
      cameraServerHealth.lastSeen = Date.now();
      break;
    }

    default:
      console.warn(`[ws/camera] Unknown message: ${msg.type}`);
  }
}
