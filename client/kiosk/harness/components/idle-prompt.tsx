"use client";

// Reference: design/references/components/idle-prompt/
// ?view=warn-15|warn-5|signed-in holds the prompt; ?view=live runs the real timing hook (30 s idle, 15 s warning) and counts
// its timeouts (the works spec drives it with a fake clock).

import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";

import { IdlePrompt, useIdleWarning } from "@/components/idle-prompt/idle-prompt";

function Live() {
  const [timeouts, setTimeouts] = useState(0);
  const { left, restart, endNow } = useIdleWarning(() => setTimeouts((n) => n + 1));
  return (
    <>
      <h1 className="type-title-1">A kiosk screen</h1>
      <button type="button" className="idle-button idle-secondary" data-live-touch="" style={{ minHeight: 88 }}>
        Something on the screen
      </button>
      <p className="type-body" data-live-timeouts={timeouts}>
        timeouts {timeouts}
      </p>
      <IdlePrompt left={left} onStay={restart} onStartOver={endNow} />
    </>
  );
}

function Views() {
  const view = useSearchParams().get("view") ?? "live";
  return (
    <main data-harness-ready="" style={{ minHeight: "100vh", padding: 48, background: "var(--color-paper-2)", display: "flex", flexDirection: "column", gap: 24 }}>
      {view === "live" ? <Live /> : <IdlePrompt left={view === "warn-5" ? 5 : 15} signedIn={view === "signed-in"} onStay={() => {}} onStartOver={() => {}} />}
    </main>
  );
}

export default function IdlePromptHarness() {
  return (
    <Suspense fallback={null}>
      <Views />
    </Suspense>
  );
}
