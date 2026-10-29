/*
  UniThrift Kiosk — ESP32 Firmware
  Device: Kiosk-1 (hardcoded)

  Transport: USB serial to the kiosk PC. No WiFi.
    The board is permanently plugged into the kiosk PC. A bridge process there
    (infra/kiosk/unithrift_bridge.py) owns the WebSocket to the API and relays messages
    unchanged, so the server's /ws/esp contract is exactly what it always was.
    Framing and rationale: include/serial_link.h.

  Outbound messages (ESP → Server, each sent as a  UT>{json}  line):
    { "type": "DOOR_STATE",         "slotId": "S-01", "doorState": "OPEN"|"CLOSED" }
    { "type": "HEARTBEAT",          "deviceId": "...", "uptime": 120, "freeHeap": 200000, "slots": [...] }
    { "type": "STATUS_REPORT",      "deviceId": "...", "slots": [...] }
    { "type": "PERSONAL_CODE_ENTERED", "slotId": "S-01", "code": "12345" }  // future: keypad
  HEARTBEAT no longer carries "rssi" — there is no radio to measure. The server already treats
  it as optional (espHandler.ts: msg.rssi ?? null).

  Inbound messages (Server → ESP, each arriving as a  UT<{json}  line):
    { "type": "UNLOCK_SLOT",   "slotId": "S-01" }  // sent on CODE_ACCEPTED or admin action
    { "type": "LOCK_SLOT",     "slotId": "S-01" }
    { "type": "REBOOT" }
    { "type": "HEARTBEAT_ACK" }
    { "type": "CODE_REJECTED", "slotId": "S-01" }  // wrong personal code — show error to user
  Link-layer, bridge ↔ board only, never sent to the server:
    { "type": "LINK_STATE", "server": true|false }
    { "type": "LINK_STATUS_REQUEST" }              // answered with a STATUS_REPORT
*/

#include <Arduino.h>
#include <ArduinoJson.h>
#include "config.h"
#include "led_status.h"
#include "relay_control.h"
#include "door_sensor.h"
#include "serial_link.h"

// ─── Timers ───────────────────────────────────────────────────────────────────
static unsigned long lastHeartbeat = 0;
static bool          wasLinked     = false;

// ─── Status report ────────────────────────────────────────────────────────────
static void sendStatusReport() {
  JsonDocument doc;
  doc["type"]     = "STATUS_REPORT";
  doc["deviceId"] = DEVICE_ID;
  JsonArray slots = doc["slots"].to<JsonArray>();
  for (int i = 0; i < 6; i++) {
    JsonObject s = slots.add<JsonObject>();
    s["slotId"]   = SLOT_IDS[i];
    s["doorOpen"] = isDoorOpen(i);
  }
  String out;
  serializeJson(doc, out);
  linkSend(out);
}

// ─── Handle incoming messages (already stripped of the UT< prefix) ───────────
void onServerMessage(const char* json) {
  JsonDocument doc;
  if (deserializeJson(doc, json) != DeserializationError::Ok) return;

  const char* type = doc["type"] | "";

  // Link-layer messages come from the bridge itself, not the server. Handle them before the
  // activity LED burst so the routine 5 s LINK_STATE doesn't make the LED flicker.
  if (strcmp(type, "LINK_STATE") == 0) {
    linkNoteState(doc["server"] | false);
    return;
  }
  if (strcmp(type, "LINK_STATUS_REQUEST") == 0) {
    sendStatusReport();
    return;
  }

  ledTriggerActivity(); // 3-blink burst on every inbound command

  if (strcmp(type, "UNLOCK_SLOT") == 0) {
    String slotId = doc["slotId"] | "";
    bool started = relayUnlock(slotId);
    Serial.printf("[cmd] UNLOCK_SLOT %s %s\n", slotId.c_str(),
                  started ? "open for 5 s" : "ignored: already open or unknown slot");
  } else if (strcmp(type, "LOCK_SLOT") == 0) {
    String slotId = doc["slotId"] | "";
    Serial.printf("[cmd] LOCK_SLOT %s\n", slotId.c_str());
    relayLock(slotId);
  } else if (strcmp(type, "REBOOT") == 0) {
    Serial.println("[cmd] REBOOT");
    delay(500);
    ESP.restart();
  } else if (strcmp(type, "HEARTBEAT_ACK") == 0) {
    // acknowledged — nothing needed
  } else if (strcmp(type, "CODE_REJECTED") == 0) {
    String slotId = doc["slotId"] | "";
    Serial.printf("[cmd] CODE_REJECTED %s\n", slotId.c_str());
    // Burst the LED rapidly so the user knows the code was wrong
    ledTriggerActivity();
  } else {
    Serial.printf("[link] Unknown type: %s\n", type);
  }
}

// ─── Setup ────────────────────────────────────────────────────────────────────
void setup() {
  linkBegin();
  Serial.println("\n[boot] UniThrift Kiosk starting (USB serial link, no WiFi)...");

  ledInit();        // solid on — bridge/server not confirmed yet
  relayInit();
  doorSensorInit();

  // Announce the doors' current state. If the bridge isn't listening yet this is simply
  // lost; it asks again with LINK_STATUS_REQUEST as soon as it connects.
  sendStatusReport();
}

// ─── Loop ─────────────────────────────────────────────────────────────────────
void loop() {
  ledUpdate(); // advance LED state machine — must be first
  relayTick(); // close any locker whose 5 s is up

  linkPoll();

  // Status LED reports whether commands can actually reach us: bridge alive AND server up.
  bool linked = linkUp();
  if (linked != wasLinked) {
    wasLinked = linked;
    ledSetState(linked ? LED_BLINK_2 : LED_SOLID_ON);
  }

  // Poll door sensors and emit state-change events
  pollDoorSensors([](const char* slotId, bool isOpen) {
    JsonDocument doc;
    doc["type"]      = "DOOR_STATE";
    doc["slotId"]    = slotId;
    doc["doorState"] = isOpen ? "OPEN" : "CLOSED";
    String out;
    serializeJson(doc, out);
    Serial.printf("[door] %s -> %s\n", slotId, isOpen ? "OPEN" : "CLOSED");
    linkSend(out);
  });

  // Heartbeat — includes diagnostics so the admin monitor can display live health
  unsigned long now = millis();
  if (now - lastHeartbeat >= HEARTBEAT_INTERVAL_MS) {
    lastHeartbeat = now;
    JsonDocument doc;
    doc["type"]      = "HEARTBEAT";
    doc["deviceId"]  = DEVICE_ID;
    doc["uptime"]    = millis() / 1000;        // seconds since last boot
    doc["freeHeap"]  = ESP.getFreeHeap();     // bytes
    JsonArray slotArr = doc["slots"].to<JsonArray>();
    for (int i = 0; i < 6; i++) {
      JsonObject s = slotArr.add<JsonObject>();
      s["slotId"]   = SLOT_IDS[i];
      s["doorOpen"] = isDoorOpen(i);
    }
    String out;
    serializeJson(doc, out);
    linkSend(out);
  }

  delay(20); // yield — also feeds the TWDT idle task on ESP32 Arduino
}
