"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/** How long the lock stays powered per press; matches the firmware's RELAY_UNLOCK_MS. */
export const OPEN_SECONDS = 5;

export type OpenLockerState = "ready" | "sending" | "open" | "unreachable";

/**
 * The kiosk's "Open locker" button (owner request 2026-10-29): a code is checked first
 * without opening anything, and the locker only opens when the person presses the button.
 * Each press asks the server to send UNLOCK_SLOT; the board powers the lock for 5 s and
 * ignores presses while it is open, and so does this hook (the button is disabled for the
 * countdown). There is no door sensor to confirm the door moved (the door pins float), so
 * "open" means "the unlock reached the board and the lock is powered", and the screen says
 * so in those words.
 *
 * `sendOpen` resolves to the server's `unlocked` (false = no board connected) and throws
 * on a rejected code.
 */
export function useOpenLocker(sendOpen: () => Promise<boolean>) {
  const [state, setState] = useState<OpenLockerState>("ready");
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [opens, setOpens] = useState(0);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearInterval(timer.current), []);

  const press = useCallback(async () => {
    if (state === "sending" || state === "open") return;
    setState("sending");
    let reached = false;
    try {
      reached = await sendOpen();
    } catch {
      reached = false;
    }
    if (!reached) {
      setState("unreachable");
      return;
    }
    setOpens((n) => n + 1);
    setSecondsLeft(OPEN_SECONDS);
    setState("open");
    window.clearInterval(timer.current);
    timer.current = window.setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          window.clearInterval(timer.current);
          setState("ready");
          return 0;
        }
        return s - 1;
      });
    }, 1000);
  }, [sendOpen, state]);

  return { state, secondsLeft, opens, press };
}
