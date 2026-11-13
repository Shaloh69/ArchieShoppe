"use client";

// Reference: design/references/components/overlay/ (Ant Design Tour: one step per card over a dimmed screen, dots, a strong
// Next, a close X; Driver.js: Previous and Next as two equal large buttons, Previous off on the first step).
//
// "How it works" on the kiosk: a full-screen overlay explaining the whole visit before it starts. Opened only from a visible
// button (a shared device: never shown by itself, nothing remembered). Copy follows today's real flow: codes are typed here,
// the locker opens when Open locker is pressed at it, for 5 seconds.

import { useEffect, useRef, useState } from "react";

import "./overlay.css";

export type Track = "buy" | "sell";

interface Step {
  title: string;
  body: string;
}

export const TRACKS: Record<Track, { label: string; steps: Step[] }> = {
  buy: {
    label: "Buying",
    steps: [
      { title: "Paid on your phone?", body: "Tap Buy and type the six-character pickup code from your order." },
      { title: "Not paid yet?", body: "Log in here, pick an item and pay from your wallet. Your pickup code appears at once." },
      { title: "Stand at your locker", body: "The screen names your locker. Press Open locker when you are in front of it: the door unlocks for 5 seconds." },
      { title: "Take it and close the door", body: "That is the whole pickup. Keep your code: it opens the same locker if you return the item for a refund." },
    ],
  },
  sell: {
    label: "Selling",
    steps: [
      { title: "List it on your phone first", body: "List the item and rent a locker in UniThrift on your phone, then come to the kiosk." },
      { title: "Type your seller code", body: "It is on the listing under My listings. The screen names the locker that is yours." },
      { title: "Put the item in", body: "Press Open locker, place the item inside and close the door. It is photographed on drop-off for buyers to see." },
      { title: "Get paid when it is collected", body: "When the buyer takes it from the locker, your price lands in your wallet." },
    ],
  },
};

export interface HowItWorksProps {
  open: boolean;
  onClose: () => void;
  initialTrack?: Track;
}

export function HowItWorks({ open, onClose, initialTrack = "buy" }: HowItWorksProps) {
  const [track, setTrack] = useState<Track>(initialTrack);
  const [step, setStep] = useState(0);
  const panel = useRef<HTMLDivElement>(null);

  // The parent hands in a new onClose on every render (the Welcome screen re-renders on every touch). It must never be a reason to
  // reset the tour: that put the step back at 1 on each tap of Next. So the reset runs only when the overlay opens (or its track
  // changes), and the Escape listener reads onClose through a ref.
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    setTrack(initialTrack);
    setStep(0);
    panel.current?.focus();
  }, [open, initialTrack]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeRef.current();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (!open) return null;
  const steps = TRACKS[track].steps;
  const last = step === steps.length - 1;
  const s = steps[step];

  return (
    <div className="hiw-scrim" data-overlay="open" data-track={track} data-step={step + 1}>
      <div className="hiw-panel" role="dialog" aria-modal="true" aria-labelledby="hiw-title" tabIndex={-1} ref={panel}>
        <div className="hiw-top">
          <div className="hiw-tracks" role="tablist" aria-label="What do you want to do?">
            {(Object.keys(TRACKS) as Track[]).map((t) => (
              <button
                key={t}
                type="button"
                role="tab"
                aria-selected={t === track}
                className="hiw-track"
                data-hiw-track={t}
                onClick={() => {
                  setTrack(t);
                  setStep(0);
                }}
              >
                {TRACKS[t].label}
              </button>
            ))}
          </div>
          <button type="button" className="hiw-close" data-hiw-close="" aria-label="Close" onClick={onClose}>
            <svg viewBox="0 0 24 24" width="40" height="40" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </div>

        <div className="hiw-art" aria-hidden>
          <span className="hiw-art-number">{step + 1}</span>
        </div>

        <div className="hiw-text" aria-live="polite">
          <p className="type-body text-paper-11" data-hiw-count="">
            Step {step + 1} of {steps.length}
          </p>
          <h2 id="hiw-title" className="type-title-1">
            {s.title}
          </h2>
          <p className="type-body-lg">{s.body}</p>
        </div>

        <div className="hiw-dots" aria-hidden>
          {steps.map((_, i) => (
            <span key={i} className="hiw-dot" data-on={i === step ? "" : undefined} />
          ))}
        </div>

        <div className="hiw-actions">
          <button type="button" className="hiw-button hiw-secondary" data-hiw-prev="" disabled={step === 0} onClick={() => setStep((n) => n - 1)}>
            Previous
          </button>
          <button type="button" className="hiw-button hiw-primary" data-hiw-next="" onClick={() => (last ? onClose() : setStep((n) => n + 1))}>
            {last ? "Got it" : "Next"}
          </button>
        </div>
      </div>
    </div>
  );
}
