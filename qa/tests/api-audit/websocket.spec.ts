import { test, expect } from '@playwright/test';
import WebSocket from 'ws';
import { API_URL, ACCOUNTS, login, espSecret } from './_helpers';

/**
 * Phase 0 §0.3 — WebSocket audit.
 *
 * The server exposes THREE paths, not the two Analyzation.md §6 documents:
 *   /ws/esp     — the kiosk-PC bridge (the ESP32 itself is on USB serial), device secret in a header
 *   /ws/admin   — admin browser, JWT in the query string
 *   /ws/camera  — the undocumented camera_server, shared-secret in the query string
 *
 * The most important test here is the /ws/admin role check: it was missing entirely, so
 * any authenticated buyer could connect and send UNLOCK_SLOT. Fixed in this phase; these
 * tests hold the line.
 */

const WS_BASE = API_URL.replace(/^http/, 'ws');

interface ConnectOutcome {
  opened: boolean;
  closeCode?: number;
  /** Set when the server refused the HTTP upgrade itself (no WebSocket ever existed). */
  httpStatus?: number;
  firstMessage?: unknown;
}

/** Opens a socket and resolves once it either opens-and-speaks or is closed. */
function connect(
  url: string,
  timeoutMs = 8000,
  headers?: Record<string, string>,
): Promise<ConnectOutcome> {
  return new Promise((resolve) => {
    const ws = new WebSocket(url, { headers });
    let settled = false;

    const done = (outcome: ConnectOutcome) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      try {
        ws.close();
      } catch {
        /* already closing */
      }
      resolve(outcome);
    };

    const timer = setTimeout(() => done({ opened: ws.readyState === WebSocket.OPEN }), timeoutMs);

    ws.on('message', (raw) => {
      let parsed: unknown;
      try {
        parsed = JSON.parse(raw.toString());
      } catch {
        parsed = raw.toString();
      }
      done({ opened: true, firstMessage: parsed });
    });
    ws.on('unexpected-response', (_req, res) => done({ opened: false, httpStatus: res.statusCode }));
    ws.on('close', (code) => done({ opened: false, closeCode: code }));
    ws.on('error', () => done({ opened: false }));
  });
}

test.describe('API audit — WebSocket /ws/admin authorisation', () => {
  test('rejects a connection with no token', async () => {
    const outcome = await connect(`${WS_BASE}/ws/admin`);
    expect(outcome.opened, 'an unauthenticated admin socket must not stay open').toBe(false);
    expect(outcome.closeCode).toBe(4001);
  });

  test('rejects a connection with a garbage token', async () => {
    const outcome = await connect(`${WS_BASE}/ws/admin?token=not.a.real.token`);
    expect(outcome.opened).toBe(false);
    expect(outcome.closeCode).toBe(4001);
  });

  test('rejects a VALID token belonging to a non-admin user', async ({ request }) => {
    // The regression that matters. verifyAccessToken() only proves the token is valid for
    // some user; before this phase the role was never checked, so this exact connection
    // succeeded and could then send UNLOCK_SLOT to open a physical locker.
    const buyerToken = await login(request, 'buyer');

    const outcome = await connect(`${WS_BASE}/ws/admin?token=${buyerToken}`);

    expect(
      outcome.opened,
      'a non-admin must NOT be able to open the admin socket — this is a physical-world ' +
        'privilege escalation, since adminHandler performs no authorisation of its own',
    ).toBe(false);
    expect(outcome.closeCode, 'non-admin should be closed with 4003 Forbidden').toBe(4003);
  });

  test('accepts an admin token and immediately sends health state', async ({ request }) => {
    const adminToken = await login(request, 'admin');
    const outcome = await connect(`${WS_BASE}/ws/admin?token=${adminToken}`);

    expect(outcome.opened, 'a genuine admin token should connect').toBe(true);
    // registerAdmin() pushes ESP_HEALTH and CAMERA_SERVER_STATUS on connect so the
    // monitor page does not have to wait for the next heartbeat.
    expect(
      (outcome.firstMessage as { type?: string })?.type,
      'admin should receive health state on connect',
    ).toBe('ESP_HEALTH');
  });
});

test.describe('API audit — WebSocket /ws/camera authorisation', () => {
  test('rejects a connection with no key', async () => {
    const outcome = await connect(`${WS_BASE}/ws/camera`);
    expect(outcome.opened).toBe(false);
    expect(outcome.closeCode).toBe(4001);
  });

  test('rejects a connection with a wrong key', async () => {
    const outcome = await connect(`${WS_BASE}/ws/camera?key=definitely-not-the-secret`);
    expect(outcome.opened).toBe(false);
    expect(outcome.closeCode).toBe(4001);
  });
});

test.describe('API audit — WebSocket routing', () => {
  test('an unknown path is closed with 4001, not left open', async () => {
    const outcome = await connect(`${WS_BASE}/ws/definitely-not-a-real-path`);
    expect(outcome.opened).toBe(false);
    expect(outcome.closeCode).toBe(4001);
  });
});

test.describe('API audit — WebSocket /ws/esp authorisation', () => {
  // Security finding 2 (Phase 0 §0.3), closed. This used to be a test that PINNED the exposure
  // ("accepts an unauthenticated connection — DOCUMENTED EXPOSURE, not a pass") with a note to
  // invert it when authentication landed. deviceId is attacker-chosen, and connecting as
  // "Kiosk-1" evicts the real connection from espConnections, so an unauthenticated socket both
  // blinds the locker controller and receives the UNLOCK_SLOT commands meant for it. That was
  // tolerable on a private LAN; it is not once the API is reachable from the internet.
  //
  // The only legitimate client is the kiosk-PC bridge, which presents ESP_WS_SECRET as
  // `Authorization: Bearer <secret>`. An unauthenticated client is refused with a plain 401 during
  // the HTTP upgrade — no WebSocket ever opens, so the bridge can never mistake a rejection for a
  // connection.
  const url = `${WS_BASE}/ws/esp?deviceId=audit-probe-not-real-hardware`;

  test('the API is configured with a device secret at all', () => {
    expect(
      espSecret(),
      'ESP_WS_SECRET is not set in server/.env — an API that boots without it leaves the ' +
        'hardware socket open to anyone. Set a value of at least 16 characters.',
    ).toBeTruthy();
  });

  test('refuses a connection with no secret, before any socket opens', async () => {
    const outcome = await connect(url);
    expect(outcome.opened, '/ws/esp must not accept an unauthenticated connection').toBe(false);
    expect(outcome.httpStatus, 'refused during the upgrade, with 401').toBe(401);
  });

  test('refuses a connection with a wrong secret', async () => {
    const outcome = await connect(url, 8000, { Authorization: 'Bearer definitely-not-the-secret-value' });
    expect(outcome.opened).toBe(false);
    expect(outcome.httpStatus).toBe(401);
  });

  test('refuses the right secret when it is not sent as a Bearer token', async () => {
    const secret = espSecret();
    test.skip(!secret, 'no ESP_WS_SECRET configured — covered by the configuration test above');
    const outcome = await connect(url, 8000, { Authorization: secret! });
    expect(outcome.opened, 'a bare secret without the Bearer scheme is not accepted').toBe(false);
    expect(outcome.httpStatus).toBe(401);
  });

  test('refuses a secret smuggled in the query string (it would land in access logs)', async () => {
    const secret = espSecret();
    test.skip(!secret, 'no ESP_WS_SECRET configured — covered by the configuration test above');
    const outcome = await connect(`${url}&key=${encodeURIComponent(secret!)}`);
    expect(outcome.opened).toBe(false);
    expect(outcome.httpStatus).toBe(401);
  });

  test('accepts the device secret', async () => {
    const secret = espSecret();
    test.skip(!secret, 'no ESP_WS_SECRET configured — covered by the configuration test above');
    // A registered device gets no unsolicited message, so "opened" is judged by staying open
    // until the timeout rather than by a first frame.
    const outcome = await connect(url, 1500, { Authorization: `Bearer ${secret}` });
    expect(outcome.opened, 'a client presenting the secret must be let in').toBe(true);
  });
});
