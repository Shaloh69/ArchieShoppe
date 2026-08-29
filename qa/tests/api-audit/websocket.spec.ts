import { test, expect } from '@playwright/test';
import WebSocket from 'ws';
import { API_URL, ACCOUNTS, login } from './_helpers';

/**
 * Phase 0 §0.3 — WebSocket audit.
 *
 * The server exposes THREE paths, not the two Analyzation.md §6 documents:
 *   /ws/esp     — ESP32 hardware, no authentication of any kind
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
  firstMessage?: unknown;
}

/** Opens a socket and resolves once it either opens-and-speaks or is closed. */
function connect(url: string, timeoutMs = 8000): Promise<ConnectOutcome> {
  return new Promise((resolve) => {
    const ws = new WebSocket(url);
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

  test('/ws/esp accepts an unauthenticated connection — DOCUMENTED EXPOSURE, not a pass', async () => {
    // This is not an endorsement. It pins current reality so the risk is visible in test
    // output rather than only in a report: /ws/esp has no authentication whatsoever, and
    // the deviceId is attacker-chosen. Connecting as "Kiosk-1" also EVICTS the real ESP32
    // from the espConnections map, which is a denial-of-service against the locker
    // hardware on its own.
    //
    // Fixing it requires a coordinated firmware change (the board must present a shared
    // secret, as /ws/camera already does) and is scheduled into Phase 6, where the ESP32
    // is being reflashed anyway. Phase 6 §6.1 also routes hardware traffic over Tailscale
    // only, never the public tunnel, which is the structural mitigation.
    //
    // When that lands, this expectation flips to false and the test name changes.
    const outcome = await connect(`${WS_BASE}/ws/esp?deviceId=audit-probe-not-real-hardware`);

    expect(
      outcome.opened,
      'if this now fails, /ws/esp gained authentication — update the audit report and ' +
        'invert this test rather than deleting it',
    ).toBe(true);
  });
});
