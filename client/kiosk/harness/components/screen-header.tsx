"use client";

// Reference: design/references/components/screen-header/
// Every position of the kiosk header: each buy step, finished, the sell flow, a screen outside a flow, the first step (no
// Back), a long title; and a live cell where Back, Next and Cancel really move the step.

import { useState, type ReactNode } from "react";

import { ScreenHeader } from "@/components/screen-header/screen-header";

const BUY = ["Your code", "Your item", "Confirm", "Open locker"];
const SELL = ["Seller code", "Your locker", "Photo"];

function Cell({ name, label, children }: { name: string; label: string; children: ReactNode }) {
  return (
    <section data-cell={name} style={{ display: "flex", flexDirection: "column", gap: 16, paddingBottom: 32, borderBottom: "1px solid var(--color-paper-6)" }}>
      <p className="type-caption" style={{ color: "var(--color-paper-11)" }}>{label}</p>
      {children}
    </section>
  );
}

function Live() {
  const [step, setStep] = useState(1);
  const [cancelled, setCancelled] = useState(0);
  return (
    <Cell name="live" label="live: Back and Next move the step, Cancel is counted">
      <ScreenHeader steps={BUY} current={step} title={`Step ${step + 1}`} onBack={step > 0 ? () => setStep((s) => s - 1) : undefined} onCancel={() => setCancelled((c) => c + 1)} />
      <button type="button" className="sh-button" data-live-next="" onClick={() => setStep((s) => Math.min(s + 1, BUY.length))}>
        Next
      </button>
      <p className="type-body" data-live-step={step} data-live-cancelled={cancelled}>
        step {step}, cancelled {cancelled}
      </p>
    </Cell>
  );
}

export default function ScreenHeaderHarness() {
  const noop = () => {};
  return (
    <main data-harness-ready="" style={{ display: "flex", flexDirection: "column", gap: 40, padding: 48, background: "var(--color-paper-2)", minHeight: "100vh" }}>
      <header>
        <p className="type-caption">KIOSK COMPONENTS</p>
        <h1 className="type-title-1">Screen header</h1>
      </header>
      <Cell name="buy-1" label="buy, first step: no Back">
        <ScreenHeader steps={BUY} current={0} title="Type your pickup code" description="It is on your order in the UniThrift app." onCancel={noop} />
      </Cell>
      <Cell name="buy-3" label="buy, third step">
        <ScreenHeader steps={BUY} current={2} title="Check and pay" onBack={noop} onCancel={noop} />
      </Cell>
      <Cell name="buy-4" label="buy, last step: the locker opened, no Back">
        <ScreenHeader steps={BUY} current={3} title="Locker S-02 is open" onCancel={noop} cancelLabel="Done" />
      </Cell>
      <Cell name="buy-done" label="finished">
        <ScreenHeader steps={BUY} current={4} title="Enjoy your item" />
      </Cell>
      <Cell name="sell-2" label="sell, second step">
        <ScreenHeader steps={SELL} current={1} title="Your locker is S-05" onBack={noop} onCancel={noop} />
      </Cell>
      <Cell name="none" label="outside a flow: no steps">
        <ScreenHeader title="How UniThrift works" description="Buy, sell and return at this kiosk." onBack={noop} />
      </Cell>
      <Cell name="long" label="a long title wraps, labels stay one line">
        <ScreenHeader steps={BUY} current={1} title="Vintage corduroy trousers, size 30, barely worn, with the original tag" onBack={noop} onCancel={noop} />
      </Cell>
      <Live />
    </main>
  );
}
