import { IncomingMessage } from 'http';
import { TaggedWebSocket, cameraConnection, setCameraConnection, cameraServerHealth, CameraInfo } from './wsState';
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
  cameras?: CameraInfo[];
  openingId?: string;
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
    console.log('[ws/camera] Camera server disconnected');

    broadcastToAdmins({
      type: 'CAMERA_SERVER_STATUS',
      online: false,
      lastSeen: cameraServerHealth.lastSeen,
      cameras: [],
    });
  });
}

async function handleCameraMessage(msg: CameraMessage): Promise<void> {
  switch (msg.type) {
    case 'CAMERA_CONNECTED': {
      if (msg.cameras) {
        cameraServerHealth.cameras = msg.cameras;
        cameraServerHealth.lastSeen = Date.now();
      }
      broadcastToAdmins({
        type: 'CAMERA_SERVER_STATUS',
        online: true,
        lastSeen: cameraServerHealth.lastSeen,
        cameras: cameraServerHealth.cameras,
      });
      console.log(`[ws/camera] Detected cameras: ${JSON.stringify(cameraServerHealth.cameras)}`);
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
