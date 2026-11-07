"use client";

// Reference: design/references/components/camera-capture/
// ?view=live|locker|countdown|uploading|failed|unavailable holds a state without a camera (deterministic captures); ?view=real&slot=
// &code=&type= runs the real camera and upload (the works spec feeds it Chromium's fake camera).

import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";

import { CameraCapture, type CaptureState } from "@/components/camera-capture/camera-capture";

function Views() {
  const q = useSearchParams();
  const view = q.get("view") ?? "live";
  const [result, setResult] = useState("");
  const real = view === "real";
  return (
    <main data-harness-ready="" style={{ minHeight: "100vh", padding: 48, background: "var(--color-paper-2)", display: "flex", flexDirection: "column", gap: 24 }}>
      <p className="type-caption">KIOSK COMPONENTS · camera capture · {view}</p>
      <CameraCapture
        slotId={q.get("slot") ?? "S-02"}
        code={q.get("code") ?? "K7Q2MX"}
        captureType={(q.get("type") as "PLACEMENT" | "RETURN") ?? "PLACEMENT"}
        forceState={real ? undefined : (view as CaptureState)}
        countdownFrom={real ? 1 : 3}
        onDone={(r) => setResult(r.skipped ? "skipped" : "captured")}
      />
      <p className="type-body" data-cam-result={result}>
        {result}
      </p>
    </main>
  );
}

export default function CameraCaptureHarness() {
  return (
    <Suspense fallback={null}>
      <Views />
    </Suspense>
  );
}
