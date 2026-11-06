"use client";

// Reference: design/references/motion/idle-warning/
// ?view=arrive (the prompt at 15 s, as it lands), ?view=urgent (3 s left: the tick that pulses red, at rest amber) hold the
// gated prompt; ?view=held-urgent draws the urgent tick's first frame statically (QA mode stops animations). ?view=live runs
// the real timing hook (30 s + 15 s) behind a stand-in screen for the works spec's fake clock.

import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";

import { IdlePrompt, useIdleWarning } from "@/components/idle-prompt/idle-prompt";

function Live() {
  const [timeouts, setTimeouts] = useState(0);
  const { left, restart, endNow } = useIdleWarning(() => setTimeouts((n) => n + 1));
  // Set once hydrated (the idle count starts then): the works spec waits for it before moving its fake clock.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return (
    <>
      <h1 className="type-title-1">A kiosk screen</h1>
      <p className="type-body" data-live-timeouts={timeouts} data-live-mounted={mounted ? "" : undefined}>
        timeouts {timeouts}
      </p>
      <IdlePrompt left={left} onStay={restart} onStartOver={endNow} />
    </>
  );
}

function HeldUrgent() {
  // The urgent tick's first frame: the ring red and 8 % larger, the number red.
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 16 }} data-held="urgent">
      <p className="type-body-lg" style={{ fontWeight: 700 }}>
        3 s left: the tick's first frame (settles to amber in 700 ms)
      </p>
      <span
        className="idle-count"
        style={{ borderColor: "var(--color-critical-9)", color: "var(--color-critical-11)", transform: "scale(1.08)", background: "var(--color-paper-1)" }}
      >
        3
      </span>
    </div>
  );
}

function Views() {
  const view = useSearchParams().get("view") ?? "arrive";
  return (
    <main data-harness-ready="" style={{ minHeight: "100vh", padding: 48, background: "var(--color-paper-2)", display: "flex", flexDirection: "column", gap: 24 }}>
      {view === "live" ? (
        <Live />
      ) : view === "held-urgent" ? (
        <HeldUrgent />
      ) : (
        <>
          <h1 className="type-title-1">A kiosk screen behind the prompt</h1>
          <IdlePrompt left={view === "urgent" ? 3 : 15} signedIn onStay={() => {}} onStartOver={() => {}} />
        </>
      )}
    </main>
  );
}

export default function IdleWarningHarness() {
  return (
    <Suspense fallback={null}>
      <Views />
    </Suspense>
  );
}
