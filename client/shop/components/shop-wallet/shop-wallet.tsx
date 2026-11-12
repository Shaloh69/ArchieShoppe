"use client";

// Reference: design/references/pages/shop-wallet/ (reuses the shop-home pair, owner 2026-11-05) and the gated template items
// components/wallet-balance, top-up-form, cashout-form, tabs, status-pill, state-block, loading/skeletons, motion/topup-success.
//
// Wallet: the balance card on top, then three tabs on one page (Activity, Top up, Cash out). Each tab shows its form or ledger and
// the requests it made, in the wallet's own words: money moves only when an admin approves a top-up or sends a cashout.

import { useEffect, useState } from "react";

import { Button } from "@/components/button/button";

import { LiveCashoutForm } from "@/components/cashout-form/cashout-form";
import { ConfirmDialog } from "@/components/modal/modal";
import { SiteNav } from "@/components/nav/nav";
import { formatPeso } from "@/components/price/price";
import { ListSkeleton } from "@/components/skeleton/skeleton";
import { StateBlock, reasonOf, variantOf } from "@/components/state-block/state-block";
import { StatusPill } from "@/components/status-pill/status-pill";
import { TabPanel, Tabs, useUrlParam } from "@/components/tabs/tabs";
import { ProofForm } from "@/components/top-up-form/proof-form";
import { LiveTopUpForm } from "@/components/top-up-form/top-up-form";
import { TopUpSuccessCard, useTopUpWatch } from "@/components/topup-success/topup-success";
import { WalletBalance, useWalletBalance } from "@/components/wallet-balance/wallet-balance";
import { useAuth } from "@/contexts/auth-context";
import { paymentsApi, walletApi, type ApiCashoutRequest, type ApiTopUpPayment, type ApiWalletTxn } from "@/lib/api-client";

import "./shop-wallet.css";

const TABS = ["activity", "topup", "cashout"] as const;

/** What a ledger row is, in words, and whether it adds to the balance, takes from it, or only moves a hold. */
export const LEDGER: Record<string, { label: string; sign: 1 | -1 | 0 }> = {
  TOP_UP: { label: "Top-up approved", sign: 1 },
  REFUND: { label: "Refund", sign: 1 },
  PARTIAL_REFUND: { label: "Part refund", sign: 1 },
  SELLER_PAYOUT: { label: "Sale paid out", sign: 1 },
  CASHOUT_RETURN: { label: "Cash-out returned", sign: 1 },
  PURCHASE: { label: "Purchase", sign: -1 },
  COMMISSION: { label: "Service fee", sign: -1 },
  SLOT_RENTAL: { label: "Locker rental", sign: -1 },
  CASHOUT: { label: "Cash-out", sign: -1 },
  PENALTY: { label: "Penalty paid", sign: -1 },
  HOLD: { label: "Held for a purchase", sign: 0 },
  RELEASE: { label: "Hold released", sign: 0 },
};

const when = (iso: string) => new Date(iso).toLocaleString("en-PH", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: "Asia/Manila" });

type Load<T> = { kind: "loading" } | { kind: "ready"; data: T } | { kind: "failed"; error: unknown };

function useLoad<T>(fn: () => Promise<T>, enabled: boolean, key: number): [Load<T>, () => void] {
  const [state, setState] = useState<Load<T>>({ kind: "loading" });
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!enabled) return;
    let live = true;
    setState({ kind: "loading" });
    fn().then(
      (data) => live && setState({ kind: "ready", data }),
      (error) => live && setState({ kind: "failed", error }),
    );
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, n, key]);
  return [state, () => setN((x) => x + 1)];
}

function Ledger({ enabled, version }: { enabled: boolean; version: number }) {
  const [state, retry] = useLoad(() => walletApi.transactions({ limit: "30" }), enabled, version);
  if (state.kind === "loading") return <ListSkeleton />;
  if (state.kind === "failed") return <StateBlock variant={variantOf(state.error)} title="Your activity did not load" reason={reasonOf(state.error)} action={{ label: "Try again", onClick: retry }} data-wallet-state="failed" />;
  const rows: ApiWalletTxn[] = state.data.transactions;
  if (rows.length === 0)
    return (
      <StateBlock variant="empty" title="No activity yet" data-wallet-state="empty">
        Top-ups, purchases, sales and cash-outs will be listed here.
      </StateBlock>
    );
  return (
    <ul className="ledger" data-ledger-count={rows.length}>
      {rows.map((t) => {
        const meta = LEDGER[t.type] ?? { label: t.type.replace(/_/g, " ").toLowerCase(), sign: 0 as const };
        const n = Number(t.amount);
        return (
          <li key={t.id} className="ledger-row surface-raised" data-ledger={t.type} data-amount={n.toFixed(2)}>
            <span className="ledger-text">
              <span className="type-body font-semibold">{meta.label}</span>
              <span className="type-body-sm text-paper-11">{t.description ? `${t.description} · ` : ""}{when(t.createdAt)}</span>
            </span>
            <span className={`ledger-amount tnum ${meta.sign > 0 ? "text-success-11" : ""}`}>
              {/* The API sends debits already negative ("-979"): the sign is drawn here once, from the type. */}
              {meta.sign > 0 ? "+" : meta.sign < 0 ? "−" : n < 0 ? "−" : ""}
              {formatPeso(Math.abs(n))}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

/**
 * Phase 5E E6.2: where a waiting top-up's GCash proof stands: none sent (send it), sent (being checked), not accepted (why, and send
 * it again). An accepted proof needs no line: the request itself says "Added".
 */
function TopUpProofLine({ r, onSent }: { r: ApiTopUpPayment; onSent: () => void }) {
  const [open, setOpen] = useState(false);
  if (r.status !== "pending") return null;
  const proof = r.proof ?? null;
  if (proof?.status === "SUBMITTED")
    return (
      <p className="type-body-sm text-paper-11 wallet-proof" data-request-proof="sent">
        Proof sent (ref {proof.gcashReference}). An admin is checking it.
      </p>
    );
  const rejected = proof?.status === "REJECTED";
  return (
    <div className="wallet-proof" data-request-proof={rejected ? "rejected" : "none"}>
      {!open ? (
        <>
          <p className={`type-body-sm ${rejected ? "text-critical-11" : "text-paper-11"}`}>
            {rejected ? `Your proof was not accepted: ${proof?.rejectReason ?? ""}` : "Paid already? Send the GCash reference and a screenshot so an admin can approve it sooner."}
          </p>
          <Button size="sm" variant="secondary" onClick={() => setOpen(true)} data-request-proof-open="">
            {rejected ? "Send it again" : "Send the proof"}
          </Button>
        </>
      ) : (
        <ProofForm
          data-proof-for={r.id}
          rejectedReason={rejected ? proof?.rejectReason : undefined}
          onSend={async (gcashRef, file) => {
            await paymentsApi.topUpProof(r.id, gcashRef, file);
            setOpen(false);
            onSent();
          }}
        />
      )}
    </div>
  );
}

/** Phase 5E E11.25: take back a request nobody has answered (a cash-out's money returns to the wallet). */
function WithdrawRequest({ kind, r, onDone }: { kind: "topup" | "cashout"; r: ApiTopUpPayment | ApiCashoutRequest; onDone: () => void }) {
  const [open, setOpen] = useState(false);
  const waiting = kind === "topup" ? r.status === "pending" && (r as ApiTopUpPayment).paymentMethod === "manual" : r.status === "PENDING";
  if (!waiting) return null;
  return (
    <>
      <Button size="sm" variant="ghost" onClick={() => setOpen(true)} data-request-withdraw="">
        Withdraw
      </Button>
      <ConfirmDialog
        open={open}
        onClose={() => setOpen(false)}
        title={kind === "topup" ? "Withdraw this top-up?" : "Withdraw this cash-out?"}
        confirmLabel="Withdraw it"
        cancelLabel="Keep it"
        data-request-withdraw-dialog=""
        onConfirm={async () => {
          await (kind === "topup" ? walletApi.cancelTopUp(r.id) : walletApi.cancelCashout(r.id));
          setOpen(false);
          onDone();
        }}
      >
        {kind === "topup"
          ? "The request is closed and no money is added. If you already paid by GCash, send the proof to an admin instead."
          : `${formatPeso(Number(r.amount))} goes back to your wallet right away.`}
      </ConfirmDialog>
    </>
  );
}

function Requests({ kind, enabled, version, onChanged }: { kind: "topup" | "cashout"; enabled: boolean; version: number; onChanged: () => void }) {
  const [state, retry] = useLoad<(ApiTopUpPayment | ApiCashoutRequest)[]>(
    async () => (kind === "topup" ? (await walletApi.payments({ limit: "10" })).payments : (await walletApi.myCashouts({ limit: "10" })).requests),
    enabled,
    version,
  );
  if (state.kind === "loading") return <ListSkeleton />;
  if (state.kind === "failed") return <StateBlock variant={variantOf(state.error)} title="Your requests did not load" reason={reasonOf(state.error)} action={{ label: "Try again", onClick: retry }} data-wallet-state="failed" />;
  if (state.data.length === 0) return <p className="type-body-sm text-paper-11" data-requests="none">{kind === "topup" ? "No top-up requests yet." : "No cash-outs yet."}</p>;
  return (
    <ul className="ledger" data-requests={state.data.length}>
      {state.data.map((r) => {
        const topup = kind === "topup";
        const when_ = topup ? (r as ApiTopUpPayment).createdAt : (r as ApiCashoutRequest).requestedAt;
        return (
          <li key={r.id} className="ledger-row surface-raised wallet-request" data-request={r.id}>
            <span className="ledger-text">
              <span className="type-body font-semibold tnum">{formatPeso(Number(r.amount))}</span>
              <span className="type-body-sm text-paper-11">
                {topup ? `GCash top-up${r.status === "pending" ? ` · ref ${(r as ApiTopUpPayment).checkoutSessionId}` : ""}` : `${(r as ApiCashoutRequest).method} to ${(r as ApiCashoutRequest).accountNumber}`} · {when(when_)}
              </span>
            </span>
            <StatusPill kind={kind === "topup" ? "topup" : "cashout"} status={topup ? r.status : r.status} size="sm" />
            {topup && <TopUpProofLine r={r as ApiTopUpPayment} onSent={retry} />}
            <WithdrawRequest kind={kind} r={r} onDone={() => { retry(); onChanged(); }} />
            {/* Phase 5E E11.2: why an admin refused it (a rejected proof explains itself in the proof line above). */}
            {refusalNote(r, topup) && (
              <p className="type-body-sm text-paper-11 wallet-request-why" data-request-why="">
                <strong className="text-paper-12">Reason:</strong> {refusalNote(r, topup)}
              </p>
            )}
          </li>
        );
      })}
    </ul>
  );
}

function refusalNote(r: ApiTopUpPayment | ApiCashoutRequest, topup: boolean): string | null {
  if (topup) {
    const t = r as ApiTopUpPayment;
    if (t.status !== "rejected" || !t.adminNotes || t.proof?.status === "REJECTED") return null;
    return t.adminNotes;
  }
  const c = r as ApiCashoutRequest;
  return c.status === "DENIED" && c.adminNotes ? c.adminNotes : null;
}

export function ShopWallet() {
  const { user, loading: authLoading } = useAuth();
  const signedIn = !authLoading && !!user;
  const wallet = useWalletBalance();
  const watch = useTopUpWatch();
  const [tab, setTab] = useUrlParam("tab", TABS, "activity");
  const [version, setVersion] = useState(0);

  // A decision seen on the poll refreshes everything the wallet shows.
  useEffect(() => {
    if (watch.moment.kind === "approved" || watch.moment.kind === "rejected") {
      wallet.reload();
      setVersion((v) => v + 1);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [watch.moment.kind]);

  const gate = authLoading ? "loading" : !user ? "signed-out" : wallet.state;

  return (
    <div className="wallet" data-wallet-ready={gate}>
      <SiteNav />
      <main className="shop-wallet-main" id="main">
        <header>
          <h1 className="type-title-1">Wallet</h1>
          <p className="type-body text-paper-11">Money moves only when an admin approves a top-up or sends a cash-out.</p>
        </header>

        {gate === "signed-out" ? (
          <StateBlock variant="empty" title="Log in to see your wallet" action={{ label: "Log in", href: "/auth/login?next=/wallet" }} data-wallet-state="signed-out">
            Your balance, top-ups and cash-outs are here once you are signed in.
          </StateBlock>
        ) : (
          <>
            <WalletBalance balance={wallet.balance} waiting={wallet.waiting} held={wallet.held} state={authLoading ? "loading" : wallet.state} error={wallet.error} onRetry={wallet.reload} retrying={wallet.retrying} />
            <TopUpSuccessCard moment={watch.moment} onDone={watch.dismiss} />
            {signedIn && (
              <>
                <Tabs
                  label="Wallet sections"
                  idBase="wallet"
                  value={tab}
                  onChange={setTab}
                  fit="fill"
                  tabs={[
                    { key: "activity", label: "Activity", icon: "wallet" },
                    { key: "topup", label: "Top up", icon: "success" },
                    { key: "cashout", label: "Cash out", icon: "next" },
                  ]}
                />
                <TabPanel idBase="wallet" tabKey={tab}>
                  {tab === "activity" && <Ledger enabled={signedIn} version={version} />}
                  {tab === "topup" && (
                    <div className="wallet-panel">
                      <LiveTopUpForm />
                      <h2 className="type-title-3">Your top-up requests</h2>
                      <Requests kind="topup" enabled={signedIn} version={version} onChanged={() => wallet.reload()} />
                    </div>
                  )}
                  {tab === "cashout" && (
                    <div className="wallet-panel">
                      <LiveCashoutForm />
                      <h2 className="type-title-3">Your cash-outs</h2>
                      <Requests kind="cashout" enabled={signedIn} version={version} onChanged={() => wallet.reload()} />
                    </div>
                  )}
                </TabPanel>
              </>
            )}
          </>
        )}
      </main>
    </div>
  );
}
