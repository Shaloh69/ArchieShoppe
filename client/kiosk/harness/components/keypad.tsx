"use client";

// Reference: design/references/components/keypad/
// Every state of the kiosk keypad and its code slots, plus a live cell: type a code (on screen or a USB keyboard) and check it
// against the real API without opening a locker (open:false).

import { useEffect, useState, type ReactNode } from "react";

import { CodeSlots, Keypad } from "@/components/keypad/keypad";
import { ordersApi } from "@/lib/api-client";

function Cell({ name, label, children }: { name: string; label: string; children: ReactNode }) {
  return (
    <section data-cell={name} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <p className="type-caption" style={{ color: "var(--color-paper-11)" }}>{label}</p>
      {children}
    </section>
  );
}

function Live() {
  const [code, setCode] = useState("");
  const [state, setState] = useState<"typing" | "checking" | "wrong">("typing");
  const [result, setResult] = useState("");
  // Set once hydrated: a key pressed before this reaches no listener (tests wait for it).
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const check = async () => {
    setState("checking");
    try {
      const { order } = await ordersApi.verifyPersonalCode(code, false);
      setResult(`Order for locker ${order.slotId}`);
      setState("typing");
    } catch (e) {
      setResult((e as Error).message);
      setState("wrong");
    }
  };
  return (
    <Cell name="live" label="live: type a code and check it against the API (no locker opens)">
      <CodeSlots value={code} state={state} />
      <Keypad
        value={code}
        onChange={(v) => {
          setCode(v);
          setState("typing");
          setResult("");
        }}
        disabled={state === "checking"}
        onSubmit={check}
      />
      <button type="button" className="keypad-key" data-live-check="" disabled={code.length < 6 || state === "checking"} onClick={check} style={{ minHeight: 88 }}>
        Check code
      </button>
      <p className="type-body" data-live-result={result} data-live-mounted={mounted ? "" : undefined} role="status">
        {result}
      </p>
    </Cell>
  );
}

export default function KeypadHarness() {
  return (
    <main data-harness-ready="" style={{ display: "flex", flexDirection: "column", gap: 56, padding: 48, background: "var(--color-paper-2)", minHeight: "100vh" }}>
      <header>
        <p className="type-caption">KIOSK COMPONENTS</p>
        <h1 className="type-title-1">Keypad</h1>
      </header>
      <Cell name="empty" label="empty: six slots, the first marked">
        <CodeSlots value="" />
        <Keypad value="" onChange={() => {}} hardwareKeys={false} />
      </Cell>
      <Cell name="typing" label="typing: three in">
        <CodeSlots value="K7Q" />
      </Cell>
      <Cell name="full" label="full: keys off, Clear and Delete on">
        <CodeSlots value="K7Q2MX" />
        <Keypad value="K7Q2MX" onChange={() => {}} hardwareKeys={false} />
      </Cell>
      <Cell name="checking" label="checking: everything off">
        <CodeSlots value="K7Q2MX" state="checking" />
      </Cell>
      <Cell name="wrong" label="wrong code: red slots, the code kept to correct">
        <CodeSlots value="K7Q2MW" state="wrong" />
      </Cell>
      <Cell name="locked" label="locked: the keypad disabled (too many tries)">
        <Keypad value="" onChange={() => {}} disabled hardwareKeys={false} />
      </Cell>
      <Live />
    </main>
  );
}
