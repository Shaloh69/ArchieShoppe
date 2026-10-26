#pragma once
#include <Arduino.h>
#include "config.h"

static const int DOOR_PINS[6] = {
  DOOR_S01, DOOR_S02, DOOR_S03, DOOR_S04, DOOR_S05, DOOR_S06
};

// Reported door states, plus the raw reading being timed for stability
static bool          prevDoorOpen[6]    = {false, false, false, false, false, false};
static unsigned long lastDoorChange[6]  = {0, 0, 0, 0, 0, 0};
static bool          rawDoorOpen[6]     = {false, false, false, false, false, false};
static unsigned long rawSince[6]        = {0, 0, 0, 0, 0, 0};

// A new state is reported only after it has held for DOOR_STABLE_MS, and a slot reports at
// most once per DOOR_MIN_REPORT_MS. The old rule (any change, 50 ms apart) let a floating
// pin send ~25 DOOR_STATE/s; each one is three DB writes, and on 2026-10-26 that exhausted
// the API's connection pool for the whole site. No real door moves faster than this.
#define DOOR_STABLE_MS     200
#define DOOR_MIN_REPORT_MS 1000

inline void doorSensorInit() {
  for (int i = 0; i < 6; i++) {
    // NOTE: GPIO 34, 35, 36 (VP) and 39 (VN) — used for S-03..S-06 — are
    // input-only pins with NO internal pull-up resistors on ESP32.
    // INPUT_PULLUP is silently ignored for these pins; without a physical
    // 10 kΩ pull-up to 3.3 V on each line, the pin will float and produce
    // false door events. Add external pull-ups for DOOR_S03..S06.
    pinMode(DOOR_PINS[i], INPUT_PULLUP);
    // Read initial state (HIGH = open)
    prevDoorOpen[i] = (digitalRead(DOOR_PINS[i]) == HIGH);
    rawDoorOpen[i]  = prevDoorOpen[i];
  }
}

// Returns true if the door for slotIndex is currently open
inline bool isDoorOpen(int slotIndex) {
  if (slotIndex < 0 || slotIndex > 5) return false;
  return (digitalRead(DOOR_PINS[slotIndex]) == HIGH);
}

// Check for state transitions; calls onDoorChange(slotId, isOpen) on change
// S-05 (GPIO 36) and S-06 (GPIO 39) are skipped when DOOR_SKIP_FLOATING is
// defined — those pins have no internal pull-up and will float without an
// external 10 kΩ pull-up resistor. Add the resistors and remove the define.
template<typename Callback>
void pollDoorSensors(Callback onDoorChange) {
  unsigned long now = millis();
  for (int i = 0; i < 6; i++) {
#ifdef DOOR_SKIP_FLOATING
    if (i == 4 || i == 5) continue;  // skip S-05/S-06 until pull-ups are added
#endif
    bool open = isDoorOpen(i);
    if (open != rawDoorOpen[i]) {
      rawDoorOpen[i] = open;
      rawSince[i]    = now;
      continue;
    }
    if (open != prevDoorOpen[i] && (now - rawSince[i]) >= DOOR_STABLE_MS &&
        (now - lastDoorChange[i]) >= DOOR_MIN_REPORT_MS) {
      prevDoorOpen[i]   = open;
      lastDoorChange[i] = now;
      onDoorChange(SLOT_IDS[i], open);
    }
  }
}
