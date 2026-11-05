"use client";

// Reference: design/references/motion/topup-success/
//
// Harness for the top-up moment. Frames: waiting, approved (at rest), rejected. Live: ?live=watch&every=<ms> runs the
// real watcher for whoever is signed in: it polls GET /api/wallet/payments and plays when a request it saw pending is
// decided by an admin.

import { useEffect, useState, type ReactNode } from "react";

import { TopUpSuccessCard, useTopUpWatch } from "@/components/topup-success/topup-success";
import { useAuth } from "@/contexts/auth-context";

function Frame({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-sp-2" data-frame={id}>
      <span className="type-caption text-paper-11">{label}</span>
      {children}
    </div>
  );
}

function LiveWatch({ every }: { every: number }) {
  const { moment, dismiss, ready } = useTopUpWatch(every);
  return (
    <div className="flex max-w-2xl flex-col gap-sp-3" data-live-watch={ready ? "ready" : "starting"} data-live-moment={moment.kind}>
      <p className="type-body-sm text-paper-11">Checking your top-up requests every {Math.round(every / 1000)} s.</p>
      <TopUpSuccessCard moment={moment} onDone={dismiss} />
    </div>
  );
}

function Live({ every }: { every: number }) {
  const { user, loading } = useAuth();
  if (loading) return <p>Reading who is signed in…</p>;
  if (!user) return <p data-live-out="">Sign in to watch your top-ups.</p>;
  return <LiveWatch every={every} />;
}

export default function TopUpSuccessHarness() {
  const [q, setQ] = useState<{ live: string | null; every: number } | undefined>(undefined);
  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    setQ({ live: p.get("live"), every: Number(p.get("every") ?? 5000) });
  }, []);

  return (
    <main data-harness-ready className="surface-default min-h-screen px-sp-4 py-sp-8 text-paper-12">
      <header className="mb-sp-7 max-w-3xl">
        <p className="type-body-sm mb-sp-2 font-semibold uppercase tracking-wide text-paper-11">Shop motion</p>
        <h1 className="type-title-1 mb-sp-3">Top-up approved</h1>
        <p className="type-body text-paper-11">Money arrives when an admin approves the GCash payment; that is when this plays, with the real amount.</p>
      </header>
      {q === undefined ? null : q.live === "watch" ? (
        <Live every={q.every} />
      ) : (
        <div className="flex max-w-2xl flex-col gap-sp-6">
          <Frame id="waiting" label="Waiting for an admin">
            <TopUpSuccessCard moment={{ kind: "waiting", id: "f1", amount: 500 }} />
          </Frame>
          <Frame id="approved" label="Approved, at rest">
            <TopUpSuccessCard moment={{ kind: "approved", id: "f2", amount: 500, balance: 1250.5, at: "2026-11-05T06:42:00.000Z" }} onDone={() => {}} />
          </Frame>
          <Frame id="rejected" label="Not approved">
            <TopUpSuccessCard moment={{ kind: "rejected", id: "f3", amount: 200 }} onDone={() => {}} />
          </Frame>
        </div>
      )}
    </main>
  );
}
