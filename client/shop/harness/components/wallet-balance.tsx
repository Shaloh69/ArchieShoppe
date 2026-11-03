"use client";

// Reference: design/references/components/wallet-balance/
//
// Harness for the shop's wallet balance card: the balance alone, a balance of ₱0 (Cash out off with
// its reason), a very large balance, a waiting top-up, money on hold, both, the singular and plural
// counts, loading and failed. Live: ?live=wallet draws the signed-in account's real wallet
// (GET /api/wallet/balance, /api/wallet/payments, /api/orders/my/purchases).

import { useEffect, useState, type ReactNode } from "react";

import { WalletBalance, useWalletBalance, type WalletBalanceProps } from "@/components/wallet-balance/wallet-balance";
import { useAuth } from "@/contexts/auth-context";

function Frame({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-sp-3" data-frame={id}>
      <span className="type-caption text-paper-11">{label}</span>
      {children}
    </div>
  );
}

const FRAMES: { id: string; label: string; props: WalletBalanceProps }[] = [
  { id: "balance", label: "balance only", props: { balance: 1250 } },
  { id: "zero", label: "₱0: Cash out is off and says why", props: { balance: 0 } },
  { id: "large", label: "a large balance stays on one line", props: { balance: 1250000 } },
  { id: "waiting", label: "a top-up waiting for approval", props: { balance: 340.5, waiting: { amount: 500, count: 1 } } },
  { id: "held", label: "money on hold for a pickup", props: { balance: 340.5, held: { amount: 162, count: 1 } } },
  {
    id: "both",
    label: "both, plural counts",
    props: { balance: 85, waiting: { amount: 1200, count: 2 }, held: { amount: 410.75, count: 3 } },
  },
  { id: "loading", label: "loading: the figure's place held", props: { state: "loading" } },
  { id: "failed", label: "failed: never ₱0", props: { state: "error", error: { status: 500, message: "The wallet is unavailable right now" }, onRetry: () => {} } },
  { id: "offline", label: "failed, offline", props: { state: "error", error: { status: 0, message: "Failed to fetch" }, onRetry: () => {} } },
];

function LiveWallet() {
  const { user, loading } = useAuth();
  const read = useWalletBalance();
  if (loading) return <p className="type-body-sm text-paper-11">Reading who is signed in…</p>;
  if (!user) return <p className="type-body-sm" data-live-wallet="out">Nobody is signed in.</p>;
  return (
    <div data-live-wallet="in" data-live-read={read.state === "loading" ? "loading" : read.state === "error" ? "fail" : "ok"}>
      <WalletBalance
        balance={read.balance}
        waiting={read.waiting}
        held={read.held}
        state={read.state}
        error={read.error}
        onRetry={read.reload}
        retrying={read.retrying}
        data-live-card=""
      />
    </div>
  );
}

export default function WalletBalanceHarness() {
  const [live, setLive] = useState<string | null>(null);
  useEffect(() => {
    setLive(new URLSearchParams(window.location.search).get("live"));
  }, []);

  return (
    <main data-harness-ready className="surface-default min-h-screen px-sp-4 py-sp-8 text-paper-12">
      <header className="mb-sp-7 max-w-3xl">
        <p className="type-body-sm mb-sp-2 font-semibold uppercase tracking-wide text-paper-11">Shop components</p>
        <h1 className="type-title-1 mb-sp-3">Wallet balance</h1>
        <p className="type-body text-paper-11">
          The figure is only what can be spent. Money waiting for an admin or held for a pickup sits under it, and a
          balance that did not load is never drawn as ₱0.
        </p>
      </header>

      {live === "wallet" && (
        <section aria-labelledby="live" className="mb-sp-8">
          <h2 id="live" className="type-title-2 mb-sp-4">
            Live: the real API
          </h2>
          <LiveWallet />
        </section>
      )}

      <section aria-labelledby="states" className="mb-sp-8">
        <h2 id="states" className="type-title-2 mb-sp-4">
          States
        </h2>
        <div className="grid gap-sp-8">
          {FRAMES.map((f) => (
            <Frame key={f.id} id={f.id} label={f.label}>
              <WalletBalance {...f.props} />
            </Frame>
          ))}
        </div>
      </section>
    </main>
  );
}
