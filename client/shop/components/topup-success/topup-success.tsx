"use client";

// Reference: design/references/motion/topup-success/
//
// The moment money arrives. A top-up is approved by an admin later (docs/decisions/manual-money-only.md), so this does
// not follow a button: useTopUpWatch polls the buyer's real requests and plays when one it saw `pending` turns `paid`,
// with the request's amount and the real new balance. The outcome is a short sequence (ref-01): a coin drops into the
// wallet (ref-02: the money lands where the balance is), a check draws in a ring, the words say what happened, the
// new balance comes up. A rejected request is calm and plain. An old decision is never celebrated again.

import { useCallback, useEffect, useRef, useState } from "react";

import { Button } from "@/components/button/button";
import { Icon } from "@/components/icon/icon";
import { walletApi } from "@/lib/api-client";

import "./topup-success.css";

export type TopUpMoment =
  | { kind: "none" }
  | { kind: "waiting"; id: string; amount: number }
  | { kind: "approved"; id: string; amount: number; balance: number; at: string }
  | { kind: "rejected"; id: string; amount: number };

const peso = (n: number) => `₱${n.toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const time = (iso: string) => new Date(iso).toLocaleTimeString("en-PH", { hour: "numeric", minute: "2-digit" });

/** Watches the signed-in buyer's top-up requests; reports a decision only for one it saw pending. */
export function useTopUpWatch(every = 5000) {
  const [moment, setMoment] = useState<TopUpMoment>({ kind: "none" });
  const [ready, setReady] = useState(false);
  const pending = useRef<Map<string, number>>(new Map());
  const started = useRef(false);
  // A request made after the watch began whose decision lands between two polls is never seen pending: announce it too, once.
  const since = useRef(Date.now());
  const announced = useRef<Set<string>>(new Set());

  const poll = useCallback(async () => {
    const { payments } = await walletApi.payments({ limit: "10" });
    const manual = payments.filter((p) => p.paymentMethod === "manual");
    if (!started.current) {
      started.current = true;
      for (const p of manual) if (p.status === "pending") pending.current.set(p.id, Number(p.amount));
    } else {
      for (const p of manual) {
        if (p.status === "pending" && !pending.current.has(p.id)) pending.current.set(p.id, Number(p.amount));
        if (p.status === "pending" || announced.current.has(p.id)) continue;
        const missed = !pending.current.has(p.id) && Date.parse(p.createdAt) >= since.current - 1000;
        if (!pending.current.has(p.id) && !missed) continue;
        pending.current.delete(p.id);
        announced.current.add(p.id);
        if (p.status === "paid") {
          const { balance } = await walletApi.balance();
          setMoment({ kind: "approved", id: p.id, amount: Number(p.amount), balance: Number(balance), at: p.completedAt ?? new Date().toISOString() });
          return;
        }
        setMoment({ kind: "rejected", id: p.id, amount: Number(p.amount) });
        return;
      }
    }
    setMoment((m) => {
      if (m.kind === "approved" || m.kind === "rejected") return m; // stays until dismissed
      const first = Array.from(pending.current.entries())[0];
      return first ? { kind: "waiting", id: first[0], amount: first[1] } : { kind: "none" };
    });
    setReady(true);
  }, []);

  useEffect(() => {
    let alive = true;
    const tick = () => alive && poll().catch(() => {});
    void tick();
    const t = window.setInterval(tick, every);
    return () => {
      alive = false;
      window.clearInterval(t);
    };
  }, [poll, every]);

  const dismiss = useCallback(() => {
    setMoment(() => {
      const first = Array.from(pending.current.entries())[0];
      return first ? { kind: "waiting", id: first[0], amount: first[1] } : { kind: "none" };
    });
  }, []);

  return { moment, dismiss, ready };
}

export interface TopUpSuccessCardProps {
  moment: TopUpMoment;
  onDone?: () => void;
}

export function TopUpSuccessCard({ moment, onDone }: TopUpSuccessCardProps) {
  if (moment.kind === "none") return null;
  if (moment.kind === "waiting") {
    return (
      <section className="topup-moment surface-raised" data-topup-moment="waiting" role="status">
        <Icon name="hold" size="lg" className="text-paper-11" />
        <p className="type-body text-paper-12">
          Waiting for an admin to match your GCash payment of <strong>{peso(moment.amount)}</strong>.
        </p>
      </section>
    );
  }
  if (moment.kind === "rejected") {
    return (
      <section className="topup-moment surface-raised" data-topup-moment="rejected" role="status">
        <Icon name="warning" size="lg" className="text-critical-11" />
        <div className="flex flex-col gap-sp-1">
          <p className="type-body font-semibold text-paper-12">Top-up of {peso(moment.amount)} not approved</p>
          <p className="type-body-sm text-paper-11">Your wallet was not changed.</p>
        </div>
        {onDone && (
          <Button variant="ghost" size="sm" onClick={onDone} data-topup-done="">
            OK
          </Button>
        )}
      </section>
    );
  }
  return (
    <section className="topup-moment topup-approved surface-raised" data-topup-moment="approved" role="status" aria-live="polite">
      <span className="topup-art" aria-hidden>
        <span className="topup-coin" data-topup-coin="" />
        <Icon name="wallet" size="xl" weight="duotone" className="topup-wallet text-paper-12" />
        <svg className="topup-check" viewBox="0 0 48 48" data-topup-check="">
          <circle cx="24" cy="24" r="21" pathLength={100} />
          <path d="M15 25 L21.5 31 L33 18" pathLength={100} />
        </svg>
      </span>
      <div className="topup-words">
        <p className="type-title-3 text-paper-12" data-topup-amount={moment.amount}>
          {peso(moment.amount)} added to your wallet
        </p>
        <p className="type-body-sm text-paper-11">Approved by an admin · {time(moment.at)}</p>
        <p className="topup-balance type-body text-paper-12" data-topup-balance={moment.balance}>
          New balance <strong className="tnum">{peso(moment.balance)}</strong>
        </p>
      </div>
      {onDone && (
        <Button variant="primary" size="sm" onClick={onDone} data-topup-done="">
          Done
        </Button>
      )}
    </section>
  );
}
