"use client";

// Reference: design/references/components/cashout-form/
//
// Harness for the shop's cash-out form: empty, a method chosen, a typed amount, "Cash out all", refused
// before sending (amount, method, account), sending, refused by the API (insufficient balance, offline),
// nothing to cash out, and the received panel. Live: ?live=cashout draws the real form for the signed-in
// account (GET /api/wallet/balance, POST /api/wallet/cashout).

import { useEffect, useState, type ReactNode } from "react";

import { CashoutForm, LiveCashoutForm, type CashoutBody } from "@/components/cashout-form/cashout-form";
import { useAuth } from "@/contexts/auth-context";
import type { ApiCashoutRequest } from "@/lib/api-client";

const BALANCE = 2500;
const FULL = { amount: "300", method: "GCASH" as const, accountNumber: "09171234567", accountName: "Juan Dela Cruz" };

const RECEIVED: ApiCashoutRequest = {
  id: "cmfrm0ckq0001cashoutframe",
  userId: "frame-user",
  amount: "300.00",
  method: "GCASH",
  accountNumber: "09171234567",
  accountName: "Juan Dela Cruz",
  status: "PENDING",
  requestedAt: "2026-11-04T08:00:00.000Z",
};

type Sent = { request: ApiCashoutRequest };
const never = () => new Promise<Sent>(() => {});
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
function Pressed({ id, label, initial, onRequest, balance = BALANCE }: { id: string; label: string; initial: Parameters<typeof CashoutForm>[0]["initial"]; onRequest: (b: CashoutBody) => Promise<Sent>; balance?: number }) {
  useEffect(() => {
    document.querySelector<HTMLButtonElement>(`[data-frame="${id}"] [data-cashout-submit]`)?.click();
  }, [id]);
  return (
    <Frame id={id} label={label}>
      <CashoutForm balance={balance} initial={initial} onRequest={onRequest} />
    </Frame>
  );
}

function LiveCell() {
  const { user, loading } = useAuth();
  if (loading) return <p className="type-body-sm text-paper-11">Reading who is signed in…</p>;
  if (!user) return <p className="type-body-sm" data-live-cashout-cell="out">Nobody is signed in.</p>;
  return (
    <div data-live-cashout-cell="in">
      <LiveCashoutForm />
    </div>
  );
}

export default function CashoutFormHarness() {
  const [live, setLive] = useState<string | null>(null);
  useEffect(() => {
    setLive(new URLSearchParams(window.location.search).get("live"));
  }, []);

  return (
    <main data-harness-ready className="surface-default min-h-screen px-sp-4 py-sp-8 text-paper-12">
      <header className="mb-sp-7 max-w-3xl">
        <p className="type-body-sm mb-sp-2 font-semibold uppercase tracking-wide text-paper-11">Shop components</p>
        <h1 className="type-title-1 mb-sp-3">Cash-out form</h1>
        <p className="type-body text-paper-11">
          A request to take money out of the wallet. The amount leaves the balance at once and an admin sends it by
          hand; a denied request returns it.
        </p>
      </header>

      {live === "cashout" ? (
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
              <CashoutForm balance={BALANCE} onRequest={never} />
            </Frame>
            <Frame id="filled" label="amount, method and account entered">
              <CashoutForm balance={BALANCE} initial={FULL} onRequest={never} />
            </Frame>
            <Frame id="all" label="Cash out all: the whole balance, the chip shows pressed">
              <CashoutForm balance={BALANCE} initial={{ amount: String(BALANCE), method: "BANK", accountNumber: "0123456789", accountName: "Juan Dela Cruz" }} onRequest={never} />
            </Frame>
            <Pressed id="blank" label="refused before sending: nothing entered" initial={{}} onRequest={never} />
            <Pressed id="below" label="refused: below the minimum" initial={{ ...FULL, amount: "50" }} onRequest={never} />
            <Pressed id="over" label="refused: above the balance" initial={{ ...FULL, amount: "3000" }} onRequest={never} />
            <Pressed id="words" label="refused: not a number, a short account number and name" initial={{ ...FULL, amount: "three hundred", accountNumber: "123", accountName: "J" }} onRequest={never} />
            <Pressed id="sending" label="sending: the fields off, the action busy" initial={FULL} onRequest={never} />
            <Pressed id="insufficient" label="refused by the API: insufficient balance (400)" initial={FULL} onRequest={refuse(400, "Insufficient wallet balance")} />
            <Pressed id="offline" label="offline" initial={FULL} onRequest={() => Promise.reject(Object.assign(new Error("Failed to fetch"), { status: 0 }))} />
            <Frame id="nothing" label="nothing to cash out: under the minimum">
              <CashoutForm balance={40} onRequest={never} />
            </Frame>
            <Frame id="received" label="the received panel after a request">
              <CashoutForm balance={BALANCE - 300} received={RECEIVED} onRequest={never} />
            </Frame>
          </div>
        </section>
      )}
    </main>
  );
}
