import { WebSocket } from 'ws';

export interface TaggedWebSocket extends WebSocket {
  deviceId?: string;
  isAlive?: boolean;
  role?: 'ESP' | 'ADMIN' | 'CAMERA';
  /** Phase 5E E4: the admin a /ws/admin socket belongs to (from its verified token), for the openings it causes. */
  userId?: string;
}

export const espConnections = new Map<string, TaggedWebSocket>();
export const adminConnections = new Set<TaggedWebSocket>();

// Single camera-server laptop connection
export let cameraConnection: TaggedWebSocket | null = null;
export function setCameraConnection(ws: TaggedWebSocket | null): void {
  cameraConnection = ws;
}

// ─── Live ESP health state (in-memory, updated on each heartbeat) ─────────────
export interface EspSlotHealth {
  slotId: string;
  doorOpen: boolean;
}

export interface EspHealth {
  connected: boolean;
  deviceId: string;
  lastSeen: number; // Date.now() ms
  heartbeatCount: number;
  rssi: number | null; // dBm
  uptime: number | null; // ms since ESP boot
  freeHeap: number | null; // bytes
  slots: EspSlotHealth[];
}

export const espHealth: EspHealth = {
  connected: false,
  deviceId: 'Kiosk-1',
  lastSeen: 0,
  heartbeatCount: 0,
  rssi: null,
  uptime: null,
  freeHeap: null,
  slots: [],
};

// ─── Camera server state (in-memory) ─────────────────────────────────────────
export interface CameraInfo {
  index: number;
  name: string;
  /** 2026-11-11, additive: the camera's USB device key on the kiosk PC (camera_server/camera_map.py). Absent from older camera servers. */
  key?: string;
  /** When this camera number last moved to another USB port (ISO); the admin re-tests it after. */
  movedAt?: string | null;
}

/** 2026-11-11, additive: a camera number the camera server knows but has not seen for two scans in a row. */
export interface MissingCamera {
  index: number;
  name: string;
  key: string;
  since: string | null;
}

export interface CameraServerHealth {
  connected: boolean;
  lastSeen: number;
  cameras: CameraInfo[];
  missing: MissingCamera[];
}

export const cameraServerHealth: CameraServerHealth = {
  connected: false,
  lastSeen: 0,
  cameras: [],
  missing: [],
};
