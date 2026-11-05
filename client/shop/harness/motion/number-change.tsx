"use client";

// Reference: design/references/motion/number-change/
//
// Harness for numbers that change. Frames (still): a balance, a title-size count, a badge-size count. Live:
// ?live=wallet shows the signed-in buyer's real balance from GET /api/wallet/balance with RollingNumber (Refresh reads it
// again), and a counter with − / + to step through small changes.

import { useCallback, useEffect, useState, type ReactNode } from "react";

import { Button } from "@/components/button/button";
import { formatInt, formatPeso, RollingNumber } from "@/components/rolling-number/rolling-number";
import { useAuth } from "@/contexts/auth-context";
import { walletApi } from "@/lib/api-client";

function Frame({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return (
    <div className="surface-raised flex flex-col gap-sp-2 rounded-card p-sp-5" data-frame={id}>
      <span className="type-caption text-paper-11">{label}</span>
      {children}
    </div>
  );
}

function LiveWallet() {
  const { user, loading } = useAuth();
  const [balance, setBalance] = useState<number | null>(null);
  const [count, setCount] = useState(129);
  const refresh = useCallback(() => walletApi.balance().then((r) => setBalance(Number(r.balance))), []);
  useEffect(() => {
    if (!loading && user) void refresh();
  }, [loading, user, refresh]);
  if (loading) return <p>Reading who is signed in…</p>;
  if (!user) return <p data-live-out="">Sign in to see your balance.</p>;
  return (
    <div className="flex flex-col gap-sp-6" data-live-wallet={balance === null ? "loading" : "ready"}>
      <div className="flex flex-col gap-sp-2">
        <span className="type-body-sm text-paper-11">Wallet balance</span>
        {balance !== null && <RollingNumber value={balance} format={formatPeso} className="type-title-1" data-live-balance="" />}
        <Button size="sm" variant="outline" onClick={() => void refresh()} data-refresh="">
          Refresh
        </Button>
      </div>
      <div className="flex items-center gap-sp-3">
        <Button size="sm" variant="outline" onClick={() => setCount((c) => c - 1)} data-minus="">
          −
        </Button>
        <RollingNumber value={count} className="type-title-2" data-live-count="" />
        <Button size="sm" variant="outline" onClick={() => setCount((c) => c + 1)} data-plus="">
          +
        </Button>
        <Button size="sm" variant="ghost" onClick={() => setCount(999)} data-set="999">
          Set 999
        </Button>
      </div>
    </div>
  );
}

export default function NumberChangeHarness() {
  const [live, setLive] = useState<string | null | undefined>(undefined);
  useEffect(() => setLive(new URLSearchParams(window.location.search).get("live")), []);
  return (
    <main data-harness-ready className="surface-default min-h-screen px-sp-4 py-sp-8 text-paper-12">
      <header className="mb-sp-7 max-w-3xl">
        <p className="type-body-sm mb-sp-2 font-semibold uppercase tracking-wide text-paper-11">Shop motion</p>
        <h1 className="type-title-1 mb-sp-3">Numbers that change</h1>
        <p className="type-body text-paper-11">Only the digits that change roll; the rest of the number, and the page, stay still.</p>
      </header>
      {live === undefined ? null : live === "wallet" ? (
        <LiveWallet />
      ) : (
        <div className="grid gap-sp-4 md:grid-cols-3">
          <Frame id="balance" label="A balance">
            <RollingNumber value={1250.5} format={formatPeso} className="type-title-1" />
          </Frame>
          <Frame id="count" label="A count">
            <RollingNumber value={1024} format={formatInt} className="type-title-2" />
          </Frame>
          <Frame id="badge" label="A small count">
            <span className="type-body-sm text-paper-11">
              Saved by <RollingNumber value={12} className="font-semibold text-paper-12" /> people
            </span>
          </Frame>
        </div>
      )}
    </main>
  );
}
