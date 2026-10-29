#pragma once
#include <Arduino.h>
#include "config.h"

// Maps slot string "S-01"..."S-06" to relay GPIO
static const int RELAY_PINS[6] = {
  RELAY_S01, RELAY_S02, RELAY_S03, RELAY_S04, RELAY_S05, RELAY_S06
};

static const char* SLOT_IDS[6] = {
  "S-01", "S-02", "S-03", "S-04", "S-05", "S-06"
};

// Per-channel polarity, kept configurable in case a future module swap genuinely needs
// it — but measurement (2026-10-08, multimeter on the actual IN pin) showed ALL SIX
// channels are active-LOW, S-05/S-06 (separate single-channel modules) included: IN
// driven LOW -> relay energised; IN floating (module's own pull-up) -> de-energised.
// An earlier guess that S-05/S-06 were active-HIGH was wrong and caused exactly the
// "stuck energised" symptom it was meant to fix — holding idle at LOW permanently
// energises an active-LOW relay. The original "opens on connecting the wire" report was
// most likely contact bounce from hot-plugging a live signal wire, not a polarity bug.
static const bool RELAY_ACTIVE_LOW[6] = {
  true, true, true, true, true, true,
};

inline int slotToIndex(const String& slotId) {
  for (int i = 0; i < 6; i++) {
    if (slotId == SLOT_IDS[i]) return i;
  }
  return -1;
}

inline int relayEnergisedLevel(int idx) { return RELAY_ACTIVE_LOW[idx] ? LOW : HIGH; }
inline int relayIdleLevel(int idx)      { return RELAY_ACTIVE_LOW[idx] ? HIGH : LOW; }

inline void relayInit() {
  for (int i = 0; i < 6; i++) {
    pinMode(RELAY_PINS[i], OUTPUT);
    digitalWrite(RELAY_PINS[i], relayIdleLevel(i)); // off, whichever polarity this channel needs
  }
}

// When each channel's current unlock ends (millis()); 0 = closed. Non-blocking since
// 2026-10-29: the old relayUnlock() held the whole loop in delay(), which at 5 s would
// stall heartbeats, door events and serial reads for the whole time.
static unsigned long relayOpenUntil[6] = {0, 0, 0, 0, 0, 0};

inline bool relayIsOpen(int idx) { return relayOpenUntil[idx] != 0; }

// Energise for RELAY_UNLOCK_MS. Returns false (and does nothing) if this locker is already
// open, so repeated presses cannot keep the solenoid powered past RELAY_UNLOCK_MS.
inline bool relayUnlock(const String& slotId) {
  int idx = slotToIndex(slotId);
  if (idx < 0 || relayIsOpen(idx)) return false;
  digitalWrite(RELAY_PINS[idx], relayEnergisedLevel(idx));
  relayOpenUntil[idx] = millis() + RELAY_UNLOCK_MS;
  if (relayOpenUntil[idx] == 0) relayOpenUntil[idx] = 1; // 0 means closed
  return true;
}

inline void relayLock(const String& slotId) {
  int idx = slotToIndex(slotId);
  if (idx < 0) return;
  digitalWrite(RELAY_PINS[idx], relayIdleLevel(idx));
  relayOpenUntil[idx] = 0;
}

// Call every loop(): closes each channel whose time is up.
inline void relayTick() {
  unsigned long now = millis();
  for (int i = 0; i < 6; i++) {
    if (relayOpenUntil[i] != 0 && (long)(now - relayOpenUntil[i]) >= 0) {
      digitalWrite(RELAY_PINS[i], relayIdleLevel(i));
      relayOpenUntil[i] = 0;
    }
  }
}

inline void relayUnlockAll() {
  for (int i = 0; i < 6; i++) relayUnlock(String(SLOT_IDS[i]));
}
