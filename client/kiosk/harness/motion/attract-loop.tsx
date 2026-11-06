"use client";

// Reference: design/references/motion/attract-loop/
// ?view=slide-0|slide-1|slide-2 holds the loop on one message; ?view=live runs the real loop (a short interval with
// ?ms=) and counts its wakes, for the works spec.

import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";

import { AttractLoop } from "@/components/attract-loop/attract-loop";
import { KIOSK_SLIDES } from "@/components/attract-loop/slides";

function Live({ ms }: { ms: number }) {
  const [wakes, setWakes] = useState(0);
  return (
    <>
      <p className="type-body" data-live-wakes={wakes} style={{ margin: 0 }}>
        wakes {wakes}
      </p>
      <AttractLoop slides={KIOSK_SLIDES} intervalMs={ms} onWake={() => setWakes((n) => n + 1)} />
    </>
  );
}

function Views() {
  const params = useSearchParams();
  const view = params.get("view") ?? "slide-0";
  const ms = Number(params.get("ms") ?? 4500);
  return (
    <main data-harness-ready="" style={{ minHeight: "100vh", padding: 48, background: "var(--color-paper-2)", display: "flex", flexDirection: "column", gap: 32, alignItems: "center" }}>
      {view === "live" ? <Live ms={ms} /> : <AttractLoop slides={KIOSK_SLIDES} start={Number(view.replace("slide-", "")) || 0} paused />}
    </main>
  );
}

export default function AttractLoopHarness() {
  return (
    <Suspense fallback={null}>
      <Views />
    </Suspense>
  );
}
