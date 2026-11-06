"use client";

// Reference: design/references/motion/code-entry-feedback/
// Frames: the code slots typed (three in), rejected and accepted, at rest. ?live=1 drives the real Keypad and CodeSlots
// against the real pickup-code check (ordersApi.verifyPersonalCode with open:false: no locker opens): a wrong code shakes,
// tints red and clears after WRONG_CLEAR_MS; a real one turns green.

import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";

import { CodeSlots, Keypad, WRONG_CLEAR_MS, type SlotsState } from "@/components/keypad/keypad";
import { ordersApi } from "@/lib/api-client";

function Live() {
  const [code, setCode] = useState("");
  const [state, setState] = useState<SlotsState>("typing");
  const [result, setResult] = useState("");
  // Set once hydrated: a key pressed before this reaches no listener (tests wait for it).
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const check = async () => {
    setState("checking");
    try {
      const { order } = await ordersApi.verifyPersonalCode(code, false);
      setResult(`Order for locker ${order.slotId}`);
      setState("accepted");
    } catch (e) {
      setResult((e as Error).message);
      setState("wrong");
      // The wrong code clears after its shake, so the next try starts empty (ref-01).
      window.setTimeout(() => {
        setCode("");
        setState("typing");
      }, WRONG_CLEAR_MS);
    }
  };
  return (
    <div data-live-code="" style={{ display: "flex", flexDirection: "column", gap: 32 }}>
      <CodeSlots value={code} state={state} />
      <Keypad
        value={code}
        onChange={(v) => {
          setCode(v);
          setState("typing");
          setResult("");
        }}
        onSubmit={check}
        disabled={state === "checking" || state === "accepted"}
      />
      <button type="button" className="keypad-key keypad-quiet" data-live-check="" disabled={code.length < 6 || state !== "typing"} onClick={check}>
        Check code
      </button>
      <p className="type-body" data-live-result={result} data-live-mounted={mounted ? "" : undefined} role="status">
        {result}
      </p>
    </div>
  );
}

function Frames() {
  return (
    <>
      <header>
        <p className="type-caption">KIOSK MOTION</p>
        <h1 className="type-title-1" style={{ margin: 0 }}>
          Code entry feedback
        </h1>
      </header>
      {(
        [
          ["Typed: the newest box pops", "K7Q", "typing"],
          ["Rejected: shake, red", "K7Q2MW", "wrong"],
          ["Accepted: green, one by one", "K7Q2MX", "accepted"],
        ] as const
      ).map(([label, value, state]) => (
        <section key={state} style={{ display: "flex", flexDirection: "column", gap: 16 }} data-frame={state}>
          <h2 className="type-title-3" style={{ margin: 0 }}>
            {label}
          </h2>
          <CodeSlots value={value} state={state} />
        </section>
      ))}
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

export default function CodeEntryFeedbackHarness() {
  return (
    <Suspense fallback={null}>
      <Views />
    </Suspense>
  );
}
