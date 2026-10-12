"use client";

/**
 * Manual GCash top-up (PAYMENT_MODE=MANUAL, owner ruling 2026-09-19 —
 * docs/decisions/manual-payments.md).
 *
 * The honest version of a top-up while PayMongo is off: money moves by GCash, a person
 * confirms it, and only then does the wallet change. The copy says exactly that. It never
 * says "paid" or "added" before an admin has approved, because on a marketplace people use
 * to trust strangers, a balance that appears and then disappears is worse than one that
 * takes a day.
 *
 * Template: TEMPLATE-LINKS.md `/app/wallet` — the manual-payment step of an invoice
 * checkout (amount due, where to send it, a reference to quote, how long confirmation
 * takes), not a card form.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@heroui/button";
import { Chip } from "@heroui/chip";
import { Input } from "@heroui/input";
import { AnimatePresence, motion } from "framer-motion";
import { EASE } from "@unithrift/design-system/react";

import {
  walletApi,
  type ApiManualTopUpInstructions,
  type ApiPaymentOptions,
  type ApiTopUpPayment,
} from "@/lib/api-client";
import { peso, shortDateTime } from "@/lib/unithrift-format";
import { notifyError } from "@/lib/unithrift-toast";

// The contrast-gated tint pairing (tint -100 with -800 ink), see lib/unithrift-status.ts.
const chip = "border px-2 py-0.5 text-[11px] font-semibold tracking-wide uppercase";
const requestStatus: Record<string, { label: string; className: string }> = {
  pending: { label: "Waiting for confirmation", className: `${chip} border-amber-200 bg-amber-100 text-amber-800` },
  paid: { label: "Added to wallet", className: `${chip} border-sage-200 bg-sage-100 text-sage-800` },
  rejected: { label: "Not received", className: `${chip} border-brick-200 bg-brick-100 text-brick-800` },
};

/** How often to re-check while something is waiting. A person approves these, not a webhook. */
const POLL_MS = 30_000;

function CopyButton({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      notifyError({ title: "Couldn't copy", description: "Select the code and copy it by hand." });
    }
  };
  return (
    <Button size="sm" variant="flat" onPress={copy}>
      {copied ? "Copied" : "Copy"}
    </Button>
  );
}

/** A touch of stagger on entry — three numbered steps a reader works through top to bottom, so they arrive in that same order rather than all snapping in together. Finite, one-shot, the proven-safe Framer class. */
const stepVariants = {
  initial: { opacity: 0, y: 6 },
  animate: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.22, delay: 0.05 + i * 0.07, ease: EASE.outSoft },
  }),
};

function Instructions({ ins, onDone }: { ins: ApiManualTopUpInstructions; onDone: () => void }) {
  const steps = [
    <span key="1">
      Open {ins.channel} and send {peso(ins.amount)} to{" "}
      <span className="font-semibold text-text-1">{ins.accountName ?? "UniThrift"}</span>
      {ins.accountNumber && (
        <>
          {" "}at <span className="font-mono font-semibold text-text-1">{ins.accountNumber}</span>
        </>
      )}
      .
    </span>,
    <div key="2" className="min-w-0 flex-1 space-y-2">
      <p>Put this code in the message, so we can tell your payment apart from others:</p>
      <div className="flex flex-wrap items-center gap-3 rounded-lg border border-dashed border-border-strong bg-surface-bg-2 px-4 py-3">
        <span className="font-mono text-2xl font-semibold tracking-[0.2em] text-text-1">
          {ins.reference}
        </span>
        <CopyButton value={ins.reference} />
      </div>
    </div>,
    <span key="3">
      That&apos;s it. A person checks our {ins.channel} inbox and adds it to your wallet,
      usually {ins.confirmWindow}. You&apos;ll see it change below.
    </span>,
  ];

  return (
    <motion.div
      animate={{ opacity: 1, y: 0 }}
      className="space-y-4 rounded-xl border border-border-subtle bg-surface-bg-1 p-5"
      exit={{ opacity: 0, y: -6 }}
      initial={{ opacity: 0, y: 8 }}
      transition={{ duration: 0.18, ease: EASE.outSoft }}
    >
      <div>
        <p className="text-xs uppercase tracking-wide text-text-3">Send exactly</p>
        <p className="font-display text-3xl font-semibold text-text-1">{peso(ins.amount)}</p>
      </div>

      <ol className="space-y-3 text-sm text-text-2">
        {steps.map((step, i) => (
          <motion.li
            key={i}
            animate="animate"
            className="flex gap-3"
            custom={i}
            initial="initial"
            variants={stepVariants}
          >
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-surface-bg-3 text-xs font-semibold text-text-1">
              {i + 1}
            </span>
            {step}
          </motion.li>
        ))}
      </ol>

      <Button size="sm" variant="flat" onPress={onDone}>
        Done — I&apos;ve sent it
      </Button>
    </motion.div>
  );
}

export function ManualTopUpSection({
  options,
  onCredited,
}: {
  options: ApiPaymentOptions;
  onCredited: () => void;
}) {
  const [amount, setAmount] = useState("500");
  const [submitting, setSubmitting] = useState(false);
  const [instructions, setInstructions] = useState<ApiManualTopUpInstructions | null>(null);
  const [requests, setRequests] = useState<ApiTopUpPayment[]>([]);
  const [loaded, setLoaded] = useState(false);
  const knownPaid = useRef<Set<string> | null>(null);

  const fetchRequests = useCallback(async () => {
    try {
      const data = await walletApi.payments({ limit: "20" });
      const manual = data.payments.filter((p) => p.paymentMethod === "manual");
      setRequests(manual);

      // Tell the page to refresh the balance when an approval lands, but not on first load.
      const paidNow = new Set(manual.filter((p) => p.status === "paid").map((p) => p.id));
      const prev = knownPaid.current;
      if (prev && Array.from(paidNow).some((id) => !prev.has(id))) {
        onCredited();
      }
      knownPaid.current = paidNow;
    } catch {
      /* the list is secondary; the form still works */
    } finally {
      setLoaded(true);
    }
  }, [onCredited]);

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  const hasPending = requests.some((r) => r.status === "pending");
  useEffect(() => {
    if (!hasPending) return;
    const t = setInterval(fetchRequests, POLL_MS);
    const onFocus = () => fetchRequests();
    window.addEventListener("focus", onFocus);
    return () => {
      clearInterval(t);
      window.removeEventListener("focus", onFocus);
    };
  }, [hasPending, fetchRequests]);

  const submit = async () => {
    const value = Number(amount);
    if (!Number.isFinite(value) || value < options.minAmount || value > options.maxAmount) {
      notifyError({
        title: "Check the amount",
        description: `Top-ups are ${peso(options.minAmount)} to ${peso(options.maxAmount)}.`,
      });
      return;
    }
    setSubmitting(true);
    try {
      const res = await walletApi.topUp({ amount: Math.round(value * 100) });
      if (res.paymentMode !== "MANUAL") {
        // The server switched back to PayMongo since this page loaded.
        window.location.assign(res.checkoutUrl);
        return;
      }
      setInstructions(res.instructions);
      fetchRequests();
    } catch (e) {
      notifyError({ title: "Couldn't start the top-up", description: (e as Error).message });
    } finally {
      setSubmitting(false);
    }
  };

  const unconfigured = !options.accountNumber;

  return (
    <div className="space-y-5">
      <AnimatePresence mode="wait">
        {instructions ? (
          <Instructions key="instructions" ins={instructions} onDone={() => setInstructions(null)} />
        ) : unconfigured ? (
          <motion.div
            key="unconfigured"
            animate={{ opacity: 1 }}
            className="rounded-xl border border-amber-200 bg-amber-100 px-4 py-3 text-sm text-amber-800"
            exit={{ opacity: 0 }}
            initial={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
          >
            Top-ups aren&apos;t open yet. Please check back soon.
          </motion.div>
        ) : (
          <motion.div
            key="form"
            animate={{ opacity: 1, y: 0 }}
            className="space-y-5"
            exit={{ opacity: 0, y: -6 }}
            initial={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.18, ease: EASE.outSoft }}
          >
            <p className="text-sm text-text-2">
              Top up by sending {options.channel} to{" "}
              <span className="font-semibold text-text-1">{options.accountName ?? "UniThrift"}</span>.
              You&apos;ll get a code to put in the message. A person confirms it and adds the money to
              your wallet, usually {options.confirmWindow}.
            </p>
            <div className="flex flex-wrap items-end gap-3">
              <Input
                className="max-w-[220px]"
                classNames={{ inputWrapper: "bg-surface-bg-3 border border-border-subtle" }}
                label="Amount (₱)"
                labelPlacement="outside"
                max={options.maxAmount}
                min={options.minAmount}
                placeholder="500"
                type="number"
                value={amount}
                onValueChange={setAmount}
              />
              <Button className="focus-ring btn-cta shrink-0" isLoading={submitting} onPress={submit}>
                Get my payment code
              </Button>
            </div>
            <p className="text-xs text-text-3">
              {peso(options.minAmount)} to {peso(options.maxAmount)} per top-up. Nothing is charged
              until you send it yourself.
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {loaded && requests.length > 0 && (
        <div className="pt-1">
          <p className="mb-2 text-sm font-medium text-text-1">Your top-up requests</p>
          <ul className="divide-y divide-border-subtle rounded-xl border border-border-subtle bg-surface-bg-1">
            {requests.map((r) => {
              const st = requestStatus[r.status] ?? requestStatus.pending;
              return (
                <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-text-1">{peso(Number(r.amount))}</p>
                    <p className="text-xs text-text-3">
                      <span className="font-mono">{r.checkoutSessionId}</span> · {shortDateTime(r.createdAt)}
                    </p>
                  </div>
                  <Chip className={st.className} size="sm">
                    {st.label}
                  </Chip>
                </li>
              );
            })}
          </ul>
          {requests.some((r) => r.status === "rejected") && (
            <p className="mt-2 text-xs text-text-3">
              &ldquo;Not received&rdquo; means we couldn&apos;t find a matching transfer. If you
              did send it, contact an admin with your {options.channel} receipt.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
