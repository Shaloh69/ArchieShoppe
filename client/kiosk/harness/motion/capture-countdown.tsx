"use client";

// Reference: design/references/motion/capture-countdown/
// Frames: the gated camera capture held on 3, 2 and 1 (no camera: a black feed, deterministic), and a held still of the
// shutter flash at its start. ?live=1&slot=&code= runs the real camera (the works spec feeds Chromium's fake camera), a real
// 3-2-1 and the real upload to POST /api/lockers/:slot/kiosk-capture.

import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";

import { CameraCapture } from "@/components/camera-capture/camera-capture";

function Live() {
  const q = useSearchParams();
  const [result, setResult] = useState("");
  return (
    <>
      <CameraCapture slotId={q.get("slot") ?? "S-02"} code={q.get("code") ?? "K7Q2MX"} captureType="PLACEMENT" countdownFrom={3} onDone={(r) => setResult(r.skipped ? "skipped" : "captured")} />
      <p className="type-body" data-cam-result={result}>
        {result}
      </p>
    </>
  );
}

function Frames() {
  return (
    <>
      <header>
        <p className="type-caption">KIOSK MOTION</p>
        <h1 className="type-title-1" style={{ margin: 0 }}>
          Capture countdown
        </h1>
      </header>
      <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: 32 }}>
        {[3, 2, 1].map((n) => (
          <figure key={n} style={{ margin: 0, display: "flex", flexDirection: "column", gap: 12 }} data-frame={`count-${n}`}>
            <figcaption className="type-body-lg" style={{ fontWeight: 700 }}>
              {n}
            </figcaption>
            <CameraCapture slotId="S-02" code="K7Q2MX" captureType="PLACEMENT" forceState="countdown" countdownFrom={n} onDone={() => {}} />
          </figure>
        ))}
        <figure style={{ margin: 0, display: "flex", flexDirection: "column", gap: 12 }} data-frame="flash">
          <figcaption className="type-body-lg" style={{ fontWeight: 700 }}>
            The shutter, at its flash
          </figcaption>
          <div style={{ position: "relative" }}>
            <CameraCapture slotId="S-02" code="K7Q2MX" captureType="PLACEMENT" forceState="uploading" onDone={() => {}} />
            {/* Held: the flash's first frame (0.85 white over the view), drawn statically because QA mode stops animations. */}
            <span aria-hidden style={{ position: "absolute", inset: 0, bottom: "auto", aspectRatio: "4 / 3", borderRadius: "var(--radius-panel)", background: "#ffffff", opacity: 0.85 }} />
          </div>
        </figure>
      </div>
    </>
  );
}

function Views() {
  const live = useSearchParams().get("live");
  return (
    <main data-harness-ready="" style={{ minHeight: "100vh", padding: 48, background: "var(--color-paper-2)", display: "flex", flexDirection: "column", gap: 32 }}>
      {live ? <Live /> : <Frames />}
    </main>
  );
}

export default function CaptureCountdownHarness() {
  return (
    <Suspense fallback={null}>
      <Views />
    </Suspense>
  );
}
