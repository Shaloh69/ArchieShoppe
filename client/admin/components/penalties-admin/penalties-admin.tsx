"use client";

// Reference: design/references/pages/admin-penalties/
//
// NEW /penalties (Phase 5E E3.4), from the template (CLAUDE.md §1 rule 2a): the rentals page's structure (admin /subscriptions:
// head, SegmentedControl filter, raised rows, scoped by ?userId=), elements/status-pill (penalty kind), components/modal
// (FormDialog to issue and to waive with a note, ConfirmDialog to lift a hold), elements/price. Accounts on hold come first:
// they are what an admin acts on. Amounts and rules are the API's (docs/decisions/penalties-and-manual-payments.md).

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { Button } from "@/components/button/button";
import { formatWhen } from "@/components/event-timeline/event-timeline";
import { ConfirmDialog, FormDialog, FormError, modalErrorMessage } from "@/components/modal/modal";
import { formatPeso } from "@/components/price/price";
import { Bone, SkeletonGroup } from "@/components/skeleton/skeleton";
import { StateBlock, reasonOf, variantOf } from "@/components/state-block/state-block";
import { StatusPill } from "@/components/status-pill/status-pill";
import { SegmentedControl } from "@/components/tabs/tabs";
import { TextArea, TextField } from "@/components/text-field/text-field";
import { penaltiesApi, type AdminPenalty, type HeldUser } from "@/lib/api-client";

import "../subscriptions-admin/subscriptions-admin.css";
import "./penalties-admin.css";

type State = { kind: "loading" } | { kind: "failed"; error: unknown } | { kind: "ready"; rows: AdminPenalty[]; onHold: HeldUser[] };

export const KIND_WORD: Record<string, string> = {
  WRONG_ITEM_RETURN: "Wrong or damaged item returned",
  LATE_RETURN: "Return not made in time",
  LOCKER_LEFT_OPEN: "Locker left open",
  STOCK_SHORTFALL: "Took more than paid for",
  NO_DROP_OFF: "Never dropped off",
  UNCOLLECTED_ITEM: "Item left in an ended locker",
  REPEAT_NO_SHOW: "Repeated no-show",
  ADMIN_ISSUED: "Issued by an admin",
};

const STATUS = [
  { value: "OPEN", label: "Owed" },
  { value: "PAID", label: "Paid" },
  { value: "WAIVED", label: "Waived" },
  { value: "ALL", label: "All" },
];

function Row({ p, onWaive, onUphold }: { p: AdminPenalty; onWaive: (p: AdminPenalty) => void; onUphold: (p: AdminPenalty) => void }) {
  return (
    <li className="subs-row pen-row" data-penalty={p.id} data-status={p.status}>
      <div className="subs-plate pen-amount" aria-hidden>
        <span className="subs-plate-label">{p.status === "OPEN" ? "Owed" : p.status === "PAID" ? "Paid" : "Waived"}</span>
        <span className="pen-amount-no tnum">{formatPeso(Number(p.amount)).replace(".00", "")}</span>
      </div>
      <div className="subs-text">
        <div className="subs-top">
          <p className="subs-title">
            {KIND_WORD[p.kind] ?? p.kind} · <a href={`/penalties?userId=${p.user.id}`} className="subs-user">{p.user.fullName}</a>
            <span className="subs-muted"> {p.user.email}</span>
          </p>
          <StatusPill kind="penalty" status={p.status} size="sm" />
        </div>
        <p className="subs-contents" data-penalty-reason="">
          &ldquo;{p.reason}&rdquo;
        </p>
        {/* Phase 5E E11.6: the evidence behind the penalty (the item, the order, the locker opening and its recording). */}
        {p.evidence && (p.evidence.item || p.evidence.order || p.evidence.opening) && (
          <p className="subs-muted" data-penalty-evidence="">
            About:
            {p.evidence.item && <> {p.evidence.item.title}</>}
            {p.evidence.order && (
              <>
                {" · order "}
                <span className="tnum">{p.evidence.order.id.slice(-6)}</span>
              </>
            )}
            {p.evidence.opening && (
              <>
                {" · locker "}
                {p.evidence.opening.slotId} opened {formatWhen(p.evidence.opening.unlockedAt)}{" "}
                {p.evidence.opening.recordingUrl ? (
                  <a href={`/openings?review=all&slotId=${p.evidence.opening.slotId}`} className="subs-user" data-penalty-recording="">
                    watch the recording
                  </a>
                ) : (
                  <span>(not recorded)</span>
                )}
              </>
            )}
          </p>
        )}
        <p className="subs-muted">
          {p.issuedById ? "Issued" : "Issued automatically"} {formatWhen(p.createdAt)}
          {p.status === "PAID" && p.paidAt ? ` · paid ${formatWhen(p.paidAt)}${p.paidVia ? ` (${p.paidVia === "WALLET" ? "wallet" : "GCash"})` : ""}` : ""}
          {p.status === "WAIVED" && p.waivedAt ? ` · waived ${formatWhen(p.waivedAt)}${p.waiveNote ? `: ${p.waiveNote}` : ""}` : ""}
        </p>
        {/* Phase 5E E11.17: the person's side, beside the evidence above; answered by keeping it (a reason) or waiving. */}
        {p.disputedAt && (
          <p className="subs-contents" data-penalty-dispute={p.disputeDecision ?? "open"}>
            <strong>{p.disputeDecision ? (p.disputeDecision === "UPHELD" ? "Disputed, kept" : "Disputed, waived") : "Disputed by them"}</strong>: &ldquo;{p.disputeText}&rdquo;
            {p.disputeNote ? ` · your answer: “${p.disputeNote}”` : ""}
          </p>
        )}
        {p.status === "OPEN" && (
          <div className="subs-actions">
            {p.disputedAt && !p.disputeDecision && (
              <Button size="sm" variant="secondary" onClick={() => onUphold(p)} data-penalty-uphold="">
                Keep it
              </Button>
            )}
            <Button size="sm" variant="ghost" onClick={() => onWaive(p)} data-penalty-waive="">
              Waive
            </Button>
          </div>
        )}
      </div>
    </li>
  );
}

export function PenaltiesAdmin() {
  const params = useSearchParams();
  const router = useRouter();
  const userId = params.get("userId") ?? "";
  const status = params.get("status") ?? "OPEN";
  const [state, setState] = useState<State>({ kind: "loading" });
  const [waiving, setWaiving] = useState<AdminPenalty | null>(null);
  const [upholding, setUpholding] = useState<AdminPenalty | null>(null);
  const [lifting, setLifting] = useState<HeldUser | null>(null);
  const [issuing, setIssuing] = useState(false);

  const load = useCallback(async () => {
    try {
      const q: Record<string, string> = { limit: "100" };
      if (status !== "ALL") q.status = status;
      if (userId) q.userId = userId;
      const res = await penaltiesApi.adminAll(q);
      setState({ kind: "ready", rows: res.penalties, onHold: res.onHold });
    } catch (error) {
      setState({ kind: "failed", error });
    }
  }, [status, userId]);

  useEffect(() => {
    setState({ kind: "loading" });
    void load();
  }, [load]);

  const setStatus = (v: string) => {
    const next = new URLSearchParams(params.toString());
    if (v === "OPEN") next.delete("status");
    else next.set("status", v);
    router.replace(`/penalties${next.toString() ? `?${next}` : ""}`);
  };

  const rows = state.kind === "ready" ? state.rows : [];
  const held = state.kind === "ready" ? state.onHold : [];
  const scoped = rows.find((r) => r.user.id === userId)?.user ?? held.find((h) => h.id === userId);
  const owed = rows.filter((r) => r.status === "OPEN").reduce((s, r) => s + Number(r.amount), 0);

  return (
    <article className="subs" data-penalties={state.kind}>
      <header className="subs-head pen-head">
        <div>
          <h1 className="subs-h1">Penalties</h1>
          <p className="subs-muted">What users owe for broken rules, who is on hold, and the review that lifts a hold. Waiving credits nothing.</p>
        </div>
        {userId && (
          <Button onClick={() => setIssuing(true)} data-penalty-issue="">
            Issue a penalty{scoped ? ` to ${scoped.fullName}` : ""}
          </Button>
        )}
      </header>

      {held.length > 0 && (
        <section className="pen-held" aria-labelledby="pen-held-title" data-penalties-held={held.length}>
          <h2 id="pen-held-title" className="pen-h2">
            On hold ({held.length})
          </h2>
          <ul className="subs-list">
            {held.map((h) => (
              <li key={h.id} className="pen-held-row" data-held={h.id}>
                <div>
                  <p className="subs-title">
                    <a href={`/penalties?userId=${h.id}&status=ALL`} className="subs-user">
                      {h.fullName}
                    </a>
                    <span className="subs-muted"> {h.email}</span>
                  </p>
                  <p className="subs-muted">
                    On hold since {h.restrictedUntilReviewAt ? formatWhen(h.restrictedUntilReviewAt) : "—"}
                    {h.reviewRequestedAt ? ` · asked for a review ${formatWhen(h.reviewRequestedAt)}` : " · has not asked for a review"}
                  </p>
                </div>
                <Button size="sm" variant="secondary" onClick={() => setLifting(h)} data-held-lift="">
                  Lift the hold
                </Button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="subs-filters">
        <SegmentedControl legend="Status" legendHidden name="pen-status" value={status} onChange={setStatus} options={STATUS} data-penalties-filter="" />
        {userId && (
          <p className="subs-scope" data-penalties-scope="">
            Penalties of {scoped?.fullName ?? "one user"}
            {status === "OPEN" && rows.length > 0 ? `: ${formatPeso(owed)} owed` : ""} ·{" "}
            <button type="button" className="subs-clear" onClick={() => router.replace("/penalties")}>
              Show everyone
            </button>
          </p>
        )}
      </div>

      {state.kind === "loading" && (
        <SkeletonGroup label="Loading the penalties" className="subs-list">
          {[0, 1, 2].map((i) => (
            <Bone key={i} shape="block" w="100%" h="7rem" />
          ))}
        </SkeletonGroup>
      )}
      {state.kind === "failed" && (
        <StateBlock variant={variantOf(state.error)} title="The penalties did not load" reason={reasonOf(state.error)} action={{ label: "Try again", onClick: () => void load() }} />
      )}
      {state.kind === "ready" &&
        (rows.length === 0 ? (
          <StateBlock variant="empty" title={status === "OPEN" ? "Nobody owes anything" : "No penalties here"}>
            Penalties appear here when an admin issues one (from a return review, the openings or here) or a rule issues one automatically.
          </StateBlock>
        ) : (
          <ul className="subs-list" data-penalties-count={rows.length}>
            {rows.map((p) => (
              <Row key={p.id} p={p} onWaive={setWaiving} onUphold={setUpholding} />
            ))}
          </ul>
        ))}

      <FormDialog
        open={!!waiving}
        onClose={() => setWaiving(null)}
        title="Waive this penalty?"
        description={waiving ? `${formatPeso(Number(waiving.amount))} owed by ${waiving.user.fullName} for "${waiving.reason}". Nothing is credited.` : undefined}
        submitLabel="Waive it"
        data-penalty-waive-dialog=""
        onSubmit={async (form) => {
          if (!waiving) return;
          const note = String(new FormData(form).get("note") ?? "").trim();
          if (note.length < 3) throw new FormError({ note: "Say why it is waived." });
          try {
            await penaltiesApi.waive(waiving.id, note);
          } catch (e) {
            throw new Error(modalErrorMessage(e));
          }
          setWaiving(null);
          await load();
        }}
      >
        {({ fieldErrors, busy }) => <TextArea label="Why" name="note" rows={2} maxChars={300} disabled={busy} error={fieldErrors.note} data-penalty-note="" />}
      </FormDialog>

      <FormDialog
        open={!!upholding}
        onClose={() => setUpholding(null)}
        title="Keep this penalty"
        description={upholding ? `${upholding.user.fullName} disputed it. They read your reason; the penalty stays owed.` : undefined}
        submitLabel="Keep it"
        data-penalty-uphold-dialog=""
        onSubmit={async (form) => {
          if (!upholding) return;
          const note = String(new FormData(form).get("note") ?? "").trim();
          if (note.length < 3) throw new FormError({ note: "Say why it stands." });
          try {
            await penaltiesApi.uphold(upholding.id, note);
          } catch (e) {
            throw new Error(modalErrorMessage(e));
          }
          setUpholding(null);
          await load();
        }}
      >
        {({ fieldErrors, busy }) => <TextArea label="Why it stands" name="note" rows={2} maxChars={500} disabled={busy} error={fieldErrors.note} data-penalty-uphold-note="" />}
      </FormDialog>

      <ConfirmDialog
        open={!!lifting}
        onClose={() => setLifting(null)}
        title={`Lift ${lifting?.fullName ?? "this"}'s hold?`}
        confirmLabel="Lift the hold"
        data-held-lift-dialog=""
        onConfirm={async () => {
          if (!lifting) return;
          await penaltiesApi.lift(lifting.id);
          setLifting(null);
          await load();
        }}
      >
        They can buy, list and rent lockers again. Penalties they still owe stay owed.
      </ConfirmDialog>

      {userId && (
        <FormDialog
          open={issuing}
          onClose={() => setIssuing(false)}
          title={`Issue a penalty${scoped ? ` to ${scoped.fullName}` : ""}`}
          description="They see the reason and the amount, and owe it until they pay or you waive it. At most ₱1,000."
          submitLabel="Issue"
          data-penalty-issue-dialog=""
          onSubmit={async (form) => {
            const data = new FormData(form);
            const amount = Number(data.get("amount"));
            const reason = String(data.get("reason") ?? "").trim();
            const errors: Record<string, string> = {};
            if (!Number.isFinite(amount) || amount <= 0 || amount > 1000) errors.amount = "An amount from ₱1 to ₱1,000.";
            if (reason.length < 5) errors.reason = "Say what happened (at least 5 characters).";
            if (Object.keys(errors).length) throw new FormError(errors);
            try {
              await penaltiesApi.issue({ userId, kind: "ADMIN_ISSUED", amount, reason });
            } catch (e) {
              throw new Error(modalErrorMessage(e));
            }
            setIssuing(false);
            await load();
          }}
        >
          {({ fieldErrors, busy }) => (
            <>
              <TextField label="Amount (₱)" name="amount" type="number" inputMode="decimal" min={1} max={1000} disabled={busy} error={fieldErrors.amount} data-penalty-amount="" />
              <TextArea label="Reason" name="reason" rows={3} maxChars={500} disabled={busy} error={fieldErrors.reason} data-penalty-reason-field="" />
            </>
          )}
        </FormDialog>
      )}
    </article>
  );
}
