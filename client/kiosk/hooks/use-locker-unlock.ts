"use client";

import { useEffect, useState } from "react";
import { lockersApi } from "@/lib/api-client";

/**
 * Phase 3 §3.4 — real-time locker-unlock state, driven by actual backend data rather than
 * a fixed-duration fake animation. The ESP32 protocol has no per-command "relay fired" ack
 * (esp32/unithrift_kiosk/include/relay_control.h's relayUnlock() just pulses and returns);
 * the only real confirmation is the door sensor's own DOOR_STATE event, which the server
 * turns into the slot's `status` field (espHandler.ts). `LOCKER_UPDATE` itself is only
 * broadcast to authenticated admin WS connections (broadcastToAdmins) — the kiosk's
 * sell/buy/return flows are deliberately unauthenticated ("the code is the credential"),
 * so they have no token to open that channel with. Rather than widen that broadcast to an
 * unauthenticated audience (a real WS contract change — CLAUDE.md §2 says propose, don't
 * add silently), this polls the already-public, already-existing `GET /api/lockers/:slotId`
 * that `lockersApi.getSlot` already wraps — zero contract change. Full reasoning:
 * docs/decisions/locker-unlock-animation-sync.md.
 */

export type LockerUnlockPollState = "opening" | "confirmed" | "unconfirmed";

interface UseLockerUnlockOptions {
  pollIntervalMs?: number;
  timeoutMs?: number;
}

const DEFAULT_POLL_INTERVAL_MS = 1500;
const DEFAULT_TIMEOUT_MS = 20000;

/**
 * @param dispatched Whether the unlock command was actually sent to a connected ESP32
 *   (verify-seller-code / verify-personal-code's own `unlocked` field). Polling only
 *   starts once this is true — a command that never reached the board has nothing to
 *   confirm.
 */
export function useLockerUnlock(
  slotId: string,
  dispatched: boolean,
  options?: UseLockerUnlockOptions,
): LockerUnlockPollState {
  const { pollIntervalMs = DEFAULT_POLL_INTERVAL_MS, timeoutMs = DEFAULT_TIMEOUT_MS } =
    options ?? {};
  const [state, setState] = useState<LockerUnlockPollState>("opening");

  useEffect(() => {
    if (!dispatched || !slotId) return;

    setState("opening");
    let cancelled = false;
    let timer: number | undefined;
    const startedAt = Date.now();
    // Baseline status at the moment this unlock was dispatched — we're watching for a
    // TRANSITION into UNLOCKED, not a snapshot read, so a slot already sitting at
    // UNLOCKED from some earlier, unrelated session doesn't read as false confirmation.
    let prevStatus: string | null = null;

    const poll = async () => {
      try {
        const res = await lockersApi.getSlot(slotId);
        if (cancelled) return;
        const current = res.slot.status;
        if (prevStatus !== null && prevStatus !== "UNLOCKED" && current === "UNLOCKED") {
          setState("confirmed");
          return;
        }
        prevStatus = current;
      } catch {
        // A transient fetch error shouldn't flip the UI to a false state — just keep polling.
      }

      if (cancelled) return;
      if (Date.now() - startedAt >= timeoutMs) {
        setState("unconfirmed");
        return;
      }
      timer = window.setTimeout(poll, pollIntervalMs);
    };

    // Poll immediately (not after a delay) so the baseline read happens as close to
    // dispatch time as possible — this is what makes the transition check above reliable.
    // A delayed first read is exactly what let a real transition slip in before the hook
    // ever saw the pre-transition status (caught live while verifying this against a real
    // server, not assumed correct from reading the code).
    poll();

    return () => {
      cancelled = true;
      if (timer) window.clearTimeout(timer);
    };
  }, [slotId, dispatched, pollIntervalMs, timeoutMs]);

  return state;
}
