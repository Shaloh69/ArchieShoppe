#pragma once
#include <Arduino.h>
#include "config.h"
#include "led_status.h"

// ─── USB serial link to the kiosk PC ─────────────────────────────────────────
//
// The board has no radio and no server address. It is permanently USB-connected to the
// kiosk PC, and a bridge process there (infra/kiosk/unithrift_bridge.py) owns the
// connection to the API. This file is the board's end of that link.
//
// Framing: one JSON object per line on the console UART, prefixed so it can be told apart
// from ordinary Serial.print() log output sharing the same wire.
//
//     board -> PC    UT>{"type":"HEARTBEAT", ...}
//     PC -> board    UT<{"type":"UNLOCK_SLOT","slotId":"S-01"}
//
// The JSON is EXACTLY the message the board used to exchange over /ws/esp — the bridge is a
// dumb pipe, so the server's WebSocket contract did not change. Anything without the prefix
// is log noise and is ignored by the bridge.
//
// Link-layer messages — these travel only between the bridge and the board and are never
// forwarded to the server:
//     PC -> board    {"type":"LINK_STATE","server":true|false}   every ~5 s; says whether the
//                                                                bridge currently has a live
//                                                                WebSocket to the API
//     PC -> board    {"type":"LINK_STATUS_REQUEST"}              "send me a STATUS_REPORT" —
//                                                                sent after every (re)connect
//                                                                and when probing for the port
//
// Why not WiFi: EcoCharge's kiosk measured the radio's power draw crashing an ESP32 at
// phy_init on the kiosk USB hub, and a rotating tunnel hostname meant reflashing. The PC is
// physically inside the kiosk and already has connectivity, so it owns both concerns.

#define LINK_TX "UT>"
#define LINK_RX "UT<"

// Implemented in main.cpp
void onServerMessage(const char* json);

static char          _linkBuf[LINK_MAX_LINE];
static size_t        _linkLen      = 0;
static bool          _linkOverflow = false;
static unsigned long _bridgeSeenAt = 0;     // millis() of the last LINK_STATE; 0 = never
static bool          _serverUp     = false; // what that LINK_STATE said

inline void linkBegin() {
  // Default RX buffer is 256 B. Commands can arrive in bursts (relayUnlock() no longer
  // blocks, since 2026-10-29, but the loop still does other work), so leave generous room.
  Serial.setRxBufferSize(1024);
  Serial.begin(LINK_BAUD);
}

// Send one message to the server, via the bridge. The whole line goes out in a single write
// so it cannot be interleaved with a log line.
inline void linkSend(const String& json) {
  ledTriggerActivity(); // 3-blink burst on every outbound message
  String line = String(LINK_TX) + json + "\n";
  Serial.print(line);
}

inline void linkNoteState(bool serverUp) {
  _bridgeSeenAt = millis();
  _serverUp     = serverUp;
}

// True only when the bridge is alive AND says the API is reachable. Either half failing means
// commands cannot reach us, which is what the status LED reports.
inline bool linkUp() {
  return _bridgeSeenAt != 0 && (millis() - _bridgeSeenAt) < LINK_STATE_TIMEOUT_MS && _serverUp;
}

// Non-blocking. Call every loop().
inline void linkPoll() {
  while (Serial.available() > 0) {
    char c = (char)Serial.read();
    if (c == '\n') {
      if (!_linkOverflow && _linkLen > 0) {
        _linkBuf[_linkLen] = '\0';
        // Tolerate stray bytes before the prefix (e.g. a half-received earlier line).
        char* p = strstr(_linkBuf, LINK_RX);
        if (p) onServerMessage(p + strlen(LINK_RX));
      }
      _linkLen      = 0;
      _linkOverflow = false;
    } else if (c != '\r') {
      if (_linkLen < LINK_MAX_LINE - 1) _linkBuf[_linkLen++] = c;
      else _linkOverflow = true; // drop the whole oversize line rather than act on a fragment
    }
  }
}
