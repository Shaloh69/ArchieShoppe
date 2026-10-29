#pragma once

// ─── Link to the kiosk PC ────────────────────────────────────────────────────
// The board is permanently USB-connected to the kiosk PC and talks to the API through the
// bridge process running there (infra/kiosk/unithrift_bridge.py). There is no WiFi, no
// server hostname and no TLS in this firmware — see include/serial_link.h for why.
// Server address, credentials and the device secret all live on the PC, so rotating any of
// them never means reflashing this board.
#define LINK_BAUD             115200
#define LINK_MAX_LINE         512      // longest accepted inbound line, bytes
// The bridge sends LINK_STATE every ~5 s; silence for this long means the bridge is gone.
#define LINK_STATE_TIMEOUT_MS 15000

// ─── Device ──────────────────────────────────────────────────────────────────
#define DEVICE_ID       "Kiosk-1"

// ─── Status LED ───────────────────────────────────────────────────────────────
// GPIO 2 is the built-in blue LED on most ESP32 devkits (active-HIGH).
// Change to your board's LED pin if different.
#define LED_PIN         2

// ─── Relay GPIO pins (active-LOW, IN1-IN6 on a 6-channel relay module) ───────
// Each relay controls one locker slot solenoid/motor lock
// Wiring: IN1→GPIO23  IN2→GPIO22  IN3→GPIO21  IN4→GPIO19  IN5→GPIO18  IN6→GPIO5
#define RELAY_S01  23
#define RELAY_S02  22
#define RELAY_S03  21
#define RELAY_S04  19
#define RELAY_S05  18
#define RELAY_S06  5

// ─── Door sensor GPIO pins (magnetic reed switches, NC = normally-closed) ────
// LOW  = door closed (magnet present)
// HIGH = door open   (magnet removed)
#define DOOR_S01  32
#define DOOR_S02  33
#define DOOR_S03  34
#define DOOR_S04  35
#define DOOR_S05  36   // VP (input-only)
#define DOOR_S06  39   // VN (input-only)

// ─── Relay pulse duration ─────────────────────────────────────────────────────
// 5 s per press (owner request 2026-10-29: the kiosk's "Open locker" button). Held without
// blocking (relayTick() in loop), and a press on a locker that is already open is ignored,
// so the solenoid is never held longer than this. Owner confirmed the locks take 5 s.
#define RELAY_UNLOCK_MS 5000  // milliseconds relay stays energised to unlock

// ─── Heartbeat interval ───────────────────────────────────────────────────────
#define HEARTBEAT_INTERVAL_MS 15000
