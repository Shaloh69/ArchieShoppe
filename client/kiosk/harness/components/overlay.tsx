"use client";

// Reference: design/references/components/overlay/
// The "How it works" overlay, one state per ?view= (it covers the whole screen): buy-1, buy-3, buy-4, sell-2, and live (a
// screen with its "How it works" button: closed until pressed, a counter behind it proves taps do not reach the screen).

import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";

import { HowItWorks, TRACKS, type Track } from "@/components/overlay/overlay";

function Fixed({ track, step }: { track: Track; step: number }) {
  // Open on a given step by replaying Next presses after mount: the component owns its step.
  const [open] = useState(true);
  return (
    <div
      ref={(el) => {
        if (!el || el.dataset.replayed) return;
        el.dataset.replayed = "1";
        requestAnimationFrame(() => {
          for (let i = 0; i < step; i++) (document.querySelector("[data-hiw-next]") as HTMLButtonElement | null)?.click();
          el.setAttribute("data-overlay-ready", "");
        });
      }}
    >
      <HowItWorks open={open} onClose={() => {}} initialTrack={track} />
    </div>
  );
}

function Live() {
  const [open, setOpen] = useState(false);
  const [taps, setTaps] = useState(0);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24, padding: 48 }} data-overlay-ready="">
      <h1 className="type-title-1">Welcome</h1>
      <button type="button" className="sh-button" data-live-behind="" data-taps={taps} onClick={() => setTaps((t) => t + 1)} style={{ minHeight: 88 }}>
        A button on the screen behind ({taps})
      </button>
      <button type="button" className="sh-button" data-live-open="" onClick={() => setOpen(true)} style={{ minHeight: 88 }}>
        How it works
      </button>
      <HowItWorks open={open} onClose={() => setOpen(false)} />
    </div>
  );
}

function Views() {
  const view = useSearchParams().get("view") ?? "live";
  const [track, n] = view.split("-") as [Track, string];
  return (
    <main data-harness-ready="" style={{ minHeight: "100vh", background: "var(--color-paper-2)" }}>
      {view === "live" || !TRACKS[track] ? <Live /> : <Fixed track={track} step={Number(n) - 1} />}
    </main>
  );
}

export default function OverlayHarness() {
  return (
    <Suspense fallback={null}>
      <Views />
    </Suspense>
  );
}
