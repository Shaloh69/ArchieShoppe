"use client";

// Reference: design/references/components/top-up-form/
//
// Harness for the shop's top-up form: empty, a chip chosen, a typed amount, below the minimum, above
// the maximum, not a number, too many decimals, sending, refused (409, 503, offline), and the receipt.
// Live: ?live=topup draws the real form for the signed-in account (GET /api/wallet/payment-options,
// POST /api/wallet/top-up).

import { useEffect, useState, type ReactNode } from "react";

import { ProofForm } from "@/components/top-up-form/proof-form";
import { LiveTopUpForm, TopUpForm, TopUpReceipt, type TopUpOptions } from "@/components/top-up-form/top-up-form";
import { useAuth } from "@/contexts/auth-context";
import type { ApiTopUpResponse } from "@/lib/api-client";

const CONFIRM = "Usually within a few hours on school days";
const OPTIONS: TopUpOptions = { minAmount: 100, maxAmount: 10000, channel: "GCash", accountName: "UniThrift Shop", accountNumber: "0917 000 0000", confirmWindow: CONFIRM };

const RECEIPT: ApiTopUpResponse = {
  paymentMode: "MANUAL",
  status: "AWAITING_CONFIRMATION",
  id: "frame-receipt",
  checkoutSessionId: "UT-7KQ4MX",
  checkoutUrl: null,
  amount: 500,
  instructions: { amount: 500, currency: "PHP", channel: "GCash", accountName: "UniThrift Shop", accountNumber: "0917 000 0000", confirmWindow: CONFIRM, reference: "UT-7KQ4MX" },
};

const never = () => new Promise<ApiTopUpResponse>(() => {});
const QR = "/harness/proofs/qr.png";
const neverSend = () => new Promise<void>(() => {});
const SCREENSHOT = () => new File([new Uint8Array([137, 80, 78, 71])], "receipt.png", { type: "image/png" });

/** A proof form that fills itself and presses send once, so its state is drawn without a click from the capture. */
function ProofPressed({ id, label, reference, withFile, onSend, rejectedReason }: { id: string; label: string; reference: string; withFile: boolean; onSend: () => Promise<void>; rejectedReason?: string }) {
  useEffect(() => {
    const root = document.querySelector(`[data-frame="${id}"]`);
    const input = root?.querySelector<HTMLInputElement>('input[name="gcashReference"]');
    const file = root?.querySelector<HTMLInputElement>('input[name="proof"]');
    if (input) {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(input, reference);
      input.dispatchEvent(new Event("input", { bubbles: true }));
    }
    if (file && withFile) {
      const dt = new DataTransfer();
      dt.items.add(SCREENSHOT());
      file.files = dt.files;
      file.dispatchEvent(new Event("change", { bubbles: true }));
    }
    setTimeout(() => root?.querySelector<HTMLButtonElement>("[data-proof-submit]")?.click(), 50);
  }, [id, reference, withFile]);
  return (
    <Frame id={id} label={label}>
      <ProofForm data-proof-for={id} onSend={onSend} rejectedReason={rejectedReason} />
    </Frame>
  );
}
const refuse = (status: number, message: string) => () => Promise.reject(Object.assign(new Error(message), { status }));

function Frame({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-sp-3" data-frame={id}>
      <span className="type-caption text-paper-11">{label}</span>
      {children}
    </div>
  );
}

/** A frame that presses its own submit once, so its state is drawn without a click from the capture. */
function Pressed({ id, label, amount, onRequest }: { id: string; label: string; amount: string; onRequest: () => Promise<ApiTopUpResponse> }) {
  useEffect(() => {
    document.querySelector<HTMLButtonElement>(`[data-frame="${id}"] [data-top-up-submit]`)?.click();
  }, [id]);
  return (
    <Frame id={id} label={label}>
      <TopUpForm options={OPTIONS} initialAmount={amount} onRequest={onRequest} />
    </Frame>
  );
}

function LiveCell() {
  const { user, loading } = useAuth();
  if (loading) return <p className="type-body-sm text-paper-11">Reading who is signed in…</p>;
  if (!user) return <p className="type-body-sm" data-live-topup-cell="out">Nobody is signed in.</p>;
  return (
    <div data-live-topup-cell="in">
      <LiveTopUpForm />
    </div>
  );
}

export default function TopUpFormHarness() {
  const [live, setLive] = useState<string | null>(null);
  useEffect(() => {
    setLive(new URLSearchParams(window.location.search).get("live"));
  }, []);

  return (
    <main data-harness-ready className="surface-default min-h-screen px-sp-4 py-sp-8 text-paper-12">
      <header className="mb-sp-7 max-w-3xl">
        <p className="type-body-sm mb-sp-2 font-semibold uppercase tracking-wide text-paper-11">Shop components</p>
        <h1 className="type-title-1 mb-sp-3">Top-up form</h1>
        <p className="type-body text-paper-11">
          A request to add money by GCash. The reference is the headline of the result, and the wallet changes only
          when an admin approves it.
        </p>
      </header>

      {live === "topup" ? (
        <section aria-labelledby="live" className="mb-sp-8">
          <h2 id="live" className="type-title-2 mb-sp-4">
            Live: the real API
          </h2>
          <LiveCell />
        </section>
      ) : (
        <section aria-labelledby="states" className="mb-sp-8">
          <h2 id="states" className="type-title-2 mb-sp-4">
            States
          </h2>
          <div className="grid gap-sp-8">
            <Frame id="empty" label="empty">
              <TopUpForm options={OPTIONS} onRequest={never} />
            </Frame>
            <Frame id="chip" label="a chip chosen: it fills the field and shows pressed">
              <TopUpForm options={OPTIONS} initialAmount="500" onRequest={never} />
            </Frame>
            <Frame id="typed" label="a typed amount that is not a preset">
              <TopUpForm options={OPTIONS} initialAmount="750.50" onRequest={never} />
            </Frame>
            <Pressed id="below" label="below the minimum" amount="50" onRequest={never} />
            <Pressed id="above" label="above the maximum" amount="12000" onRequest={never} />
            <Pressed id="words" label="not a number" amount="five hundred" onRequest={never} />
            <Pressed id="decimals" label="more than two decimals" amount="500.555" onRequest={never} />
            <Pressed id="sending" label="sending: the field and chips off, the action busy" amount="500" onRequest={never} />
            <Pressed id="full" label="refused: three requests already wait (409)" amount="500" onRequest={refuse(409, "You already have 3 top-up requests waiting. Wait for an admin to approve one first.")} />
            <Pressed id="unset" label="refused: no payment account set up (503)" amount="500" onRequest={refuse(503, "Top-ups are not available right now")} />
            <Pressed id="offline" label="offline" amount="500" onRequest={() => Promise.reject(Object.assign(new Error("Failed to fetch"), { status: 0 }))} />
            <Frame id="receipt" label="the receipt after a request">
              <TopUpForm options={OPTIONS} receipt={RECEIPT} onRequest={never} />
            </Frame>
            <Frame id="receipt-qr" label="the receipt with the shop's GCash QR and the proof form (Phase 5E E6.2)">
              <TopUpReceipt receipt={RECEIPT} qrUrl={QR} onProof={neverSend} />
            </Frame>
            <Frame id="receipt-sent" label="the receipt once the proof is sent">
              <TopUpReceipt receipt={RECEIPT} qrUrl={QR} onProof={neverSend} proofSent />
            </Frame>
            <ProofPressed id="proof-empty" label="proof: nothing filled in" reference="" withFile={false} onSend={neverSend} />
            <ProofPressed id="proof-rejected" label="proof: the last one was not accepted" reference="" withFile={false} onSend={neverSend} rejectedReason="The screenshot is cut off at the amount." />
            <ProofPressed id="proof-sending" label="proof: sending" reference="1029 384 756 123" withFile onSend={neverSend} />
            <ProofPressed id="proof-refused" label="proof: refused, one already waits (409)" reference="1029384756123" withFile onSend={() => Promise.reject(Object.assign(new Error("A proof for this payment is already waiting to be checked"), { status: 409 }))} />
          </div>
        </section>
      )}
    </main>
  );
}
