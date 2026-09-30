# Decision: the ESP32 talks to the API through the kiosk PC over USB serial, not over WiFi

**Date:** 2026-09-24
**Decided by:** the owner — *"the ESP is at all times connected to the kiosk, just use telemetry
like in the other Project EcoCharge in ESPs"*
**Status:** in effect. Built, tested end to end against a simulated board first, then reflashed
onto and verified against the real ESP32 in the kiosk. **Correction:** an earlier version of
this line claimed the bridge was "running on the real board" at a point in this same session
when the physical board still had the OLD WiFi-based firmware on it — the bridge could not
have been talking to real hardware yet, and that sentence was wrong when written, not just
stale. The real sequence: firmware rewritten and unit/e2e-tested against a TCP-simulated board
(`bridge-e2e.spec.ts`) → committed → only later actually reflashed onto the physical ESP32 →
bridge restarted → confirmed decoding real serial lines (`bridge.log`: "UniThrift board found",
a heartbeat file advancing on real data). Not a security issue — an ordinary overclaim in my
own status line, the exact class of mistake CLAUDE.md §9 ("verify the output, not the status")
exists to catch. Left here, corrected, rather than silently edited away.

## Context

The firmware connected to WiFi (provisioned through a WiFiManager captive portal) and opened a
TLS WebSocket to a hard-coded hostname, `unithrift-api.onrender.com` — the Render deployment that
was deliberately torn down. Two things made that untenable on top of the dead hostname:

- **The board is permanently plugged into the kiosk PC.** It already has power and a data link;
  a radio adds nothing but a failure mode. EcoCharge measured the radio's power draw crashing an
  ESP32 at `phy_init` on the kiosk's USB hub (189 resets in 30 s became 1 once WiFi was removed).
- **The server's public address rotates.** Quick-tunnel hostnames change whenever cloudflared
  restarts; a hostname compiled into firmware means reflashing on every rotation.

The kiosk PC is physically inside the kiosk and already has connectivity, so it can own both
concerns. This is the EcoCharge architecture (`ops/kiosk_bridge.py`), adapted.

## What happens now

```
ESP32 --USB serial--> kiosk PC: unithrift_bridge.py --ws:// over Tailscale--> API /ws/esp
      <-- UT<{json} --                                <-- the same frames --
```

- The board prints one JSON object per line prefixed `UT>`; the bridge sends it to `/ws/esp` as a
  text frame. Every frame the API sends comes back down as `UT<{json}`. **The JSON is exactly the
  message the board used to exchange over the WebSocket, so the server's contract did not change**
  (`CLAUDE.md` §2). Anything without the prefix is log noise and is ignored.
- The bridge is a dumb pipe with three additions: it finds the board's COM port by *asking* (Windows
  re-enumerates USB serial adapters, so a pinned COM number is a bug waiting to happen), it
  reconnects with backoff, and it parks `DOOR_STATE`/`LOCKER_ERROR` events during an outage and
  replays them in order. It never replays `PERSONAL_CODE_ENTERED` (it needs an immediate answer) or
  heartbeats (stale the moment the link drops).
- Two link-layer frames exist only between bridge and board and are never forwarded:
  `LINK_STATE {server:bool}` (drives the status LED: blinking means bridge alive *and* API
  reachable, solid means commands cannot reach the board) and `LINK_STATUS_REQUEST` (asks for a
  fresh `STATUS_REPORT` after every reconnect).
- The bridge connects to the API over the server's **Tailscale IP** (`ws://100.122.239.125:31001`),
  never the public tunnel. That address is stable and the traffic is encrypted and private.
- `HEARTBEAT` no longer carries `rssi`. The server already treated it as optional
  (`espHandler.ts`: `msg.rssi ?? null`).

## Security consequences (fixed as part of this)

Moving off a private LAN onto a server with a public URL made an old finding urgent: **`/ws/esp` had
no authentication** (Phase 0 finding 2). `deviceId` is attacker-chosen, and connecting as `Kiosk-1`
evicts the real connection from `espConnections` and receives its `UNLOCK_SLOT` commands.

- The bridge presents `ESP_WS_SECRET` as `Authorization: Bearer <secret>`. An unauthenticated client
  is refused with a plain 401 during the HTTP upgrade, so no socket ever opens — which matters,
  because closing *after* the upgrade would let the bridge see "open" for a moment on every rejected
  attempt and tell the board the server was up.
- The secret lives in the server's `.env` and the kiosk PC's machine environment. **The board holds
  no server address and no secret**, so rotating either never means reflashing.
- `/ws/esp` and `/ws/camera` are **not** proxied through the shop/admin apps; hardware reaches the
  API directly over Tailscale (Phase 6 §6.1).
- Production now refuses to boot on the published defaults of `CAMERA_WS_SECRET`, `PYTHON_API_KEY`
  and `ADMIN_PASSWORD`, and without `ESP_WS_SECRET`.

## What it bought

Flash use fell from 90% (1,179,412 of 1,310,720 B) to 23.7% (310,104 B) and RAM from 14.7% to 6.3%,
because WiFiManager, ArduinoWebsockets and TLS are gone. That removes the headroom problem the
Phase 4 device-registry and keypad work would otherwise have hit.

## What it costs / limits

- The kiosk PC is now a hard dependency for the locker hardware. If it is off, asleep or has lost
  the tailnet, no unlock command reaches the board. The bridge runs as a `SYSTEM` Scheduled Task with
  a heartbeat-file watchdog, but a powered-off PC cannot be watched from inside itself.
- The kiosk PC's **only** network link is a USB WiFi adapter (Ethernet is disconnected), so it is
  also a single point of failure for the kiosk's connectivity.
- One board per bridge. A second kiosk means a second bridge with its own `--device-id` — the Phase 4
  device registry is what makes that clean.

## Alternatives considered

- **Keep WiFi, point the firmware at the new server.** Rejected: keeps the radio-on-USB-hub failure
  mode and needs a reflash for every address change; the owner asked for the EcoCharge approach.
- **HTTP polling like EcoCharge's `/api/devices/commands`.** Rejected: UniThrift's server is
  WebSocket-based, and a new polling API would be exactly the contract change `CLAUDE.md` §2 forbids
  when a relay of the existing protocol achieves the same thing.

## Tests

- `infra/kiosk/test_bridge_unit.py` — 13 unit tests: framing, noise tolerance, the rule about which
  frames may reach the server, secret-in-header-not-URL.
- `qa/tests/api-audit/bridge-e2e.spec.ts` — a pretend board over TCP (pyserial `socket://`) drives the
  real bridge against the real API and a real admin socket: heartbeat to the monitor (with `rssi`
  null), ACK back to the board, an admin command arriving as the same message, the code-entry round
  trip, log noise and cut-off lines, and a wrong secret.
- `qa/tests/api-audit/websocket.spec.ts` — the old "documented exposure" test, inverted: no secret,
  a wrong secret, a bare secret without `Bearer`, and a secret in the query string are all refused
  with 401 before a socket opens; the right secret is accepted.
- **The real board, end to end, 2026-09-24.** Reflashed the physical ESP32 in the kiosk with
  this firmware (`pio run --target upload`, `Hash of data verified`, `[SUCCESS]`); restarted
  the kiosk PC's bridge Scheduled Task and confirmed `bridge.log` reads "COM3: UniThrift board
  found" within one probe cycle. Once the self-hosted API came up (see `docs/PROGRESS.md`), the
  bridge's own log read "connected to the API" within seconds, and — the decisive check — the
  **API's own log** independently recorded `[ESP32] Kiosk-1 connected` followed by a real
  `HEARTBEAT` line (`RSSI ?dBm up 10m30s heap 348688B`), the `?` for RSSI being exactly the
  no-radio behavior this firmware was built to produce. Real board → real USB serial → real
  bridge → real Tailscale link → real self-hosted API → real database, confirmed from both
  ends independently, not inferred from one side's log alone.
