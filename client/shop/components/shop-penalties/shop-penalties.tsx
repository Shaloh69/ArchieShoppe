"use client";

// Reference: design/references/pages/shop-penalties/ (NEW, Phase 5E E3.3), built from the gated template (CLAUDE.md §1 rule 2a):
// My lockers' structure (pages/shop-lockers: head, stat strip, raised rows with a plate at the left, past items under their own
// heading), components/connection-banner's band for the hold, elements/status-pill (penalty kind), components/modal (pay),
// elements/price, components/toast, components/state-block, loading/skeletons.
//
// My penalties: what the user owes and why, paying from the wallet, and the hold with "Ask for a review". Also exports the
// banner every shop page shows under the nav while the user owes something or is on hold.

import Link from "next/link";
import { useEffect, useState } from "react";

import { Button } from "@/components/button/button";
import { formatDeadline } from "@/components/code-display/code-display";
import { Icon } from "@/components/icon/icon";
import { ConfirmDialog, FormDialog, FormError, modalErrorMessage } from "@/components/modal/modal";
import { TextArea } from "@/components/text-field/text-field";
import { SiteNav } from "@/components/nav/nav";
import { formatPeso } from "@/components/price/price";
import { ListSkeleton } from "@/components/skeleton/skeleton";
import { StateBlock, reasonOf, variantOf } from "@/components/state-block/state-block";
import { StatusPill } from "@/components/status-pill/status-pill";
import { showToast } from "@/components/toast/toast";
import { useAuth } from "@/contexts/auth-context";
import { useMyPenalties } from "@/components/hold-banner/hold-banner";
import { PayToPanel, ProofForm } from "@/components/top-up-form/proof-form";
import { paymentsApi, penaltiesApi, type ApiPaymentOptions, type ApiPenalty } from "@/lib/api-client";

import "../shop-lockers/shop-lockers.css";
import "./shop-penalties.css";

export const KIND_WORD: Record<string, string> = {
  WRONG_ITEM_RETURN: "A different or damaged item was returned",
  LATE_RETURN: "A return was not made in time",
  LOCKER_LEFT_OPEN: "A locker was left open",
  STOCK_SHORTFALL: "More units were taken than paid for",
  NO_DROP_OFF: "An approved listing was never dropped off",
  UNCOLLECTED_ITEM: "An item was left in an ended locker",
  REPEAT_NO_SHOW: "Pickups were missed again and again",
  ADMIN_ISSUED: "Issued by an admin",
};

/** Phase 5E E6.2: paying a penalty by GCash: the QR and amount, then the proof (docs/decisions/gcash-qr-and-proofs.md). */
function GcashPay({ p, options, onSent }: { p: ApiPenalty; options: ApiPaymentOptions | null; onSent: () => void }) {
  return (
    <div className="pen-gcash" data-penalty-gcash="">
      {options && <PayToPanel amount={Number(p.amount)} payTo={options} />}
      <ProofForm
        data-proof-for={p.id}
        rejectedReason={p.proof?.status === "REJECTED" ? p.proof.rejectReason : undefined}
        onSend={async (gcashRef, file) => {
          await paymentsApi.penaltyProof(p.id, gcashRef, file);
          showToast({ tone: "success", title: "Proof sent", detail: "An admin checks it against GCash, then marks the penalty paid." });
          onSent();
        }}
      />
    </div>
  );
}

function Row({
  p,
  onPay,
  options,
  onChanged,
}: {
  p: ApiPenalty;
  onPay: (p: ApiPenalty) => void;
  options?: ApiPaymentOptions | null;
  onChanged?: () => void;
}) {
  const [gcash, setGcash] = useState(p.proof?.status === "REJECTED");
  const [disputing, setDisputing] = useState(false);
  const waiting = p.status === "OPEN" && p.proof?.status === "SUBMITTED";
  return (
    <li className="locker-row surface-raised pen-row" data-penalty={p.id} data-status={p.status}>
      <div className="locker-badge pen-plate" aria-hidden>
        <span className="type-caption text-paper-11">{p.status === "OPEN" ? "Owed" : p.status === "PAID" ? "Paid" : "Waived"}</span>
        <span className="type-title-4 tnum">{formatPeso(Number(p.amount)).replace(".00", "")}</span>
      </div>
      <div className="locker-text">
        <div className="locker-top">
          <h3 className="type-body font-semibold">{KIND_WORD[p.kind] ?? p.kind}</h3>
          <StatusPill kind="penalty" status={p.status} size="sm" />
        </div>
        <p className="type-body-sm" data-penalty-reason="">
          &ldquo;{p.reason}&rdquo;
        </p>
        {/* Phase 5E E11.6: what it is about. The recording is for admins and the locker's seller, so it is only mentioned. */}
        {p.evidence && (p.evidence.item || p.evidence.opening) && (
          <p className="type-body-sm text-paper-11" data-penalty-evidence="">
            {p.evidence.item ? `About ${p.evidence.item.title}` : "About a locker"}
            {p.evidence.opening
              ? ` · locker ${p.evidence.opening.slotId} opened ${formatDeadline(p.evidence.opening.unlockedAt)}${p.evidence.opening.recorded ? "; an admin reviewed its recording" : ""}`
              : ""}
          </p>
        )}
        <p className="type-body-sm text-paper-11">
          {formatDeadline(p.createdAt)}
          {p.status === "PAID" && p.paidAt ? ` · paid ${formatDeadline(p.paidAt)}${p.paidVia === "GCASH" ? " by GCash" : p.paidVia === "WALLET" ? " from your wallet" : ""}` : ""}
          {p.status === "WAIVED" ? " · waived by an admin" : ""}
        </p>
        {/* Phase 5E E11.17: your side, once, while it is owed; then the admin's answer in words. */}
        {p.disputedAt && (
          <p className="type-body-sm" data-penalty-dispute={p.disputeDecision ?? "asked"}>
            <span className="font-semibold">
              {p.disputeDecision === "UPHELD" ? "Your dispute was reviewed: the penalty stands" : p.disputeDecision === "WAIVED" ? "Your dispute was accepted: the penalty was waived" : "You disputed this: an admin will answer"}
            </span>
            {p.disputeDecision && p.disputeNote ? <> &mdash; &ldquo;{p.disputeNote}&rdquo;</> : p.disputeText ? <> &mdash; &ldquo;{p.disputeText}&rdquo;</> : null}
          </p>
        )}
        {waiting && (
          <p className="type-body-sm font-semibold" data-penalty-proof="sent">
            GCash proof sent (ref {p.proof?.gcashReference}). An admin is checking it.
          </p>
        )}
        {p.status === "OPEN" && !waiting && (
          <div className="locker-actions">
            <Button size="sm" onClick={() => onPay(p)} data-penalty-pay="">
              Pay {formatPeso(Number(p.amount))} from my wallet
            </Button>
            {!gcash && (
              <Button size="sm" variant="secondary" onClick={() => setGcash(true)} data-penalty-gcash-open="">
                Pay by GCash
              </Button>
            )}
            {!p.disputedAt && (
              <Button size="sm" variant="ghost" onClick={() => setDisputing(true)} data-penalty-dispute-open="">
                Dispute
              </Button>
            )}
          </div>
        )}
        {p.status === "OPEN" && !waiting && gcash && <GcashPay p={p} options={options ?? null} onSent={() => onChanged?.()} />}
        <FormDialog
          open={disputing}
          onClose={() => setDisputing(false)}
          title="Dispute this penalty"
          description="Tell an admin your side. You can do this once; they read it beside the recording and answer you."
          submitLabel="Send"
          data-penalty-dispute-dialog=""
          onSubmit={async (form) => {
            const text = String(new FormData(form).get("text") ?? "").trim();
            if (text.length < 10) throw new FormError({ text: "Tell us your side (at least 10 characters)." });
            try {
              await penaltiesApi.dispute(p.id, text);
            } catch (e) {
              throw new Error(modalErrorMessage(e));
            }
            setDisputing(false);
            showToast({ tone: "success", title: "Dispute sent", detail: "An admin will answer you." });
            onChanged?.();
          }}
        >
          {({ fieldErrors, busy }) => <TextArea label="Your side" name="text" rows={4} maxChars={500} hint="At least 10 characters." disabled={busy} error={fieldErrors.text} data-penalty-dispute-text="" />}
        </FormDialog>
      </div>
    </li>
  );
}

export function ShopPenalties() {
  const { user, loading: authLoading, refreshUser } = useAuth();
  const { state, reload } = useMyPenalties(!!user);
  const [paying, setPaying] = useState<ApiPenalty | null>(null);
  const [asking, setAsking] = useState(false);
  const [options, setOptions] = useState<ApiPaymentOptions | null>(null);

  // The GCash QR and account for "Pay by GCash"; the page works without them (the number is then not shown).
  useEffect(() => {
    if (!user) return;
    paymentsApi.options().then(setOptions, () => setOptions(null));
  }, [user]);

  const gate = authLoading ? "loading" : !user ? "signed-out" : state.kind;
  const data = state.kind === "ready" ? state.data : null;
  const open = data?.penalties.filter((p) => p.status === "OPEN") ?? [];
  const past = data?.penalties.filter((p) => p.status !== "OPEN") ?? [];
  const paid = past.filter((p) => p.status === "PAID").reduce((s, p) => s + Number(p.amount), 0);
  const balance = user ? Number(user.walletBalance) : 0;

  const askReview = async () => {
    setAsking(true);
    try {
      await penaltiesApi.requestReview();
      showToast({ tone: "success", title: "Review asked for", detail: "An admin will look at your account." });
      await reload();
    } catch (e) {
      showToast({ tone: "error", title: "Could not ask for a review", detail: (e as Error).message });
    } finally {
      setAsking(false);
    }
  };

  return (
    <div className="lockers" data-penalties-ready={gate}>
      <SiteNav />
      <main className="lockers-main" id="main">
        <header className="lockers-head">
          <div>
            <h1 className="type-title-1">My penalties</h1>
            <p className="type-body text-paper-11">What you owe for broken rules, why, and how to clear it.</p>
          </div>
        </header>

        {gate === "signed-out" && (
          <StateBlock variant="empty" title="Log in to see your penalties" action={{ label: "Log in", href: "/auth/login?next=/penalties" }} data-penalties-state="signed-out">
            Penalties and any hold on your account are here once you are signed in.
          </StateBlock>
        )}
        {(gate === "loading" || (state.kind === "loading" && user)) && <ListSkeleton thumb="none" />}
        {state.kind === "failed" && user && (
          <StateBlock variant={variantOf(state.error)} title="Your penalties did not load" reason={reasonOf(state.error)} action={{ label: "Try again", onClick: () => void reload() }} data-penalties-state="failed" />
        )}

        {data && user && (
          <>
            {data.restricted && (
              <section className="pen-hold" data-penalties-hold={data.reviewRequestedAt ? "asked" : "not-asked"}>
                <Icon name="warning" size="md" />
                <div>
                  <h2 className="type-title-4">Your account is on hold</h2>
                  <p className="type-body-sm text-paper-11">
                    You cannot buy, list or rent a locker until an admin reviews your account. Paying what you owe does not lift the hold by itself.
                  </p>
                  {data.reviewRequestedAt ? (
                    <p className="type-body-sm font-semibold" data-penalties-review-asked="">
                      You asked for a review {formatDeadline(data.reviewRequestedAt)}. An admin will look at it.
                    </p>
                  ) : (
                    <Button size="sm" variant="secondary" loading={asking} onClick={askReview} className="mt-sp-2" data-penalties-ask="">
                      Ask for a review
                    </Button>
                  )}
                </div>
              </section>
            )}

            <section className="lockers-stats" aria-label="Your penalties in numbers">
              <div className="lockers-stat surface-raised" data-stat="owed">
                <span className="type-title-2 tnum">{formatPeso(data.owed)}</span>
                <span className="type-body-sm text-paper-11">owed now</span>
              </div>
              <div className="lockers-stat surface-raised" data-stat="open">
                <span className="type-title-2 tnum">{open.length}</span>
                <span className="type-body-sm text-paper-11">{open.length === 1 ? "penalty" : "penalties"} to pay</span>
              </div>
              <div className="lockers-stat surface-raised" data-stat="paid">
                <span className="type-title-2 tnum">{formatPeso(paid)}</span>
                <span className="type-body-sm text-paper-11">paid so far</span>
              </div>
            </section>

            {open.length === 0 ? (
              <StateBlock variant="empty" title="Nothing owed" data-penalties-state="empty">
                Penalties appear here if a rule is broken: a different item returned, a locker left open, a listing never dropped off.
              </StateBlock>
            ) : (
              <ul className="lockers-list" data-penalties-count={open.length}>
                {open.map((p) => (
                  <Row key={p.id} p={p} onPay={setPaying} options={options} onChanged={() => void reload()} />
                ))}
              </ul>
            )}

            {past.length > 0 && (
              <section className="lockers-past" aria-labelledby="penalties-past-title">
                <h2 id="penalties-past-title" className="type-title-4">
                  Paid and waived
                </h2>
                <ul className="lockers-list" data-penalties-past={past.length}>
                  {past.map((p) => (
                    <Row key={p.id} p={p} onPay={setPaying} />
                  ))}
                </ul>
              </section>
            )}
          </>
        )}

        <ConfirmDialog
          open={!!paying}
          onClose={() => setPaying(null)}
          title={`Pay ${formatPeso(Number(paying?.amount ?? 0))}?`}
          confirmLabel="Pay from my wallet"
          data-penalties-pay-dialog=""
          onConfirm={async () => {
            if (!paying) return;
            await penaltiesApi.pay(paying.id);
            showToast({ tone: "success", title: "Penalty paid", detail: KIND_WORD[paying.kind] ?? paying.kind });
            setPaying(null);
            void refreshUser();
            await reload();
          }}
        >
          {paying && (
            <>
              It comes out of your wallet now ({formatPeso(balance)}).{" "}
              {balance < Number(paying.amount) ? (
                <>
                  Your wallet is short: <Link href="/wallet">top up</Link> first.
                </>
              ) : (
                `${formatPeso(balance - Number(paying.amount))} is left after paying.`
              )}
            </>
          )}
        </ConfirmDialog>
      </main>
    </div>
  );
}
