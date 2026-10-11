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

// Pulse relay: energise for RELAY_UNLOCK_MS then de-energise
inline void relayUnlock(const String& slotId) {
  int idx = slotToIndex(slotId);
  if (idx < 0) return;
  digitalWrite(RELAY_PINS[idx], relayEnergisedLevel(idx));
  delay(RELAY_UNLOCK_MS);
  digitalWrite(RELAY_PINS[idx], relayIdleLevel(idx));
}

inline void relayLock(const String& slotId) {
  int idx = slotToIndex(slotId);
  if (idx < 0) return;
  digitalWrite(RELAY_PINS[idx], relayIdleLevel(idx));
}

inline void relayUnlockAll() {
  for (int i = 0; i < 6; i++) {
    digitalWrite(RELAY_PINS[i], relayEnergisedLevel(i));
  }
  delay(RELAY_UNLOCK_MS);
  for (int i = 0; i < 6; i++) {
    digitalWrite(RELAY_PINS[i], relayIdleLevel(i));
  }
}
