import { test, expect, APIRequestContext } from '@playwright/test';
import { spawn, ChildProcess } from 'child_process';
import net from 'net';
import os from 'os';
import path from 'path';
import WebSocket from 'ws';
import { API_URL, login, espSecret } from './_helpers';

/**
 * Kiosk bridge — end to end, minus the USB cable.
 *
 *   pretend board (TCP)  <->  infra/kiosk/unithrift_bridge.py  <->  the REAL API (/ws/esp)
 *                                                                          |
 *                                                          a real admin socket (/ws/admin)
 *
 * The bridge accepts `socket://host:port` in place of a COM port (pyserial), so a plain TCP
 * server can play the ESP32 and speak the exact `UT>` / `UT<` framing the firmware uses
 * (esp32/unithrift_kiosk/include/serial_link.h). Everything else is the production code path:
 * the real bridge process, the real device-secret authentication, the real espHandler and the
 * real admin broadcast. What this cannot cover is the physical USB link and the firmware's own
 * C++ — those are checked on the real board (docs/reports/kiosk-serial-bridge.md).
 *
 * Serial mode: there is one bridge slot per deviceId on the server, and one bridge
 * single-instance lock per machine, so these tests must not overlap.
 */
test.describe.configure({ mode: 'serial' });

const WS_BASE = API_URL.replace(/^http/, 'ws');
const BRIDGE = path.resolve(__dirname, '../../../infra/kiosk/unithrift_bridge.py');
// Windows dev machines often have only the py launcher (`python` is a Store alias there).
const PYTHON = process.env.PYTHON ?? (process.platform === 'win32' ? 'py' : 'python');

type Json = Record<string, unknown>;

/** Plays the ESP32: a TCP server that speaks UT>/UT< lines and records what the bridge sends. */
class PretendBoard {
  private server = net.createServer((s) => this.onConnect(s));
  private sock?: net.Socket;
  private buf = '';
  /** Every UT< frame the bridge has sent us, parsed, in arrival order. */
  readonly received: Json[] = [];

  start(): Promise<number> {
    return new Promise((resolve) => this.server.listen(0, '127.0.0.1', () => resolve((this.server.address() as net.AddressInfo).port)));
  }
  private onConnect(s: net.Socket) {
    this.sock = s;
    s.on('data', (d) => {
      this.buf += d.toString('utf8');
      let nl: number;
      while ((nl = this.buf.indexOf('\n')) >= 0) {
        const line = this.buf.slice(0, nl).trim();
        this.buf = this.buf.slice(nl + 1);
        const at = line.indexOf('UT<');
        if (at < 0) continue;
        try {
          this.received.push(JSON.parse(line.slice(at + 3)));
        } catch {
          /* not ours */
        }
      }
    });
    s.on('error', () => undefined);
  }
  /** Board -> PC. Adds the prefix and newline exactly as serial_link.h does. */
  send(obj: Json) {
    this.raw(`UT>${JSON.stringify(obj)}\n`);
  }
  raw(text: string) {
    this.sock?.write(text);
  }
  async waitFor(pred: (m: Json) => boolean, what: string, ms = 12000): Promise<Json> {
    const deadline = Date.now() + ms;
    while (Date.now() < deadline) {
      const hit = this.received.find(pred);
      if (hit) return hit;
      await new Promise((r) => setTimeout(r, 50));
    }
    throw new Error(`the board never received: ${what}\n  it received: ${JSON.stringify(this.received)}`);
  }
  stop() {
    this.sock?.destroy();
    this.server.close();
  }
}

interface RunningBridge {
  proc: ChildProcess;
  output: () => string;
  stop: () => Promise<void>;
}

function startBridge(boardPort: number, secret: string): RunningBridge {
  const tmp = os.tmpdir();
  let out = '';
  const proc = spawn(
    PYTHON,
    [BRIDGE, '--port', `socket://127.0.0.1:${boardPort}`, '--ws-base', WS_BASE, '--device-id', 'Kiosk-1'],
    {
      env: {
        ...process.env,
        UNITHRIFT_ESP_SECRET: secret,
        UNITHRIFT_BRIDGE_LOG: path.join(tmp, 'unithrift-bridge-e2e.log'),
        UNITHRIFT_BRIDGE_HEARTBEAT: path.join(tmp, 'unithrift-bridge-e2e-heartbeat.txt'),
        PYTHONUNBUFFERED: '1',
      },
    },
  );
  proc.stdout?.on('data', (d) => (out += d.toString()));
  proc.stderr?.on('data', (d) => (out += d.toString()));
  return {
    proc,
    output: () => out,
    stop: () =>
      new Promise((resolve) => {
        if (proc.exitCode !== null) return resolve();
        proc.once('exit', () => resolve());
        proc.kill();
        setTimeout(resolve, 3000);
      }),
  };
}

/** An admin browser socket, collecting everything the server pushes. */
async function adminSocket(request: APIRequestContext) {
  const token = await login(request, 'admin');
  const ws = new WebSocket(`${WS_BASE}/ws/admin?token=${token}`);
  const messages: Json[] = [];
  ws.on('message', (raw) => {
    try {
      messages.push(JSON.parse(raw.toString()));
    } catch {
      /* ignore */
    }
  });
  await new Promise<void>((resolve, reject) => {
    ws.once('open', () => resolve());
    ws.once('error', reject);
  });
  return {
    ws,
    messages,
    async waitFor(pred: (m: Json) => boolean, what: string, ms = 12000): Promise<Json> {
      const deadline = Date.now() + ms;
      while (Date.now() < deadline) {
        const hit = messages.find(pred);
        if (hit) return hit;
        await new Promise((r) => setTimeout(r, 50));
      }
      throw new Error(`the admin socket never saw: ${what}\n  it saw: ${JSON.stringify(messages.map((m) => m.type))}`);
    },
    send: (obj: Json) => ws.send(JSON.stringify(obj)),
    close: () => ws.close(),
  };
}

let board: PretendBoard;
let bridge: RunningBridge | undefined;

test.beforeEach(async () => {
  board = new PretendBoard();
});
test.afterEach(async () => {
  await bridge?.stop();
  bridge = undefined;
  board.stop();
});

test.describe('kiosk bridge — end to end against the real API', () => {
  test.beforeEach(() => {
    expect(espSecret(), 'ESP_WS_SECRET must be set in server/.env for these tests').toBeTruthy();
  });

  test('tells the board the server is up, and asks it for a fresh status report', async () => {
    const port = await board.start();
    bridge = startBridge(port, espSecret()!);

    await board.waitFor((m) => m.type === 'LINK_STATE' && m.server === true, 'LINK_STATE {server:true}');
    await board.waitFor((m) => m.type === 'LINK_STATUS_REQUEST', 'LINK_STATUS_REQUEST after connecting');
  });

  test('a board heartbeat reaches the admin monitor, and the server\'s ACK reaches the board', async ({ request }) => {
    const port = await board.start();
    bridge = startBridge(port, espSecret()!);
    await board.waitFor((m) => m.type === 'LINK_STATE' && m.server === true, 'bridge connected');
    const admin = await adminSocket(request);
    try {
      const uptime = 424242; // a value nothing else would send, so we know it is OURS arriving
      board.send({
        type: 'HEARTBEAT',
        deviceId: 'Kiosk-1',
        uptime,
        freeHeap: 111111,
        slots: [{ slotId: 'S-01', doorOpen: false }],
      });

      // board -> bridge -> /ws/esp -> espHandler -> broadcastToAdmins -> admin
      const health = await admin.waitFor((m) => m.type === 'ESP_HEALTH' && m.uptime === uptime, 'ESP_HEALTH with our uptime');
      expect(health.connected).toBe(true);
      expect(health.freeHeap).toBe(111111);
      // No radio, so no signal strength: the server must record it as absent, not invent it.
      expect(health.rssi, 'the board no longer sends rssi').toBeNull();

      // server -> /ws/esp -> bridge -> board
      await board.waitFor((m) => m.type === 'HEARTBEAT_ACK', 'HEARTBEAT_ACK from the server');
    } finally {
      admin.close();
    }
  });

  test('an admin command reaches the board as the same message', async ({ request }) => {
    const port = await board.start();
    bridge = startBridge(port, espSecret()!);
    await board.waitFor((m) => m.type === 'LINK_STATE' && m.server === true, 'bridge connected');
    const admin = await adminSocket(request);
    try {
      // The server only delivers to a device it currently has registered, so the ACK's success
      // flag is itself proof the bridge is registered as Kiosk-1.
      admin.send({ type: 'REBOOT_ESP' }); // harmless: no slot, no DB change
      const ack = await admin.waitFor((m) => m.type === 'ACK' && m.original === 'REBOOT_ESP', 'ACK for REBOOT_ESP');
      expect(ack.success, 'the server should have found the bridge registered as Kiosk-1').toBe(true);

      const cmd = await board.waitFor((m) => m.type === 'REBOOT', 'REBOOT reaching the board');
      expect(cmd).toEqual({ type: 'REBOOT' });
    } finally {
      admin.close();
    }
  });

  test('a code-entry request gets the server\'s answer routed back to the board', async () => {
    const port = await board.start();
    bridge = startBridge(port, espSecret()!);
    await board.waitFor((m) => m.type === 'LINK_STATE' && m.server === true, 'bridge connected');

    // No order has this code, so the server must answer CODE_REJECTED for this slot. This is the
    // one message that needs a prompt reply, which is why the bridge never replays it late.
    board.send({ type: 'PERSONAL_CODE_ENTERED', slotId: 'S-01', code: 'ZZZ-not-a-real-code' });
    const reply = await board.waitFor((m) => m.type === 'CODE_REJECTED', 'CODE_REJECTED');
    expect(reply.slotId).toBe('S-01');
  });

  test('log noise, cut-off lines and link-layer frames neither crash nor leak through the bridge', async ({ request }) => {
    const port = await board.start();
    bridge = startBridge(port, espSecret()!);
    await board.waitFor((m) => m.type === 'LINK_STATE' && m.server === true, 'bridge connected');
    const admin = await adminSocket(request);
    try {
      // What a real board's UART looks like: boot ROM text, debug prints, a line cut short by a
      // reset, a link-layer frame that must stay local, and raw non-UTF-8 bytes.
      board.raw('ets Jul 29 2019 12:21:46\r\nrst:0x1 (POWERON_RESET)\r\n');
      board.raw('[door] S-01 -> OPEN\r\n');
      board.raw('UT>{"type":"HEARTBEAT","upti'); // cut off, no newline...
      board.raw('\n');                            // ...and now the line ends
      board.send({ type: 'LINK_HELLO', fw: 'x' });
      board.raw(Buffer.from([0xff, 0xfe, 0x00, 0x0a]) as unknown as string);

      // The bridge must still be alive and forwarding afterwards.
      const uptime = 777001;
      board.send({ type: 'HEARTBEAT', deviceId: 'Kiosk-1', uptime, freeHeap: 1, slots: [] });
      await admin.waitFor((m) => m.type === 'ESP_HEALTH' && m.uptime === uptime, 'a valid heartbeat after the noise');
      expect(bridge.proc.exitCode, 'the bridge must not have died').toBeNull();
    } finally {
      admin.close();
    }
  });

  test('with the wrong secret the API refuses the bridge and the board is told the server is down', async () => {
    const port = await board.start();
    bridge = startBridge(port, 'a-wrong-secret-a-wrong-secret');

    await board.waitFor((m) => m.type === 'LINK_STATE' && m.server === false, 'LINK_STATE {server:false}');
    // Give it a few reconnect attempts; it must never claim the server is up.
    await new Promise((r) => setTimeout(r, 4000));
    expect(
      board.received.some((m) => m.type === 'LINK_STATE' && m.server === true),
      'a bridge the API rejected must never tell the board the server is reachable',
    ).toBe(false);
    expect(bridge.proc.exitCode, 'it keeps retrying rather than exiting').toBeNull();
    expect(bridge.output(), 'the secret must never be printed').not.toContain('a-wrong-secret-a-wrong-secret');
  });
});
