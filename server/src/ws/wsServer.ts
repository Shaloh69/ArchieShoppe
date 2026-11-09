import { IncomingMessage, Server } from 'http';
import { WebSocketServer } from 'ws';
import { TaggedWebSocket, espConnections } from './wsState';
import { handleEspMessage } from './espHandler';
import { handleAdminMessage, registerAdmin, unregisterAdmin } from './adminHandler';
import { handleCameraConnection } from './cameraHandler';
import { handleChatConnection } from './chatHandler';
import { verifyAccessToken } from '../utils/jwt';
import { log } from '../utils/logger';
import { env } from '../config/env';
import { bearerToken, secretsMatch } from '../utils/secretCompare';
import { isDeactivated } from '../services/accountStatusService';

export { TaggedWebSocket } from './wsState';

/** True if this /ws/esp upgrade request carries the device secret (or none is configured). */
function espUpgradeAuthorised(req: IncomingMessage): boolean {
  if (!env.ESP_WS_SECRET) return true; // development only; production refuses to boot like this
  const provided = bearerToken(req.headers.authorization);
  return !!provided && secretsMatch(provided, env.ESP_WS_SECRET);
}

export function initWebSocketServer(server: Server): WebSocketServer {
  // noServer: we run the HTTP upgrade ourselves so /ws/esp can be refused with a plain 401
  // BEFORE any WebSocket exists. Closing after the upgrade (the way /ws/admin and /ws/camera
  // reject) lets the client see an open socket for a moment, and the kiosk bridge would report
  // "server up" to the board on every rejected attempt.
  const wss = new WebSocketServer({ noServer: true });

  server.on('upgrade', (req, socket, head) => {
    if ((req.url ?? '').startsWith('/ws/esp') && !espUpgradeAuthorised(req)) {
      const deviceId =
        new URLSearchParams(req.url?.split('?')[1] ?? '').get('deviceId') ?? 'Kiosk-1';
      log.esp.warn(deviceId, 'rejected /ws/esp connection — missing or wrong device secret');
      socket.end('HTTP/1.1 401 Unauthorized\r\nConnection: close\r\nContent-Length: 0\r\n\r\n');
      return;
    }
    wss.handleUpgrade(req, socket, head, (ws) => wss.emit('connection', ws, req));
  });

  wss.on('connection', (ws: TaggedWebSocket, req: IncomingMessage) => {
    const url = req.url ?? '';

    if (url.startsWith('/ws/esp')) {
      handleEspConnection(ws, req);
    } else if (url.startsWith('/ws/admin')) {
      handleAdminConnection(ws, req);
    } else if (url.startsWith('/ws/camera')) {
      handleCameraConnection(ws, req);
    } else if (url.startsWith('/ws/chat')) {
      // Phase 5E E7: live chat delivery (docs/decisions/listing-chat.md).
      handleChatConnection(ws, req);
    } else {
      ws.close(4001, 'Unknown WebSocket path');
    }
  });

  const interval = setInterval(() => {
    wss.clients.forEach((rawWs) => {
      const ws = rawWs as TaggedWebSocket;
      if (!ws.isAlive) {
        ws.terminate();
        return;
      }
      ws.isAlive = false;
      ws.ping();
    });
  }, 30000);

  wss.on('close', () => clearInterval(interval));

  log.sys.ok('WebSocket server ready  /ws/esp  /ws/admin  /ws/camera  /ws/chat');
  if (!env.ESP_WS_SECRET) {
    log.sys.warn(
      'ESP_WS_SECRET is not set — /ws/esp accepts unauthenticated connections (development only; production refuses to boot like this)',
    );
  }
  return wss;
}

function handleEspConnection(ws: TaggedWebSocket, req: IncomingMessage) {
  const urlParams = new URLSearchParams(req.url?.split('?')[1] ?? '');
  const deviceId = urlParams.get('deviceId') ?? 'Kiosk-1';

  // Authentication happens earlier, in the HTTP upgrade (espUpgradeAuthorised, above): by the
  // time a socket reaches this function it has already presented the device secret.
  // Why it exists at all: this endpoint used to accept anyone (Phase 0 §0.3 security finding 2).
  // deviceId is attacker-chosen, and connecting as "Kiosk-1" EVICTS the real connection from
  // espConnections — an attacker both blinds the locker controller and receives the UNLOCK_SLOT
  // commands meant for it. Harmless on a private LAN, a real hole once the API is reachable from
  // the internet. The only legitimate client is the kiosk-PC bridge (the ESP32 is on USB serial
  // and holds no server address or secret — esp32/unithrift_kiosk/include/serial_link.h), which
  // sends `Authorization: Bearer <ESP_WS_SECRET>`. A header, not a query string: query strings end
  // up in access logs and proxy logs.

  ws.deviceId = deviceId;
  ws.role = 'ESP';
  ws.isAlive = true;
  espConnections.set(deviceId, ws);

  log.esp.connect(deviceId);

  ws.on('pong', () => {
    ws.isAlive = true;
  });

  ws.on('message', (raw) => {
    try {
      const data = JSON.parse(raw.toString());
      handleEspMessage(ws, data).catch((err: unknown) =>
        log.esp.error(deviceId, 'handler error', err),
      );
    } catch {
      log.esp.warn(deviceId, 'non-JSON message received');
    }
  });

  ws.on('close', () => {
    espConnections.delete(deviceId);
    log.esp.disconnect(deviceId);
  });
}

function handleAdminConnection(ws: TaggedWebSocket, req: IncomingMessage) {
  const urlParams = new URLSearchParams(req.url?.split('?')[1] ?? '');
  const token = urlParams.get('token');

  if (!token) {
    ws.close(4001, 'Missing token');
    return;
  }

  let payload;
  try {
    payload = verifyAccessToken(token);
  } catch {
    ws.close(4001, 'Invalid token');
    return;
  }

  /**
   * The role check is the whole point of this branch, and it was missing.
   *
   * verifyAccessToken() only proves the token is a valid, unexpired token for SOME user.
   * Without this check any authenticated account — an ordinary BUYER — could open
   * /ws/admin and send UNLOCK_SLOT, LOCK_SLOT, REBOOT_ESP or TEST_SOLENOID_UNLOCK, since
   * adminHandler performs no authorisation of its own. That is a physical-world
   * privilege escalation: it opens real lockers holding other people's property.
   *
   * The REST side has always been covered by the adminOnly middleware; the WebSocket side
   * had no equivalent. Found in the Phase 0 §0.3 audit.
   */
  if (payload.role !== 'ADMIN') {
    log.ws.error(`Rejected /ws/admin connection for non-admin role "${payload.role}"`);
    ws.close(4003, 'Forbidden');
    return;
  }

  ws.role = 'ADMIN';
  ws.userId = payload.userId;
  // Phase 5E E8.3: a deactivated admin's socket is closed as soon as it is known (not awaited, so no early message is lost).
  void isDeactivated(payload.userId).then((off) => {
    if (off) ws.close(4003, 'Account deactivated');
  });
  ws.isAlive = true;
  registerAdmin(ws);

  log.ws.adminConnect();

  ws.on('pong', () => {
    ws.isAlive = true;
  });

  ws.on('message', (raw) => {
    try {
      const data = JSON.parse(raw.toString());
      handleAdminMessage(ws, data).catch((err: unknown) =>
        log.ws.error('admin handler error', err),
      );
    } catch {
      log.ws.error('non-JSON message from admin');
    }
  });

  ws.on('close', () => {
    unregisterAdmin(ws);
    log.ws.adminDisconnect();
  });
}
