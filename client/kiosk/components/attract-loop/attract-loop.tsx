"use client";

// Reference: design/references/motion/attract-loop/ (the Yu-Hsin "Pay here" kiosk attract: one short message at a time, each
// with its own picture in the same place, the next one every few seconds, "Touch screen to get started" always under it;
// SimpleBank's ATM idle screen: a calm resting screen with a start pill at the bottom, and on a touch the mark rises and the
// choices come up in turn, then it all settles back to the resting screen when the session ends).
//
// The welcome screen's idle loop. Slides cycle every `intervalMs`; each new one draws its picture in (a small scale-up and
// fade) and then its words (a short rise). The start line under them breathes. A touch anywhere calls onWake once: the
// content lifts away (300 ms) before the caller navigates, so the touch is seen to land. QA mode holds slide 0 still; under
// reduced motion the slides still change, without moving, and the start line stays solid.

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

import "./attract-loop.css";

export interface AttractSlide {
  id: string;
  title: string;
  line: string;
  art: ReactNode;
  /** How long this slide stays (the admin's per-slide duration on /kiosk-ads); intervalMs when absent. */
  durationMs?: number;
}

export const ATTRACT_INTERVAL_MS = 4500;
export const WAKE_MS = 300;

function qaMode() {
  return typeof document !== "undefined" && document.documentElement.getAttribute("data-qa-mode") === "1";
}

export interface AttractLoopProps {
  slides: AttractSlide[];
  intervalMs?: number;
  /** Called once per touch, WAKE_MS after it (the lift-away has played). */
  onWake?: () => void;
  /** Start on this slide (harness frames). */
  start?: number;
  /** Hold the loop on its slide (harness frames, QA mode). */
  paused?: boolean;
  startLabel?: string;
}

export function AttractLoop({ slides, intervalMs = ATTRACT_INTERVAL_MS, onWake, start = 0, paused = false, startLabel = "Touch the screen to start" }: AttractLoopProps) {
  const [index, setIndex] = useState(start % slides.length);
  const [waking, setWaking] = useState(false);
  const woke = useRef(false);

  // One timer per slide, re-armed on every advance, so each slide keeps its own duration.
  const holdMs = slides[index % slides.length]?.durationMs ?? intervalMs;
  useEffect(() => {
    if (paused || waking || slides.length < 2 || qaMode()) return;
    const t = window.setTimeout(() => setIndex((i) => (i + 1) % slides.length), holdMs);
    return () => window.clearTimeout(t);
  }, [paused, waking, slides.length, holdMs, index]);

  // The slide list can change under the loop (the admin's slides arrive after the fallback): stay in range.
  useEffect(() => {
    if (index >= slides.length) setIndex(0);
  }, [index, slides.length]);

  const wake = useCallback(() => {
    if (woke.current) return; // one touch, not two overlapping wakes from a double tap
    woke.current = true;
    setWaking(true);
    window.setTimeout(() => onWake?.(), WAKE_MS);
  }, [onWake]);

  const slide = slides[index % slides.length];
  return (
    <section
      className="aloop"
      data-attract={waking ? "waking" : "idle"}
      data-attract-slide={slide.id}
      aria-roledescription="carousel"
      aria-label="What this kiosk does"
      onPointerDown={wake}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") wake();
      }}
    >
      <div key={slide.id} className="aloop-slide" aria-live="polite">
        <div className="aloop-art">{slide.art}</div>
        <div className="aloop-words">
          <h2 className="aloop-title type-display">{slide.title}</h2>
          <p className="aloop-line type-body-lg">{slide.line}</p>
        </div>
      </div>

      <div className="aloop-dots" aria-hidden>
        {slides.map((s, i) => (
          <span key={s.id} className="aloop-dot" data-on={i === index ? "" : undefined} />
        ))}
      </div>

      <button type="button" className="aloop-start type-body-lg" data-attract-start="" onClick={wake}>
        {startLabel}
      </button>
    </section>
  );
}
