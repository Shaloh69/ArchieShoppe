"use client";

// Reference: design/references/components/idle-prompt/ (HMRC timeout warning: what will happen and the time left in one
// sentence, one strong "stay", a quieter way out; Ant Design's self-closing modal: the countdown in the sentence, it closes
// itself at the end).
//
// Warns before the kiosk goes back to the start: after `idleMs` without a touch it shows the last `warnMs` as a countdown; a
// touch keeps going, Start over or zero calls onTimeout once (the guard logs a buyer out and goes to /welcome). Its motion
// (the dim, the rise, the tick, the last-5 pulse): design/references/motion/idle-warning/ (idle-prompt.css).

import { useCallback, useEffect, useRef, useState } from "react";

import "./idle-prompt.css";

export const IDLE_MS = 30_000;
export const WARN_MS = 15_000;
/** The last seconds, when each tick pulses red (motion/idle-warning, ref-02's bar turning red near the end). */
export const URGENT_FROM = 5;

/** Idle timing: `warning` is null while counting idle time, else the whole seconds left. */
export function useIdleWarning(onTimeout: () => void, { idleMs = IDLE_MS, warnMs = WARN_MS, enabled = true } = {}) {
  const [left, setLeft] = useState<number | null>(null);
  const deadline = useRef(0);
  const fired = useRef(false);
  const cb = useRef(onTimeout);
  cb.current = onTimeout;

  const restart = useCallback(() => {
    fired.current = false;
    deadline.current = Date.now() + idleMs + warnMs;
    setLeft(null);
  }, [idleMs, warnMs]);

  useEffect(() => {
    if (!enabled) return;
    restart();
    const onActivity = (e: Event) => {
      // A touch on the prompt is its buttons' to answer: restarting here first hid the prompt before Start over's click
      // landed, so Start over never worked (found by the works spec, 2026-11-06).
      if ((e.target as Element | null)?.closest?.("[data-idle-prompt]")) return;
      restart();
    };
    const events: (keyof WindowEventMap)[] = ["pointerdown", "keydown", "touchstart"];
    events.forEach((e) => window.addEventListener(e, onActivity));
    const t = window.setInterval(() => {
      const ms = deadline.current - Date.now();
      if (ms <= 0) {
        if (!fired.current) {
          fired.current = true;
          setLeft(null);
          cb.current();
        }
        return;
      }
      setLeft(ms <= warnMs ? Math.ceil(ms / 1000) : null);
    }, 250);
    return () => {
      window.clearInterval(t);
      events.forEach((e) => window.removeEventListener(e, onActivity));
    };
  }, [enabled, restart, warnMs]);

  const endNow = useCallback(() => {
    if (fired.current) return;
    fired.current = true;
    setLeft(null);
    cb.current();
  }, []);

  return { left, restart, endNow };
}

export interface IdlePromptProps {
  /** Seconds left; null hides the prompt. */
  left: number | null;
  signedIn?: boolean;
  onStay: () => void;
  onStartOver: () => void;
}

export function IdlePrompt({ left, signedIn = false, onStay, onStartOver }: IdlePromptProps) {
  if (left === null) return null;
  return (
    <div className="idle-scrim" data-idle-prompt={left}>
      <div className="idle-card" role="alertdialog" aria-modal="true" aria-labelledby="idle-title" aria-describedby="idle-line">
        {/* Keyed by the second: each number plays its tick, and in the last 5 its red pulse (motion/idle-warning). */}
        <span key={left} className="idle-count" data-urgent={left <= URGENT_FROM ? "" : undefined} aria-hidden>
          {left}
        </span>
        <h2 id="idle-title" className="type-title-1">
          Are you still there?
        </h2>
        <p id="idle-line" className="type-body-lg">
          Going back to the start in <strong>{left} s</strong>.{signedIn ? " You will be logged out." : ""}
        </p>
        <div className="idle-actions">
          <button type="button" className="idle-button idle-primary" data-idle-stay="" onClick={onStay} autoFocus>
            I am still here
          </button>
          <button type="button" className="idle-button idle-secondary" data-idle-start-over="" onClick={onStartOver}>
            Start over
          </button>
        </div>
      </div>
    </div>
  );
}
