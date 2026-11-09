import { IncomingMessage } from 'http';
import { WebSocket } from 'ws';
import { TaggedWebSocket } from './wsState';
import { verifyAccessToken } from '../utils/jwt';
import { isDeactivated } from '../services/accountStatusService';

/**
 * /ws/chat (Phase 5E E7, docs/decisions/listing-chat.md): live delivery of chat events to their two parties. Authenticated with
 * the user's access token (any role), like /ws/admin; it accepts no commands (sending is REST, validated there), so a frame from
 * the client is ignored. One user may have several sockets (tabs, phone and laptop).
 */
const chatSockets = new Map<string, Set<TaggedWebSocket>>();

export function handleChatConnection(ws: TaggedWebSocket, req: IncomingMessage) {
  const token = new URLSearchParams(req.url?.split('?')[1] ?? '').get('token');
  if (!token) {
    ws.close(4001, 'Missing token');
    return;
  }
  let userId: string;
  try {
    userId = verifyAccessToken(token).userId;
  } catch {
    ws.close(4001, 'Invalid token');
    return;
  }
  ws.userId = userId;
  ws.isAlive = true;
  // Phase 5E E8.3: a deactivated account's socket is closed as soon as it is known (checked without blocking registration).
  void isDeactivated(userId).then((off) => {
    if (off) ws.close(4003, 'Account deactivated');
  });
  const set = chatSockets.get(userId) ?? new Set<TaggedWebSocket>();
  set.add(ws);
  chatSockets.set(userId, set);
  ws.send(JSON.stringify({ type: 'CHAT_READY' }));

  ws.on('pong', () => {
    ws.isAlive = true;
  });
  ws.on('close', () => {
    const mine = chatSockets.get(userId);
    mine?.delete(ws);
    if (mine && mine.size === 0) chatSockets.delete(userId);
  });
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function sendToUsers(userIds: string[], payload: Record<string, any>): void {
  const message = JSON.stringify(payload);
  for (const id of new Set(userIds)) {
    chatSockets.get(id)?.forEach((ws) => {
      if (ws.readyState === WebSocket.OPEN) ws.send(message);
    });
  }
}
