"use client";

// Reference: design/references/motion/success-celebration/
// Frames: the rest frame for a pickup and a drop-off, Goodbye, and a still of the burst (rays out, check half drawn: static
// styles, QA mode stops animations). ?live=1 mounts the real component on a press (Play) and Goodbye on a second press, for
// the works spec.

import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";

import { SuccessCelebration } from "@/components/success-celebration/success-celebration";

function Live() {
  const [step, setStep] = useState<"none" | "done" | "goodbye">("none");
  return (
    <>
      <button type="button" className="type-body-lg" data-live-play="" style={{ minHeight: 88, border: "2px solid var(--color-paper-7)", borderRadius: 12 }} onClick={() => setStep(step === "none" ? "done" : "goodbye")}>
        {step === "none" ? "Play" : "Goodbye"}
      </button>
      {step !== "none" && <SuccessCelebration title="Enjoy your item" line="Close the locker door behind you." goodbye={step === "goodbye"} />}
    </>
  );
}

function Burst() {
  // ref-01 at about 600 ms: the circle filled, the rays out and still visible, the check half drawn.
  return (
    <section className="sc" data-success="burst-still">
      <svg viewBox="0 0 240 240" width="240" height="240" aria-hidden style={{ overflow: "visible" }}>
        <g style={{ opacity: 1 }}>
          {Array.from({ length: 8 }, (_, i) => (
            <line key={i} x1="120" y1="10" x2="120" y2="28" transform={`rotate(${i * 45} 120 120)`} stroke="var(--color-positive-9)" strokeWidth="8" strokeLinecap="round" />
          ))}
        </g>
        <circle cx="120" cy="120" r="76" fill="var(--color-positive-9)" />
        <path d="M86 122 L110 146 L156 98" fill="none" stroke="#ffffff" strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="110" strokeDashoffset="55" />
      </svg>
    </section>
  );
}

function Frames() {
  return (
    <>
      <header>
        <p className="type-caption">KIOSK MOTION</p>
        <h1 className="type-title-1" style={{ margin: 0 }}>
          Success celebration
        </h1>
      </header>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 48, alignItems: "start" }}>
        <figure style={{ margin: 0 }} data-frame="burst">
          <figcaption className="type-body-lg" style={{ fontWeight: 700, marginBottom: 16 }}>
            Mid-burst (about 600 ms)
          </figcaption>
          <Burst />
        </figure>
        <figure style={{ margin: 0 }} data-frame="goodbye">
          <figcaption className="type-body-lg" style={{ fontWeight: 700, marginBottom: 16 }}>
            Goodbye
          </figcaption>
          <SuccessCelebration title="" goodbye />
        </figure>
      </div>
      <figure style={{ margin: 0 }} data-frame="pickup">
        <figcaption className="type-body-lg" style={{ fontWeight: 700, marginBottom: 16 }}>
          At rest: an item picked up
        </figcaption>
        <SuccessCelebration title="Enjoy your item" line="Close the locker door behind you." />
      </figure>
      <figure style={{ margin: 0 }} data-frame="dropoff">
        <figcaption className="type-body-lg" style={{ fontWeight: 700, marginBottom: 16 }}>
          At rest: an item dropped off
        </figcaption>
        <SuccessCelebration title="Your item is in locker S-03" line="Close the door. Follow it under My listings on the website." />
      </figure>
    </>
  );
}

function Views() {
  const live = useSearchParams().get("live");
  return (
    <main data-harness-ready="" style={{ minHeight: "100vh", padding: 48, background: "var(--color-paper-2)", display: "flex", flexDirection: "column", gap: 40 }}>
      {live ? <Live /> : <Frames />}
    </main>
  );
}

export default function SuccessCelebrationHarness() {
  return (
    <Suspense fallback={null}>
      <Views />
    </Suspense>
  );
}
