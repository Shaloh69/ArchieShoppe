"use client";

// Reference: design/references/pages/admin-problem-reports/
//
// NEW /problem-reports (Phase 5E E11.16/E11.18), from the template (CLAUDE.md §1 rule 2a): the stock/openings pages' structure
// (head, SegmentedControl filters, raised rows with a plate at the left), the decide FormDialog (template RadioGroup + Checkbox +
// TextArea) with what the admin needs on one screen above the form: the parties, the order or listing, the locker openings, the
// photos. Dismiss, or one or more actions (refund the buyer while the money is held, a penalty, take the listing down, deactivate).
// The existing analytics page keeps /reports; this queue is /problem-reports.

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { Button } from "@/components/button/button";
import { Checkbox, CheckboxGroup, RadioGroup } from "@/components/choice/choice";
import { formatWhen } from "@/components/event-timeline/event-timeline";
import { FormDialog, FormError, modalErrorMessage } from "@/components/modal/modal";
import { formatPeso } from "@/components/price/price";
import { Bone, SkeletonGroup } from "@/components/skeleton/skeleton";
import { StateBlock, reasonOf, variantOf } from "@/components/state-block/state-block";
import { SegmentedControl } from "@/components/tabs/tabs";
import { TextArea, TextField } from "@/components/text-field/text-field";
import { ROLE_WORD } from "@/components/openings-admin/openings-admin";
import {
  mediaSrc,
  problemReportsApi,
  type ProblemAction,
  type ProblemReportDetail,
  type ProblemReportRow,
  type ProblemTarget,
} from "@/lib/api-client";

import "../subscriptions-admin/subscriptions-admin.css";
import "./problem-reports-admin.css";

type State = { kind: "loading" } | { kind: "failed"; error: unknown } | { kind: "ready"; rows: ProblemReportRow[]; open: number };

export const REASON_WORD: Record<string, string> = {
  TOOK_MORE_THAN_PAID: "Took more than was paid for",
  WRONG_OR_DAMAGED_ITEM: "Wrong or damaged item",
  LOCKER_LEFT_OPEN: "Locker left open",
  DID_NOT_SHOW: "Did not show",
  PROHIBITED_LISTING: "Prohibited listing",
  FAKE_LISTING: "Fake listing",
  NEVER_DROPPED_OFF: "Never dropped off",
  ABUSE: "Abuse",
  OTHER: "Something else",
};
const TARGET_WORD: Record<ProblemTarget, string> = { ORDER: "Order", LISTING: "Listing", USER: "User" };
const SIDE_WORD = { BUYER: "the buyer", SELLER: "the seller" } as const;
const STATUS_WORD = { OPEN: "To decide", ACTIONED: "Actioned", DISMISSED: "Dismissed" } as const;
const ACTION_WORD: Record<string, string> = { PENALTY: "a penalty", REFUND_BUYER: "the buyer refunded", HIDE_LISTING: "the listing taken down", DEACTIVATE_USER: "the account deactivated" };

const STATUS = [
  { value: "open", label: "To decide" },
  { value: "done", label: "Decided" },
];
const TARGETS = [
  { value: "all", label: "All" },
  { value: "ORDER", label: "Orders" },
  { value: "LISTING", label: "Listings" },
  { value: "USER", label: "Users" },
];

function Row({ r, onDecide }: { r: ProblemReportRow; onDecide: (r: ProblemReportRow) => void }) {
  return (
    <li className="subs-row prob-row" data-report={r.id} data-status={r.status} data-target={r.target}>
      <div className="subs-plate prob-plate" aria-hidden>
        <span className="subs-plate-label">Report</span>
        <span className="prob-plate-word">{TARGET_WORD[r.target]}</span>
      </div>
      <div className="subs-text">
        <div className="subs-top">
          <p className="subs-title">
            {REASON_WORD[r.reason] ?? r.reason}
            <span className="subs-muted">
              {" "}
              · from {r.reporter.fullName}
              {r.side ? ` (${SIDE_WORD[r.side]})` : ""}
            </span>
          </p>
          <span className="prob-state" data-tone={r.status === "OPEN" ? "caution" : "neutral"}>
            {STATUS_WORD[r.status]}
          </span>
        </div>
        <p className="prob-text" data-report-text="">
          “{r.text}”
        </p>
        <p className="subs-muted">
          {formatWhen(r.createdAt)}
          {r.mediaCount > 0 ? ` · ${r.mediaCount} photo${r.mediaCount === 1 ? "" : "s"} or video${r.mediaCount === 1 ? "" : "s"}` : ""}
        </p>
        {r.status === "OPEN" ? (
          <div className="subs-actions">
            <Button size="sm" onClick={() => onDecide(r)} data-report-decide="">
              Decide
            </Button>
          </div>
        ) : (
          <p className="subs-muted" data-report-decided="">
            {STATUS_WORD[r.status]} {r.decidedAt ? formatWhen(r.decidedAt) : ""}
            {r.decision ? `: “${r.decision}”` : ""}
          </p>
        )}
      </div>
    </li>
  );
}

/** What the admin reads before deciding. */
function Detail({ d }: { d: ProblemReportDetail }) {
  const item = d.order?.item ?? d.item;
  return (
    <div className="prob-detail" data-report-detail="">
      <p className="prob-detail-text">“{d.report.text}”</p>
      <ul className="prob-facts">
        <li>
          Reported by {d.report.reporter.fullName}
          {d.report.side ? ` (${SIDE_WORD[d.report.side]})` : ""}, {formatWhen(d.report.createdAt)}
        </li>
        {d.order && (
          <>
            <li data-detail-order="">
              Order: {d.order.item.title} · {formatPeso(Number(d.order.amount))} · {d.order.status.toLowerCase().replace("_", " ")}
              {d.order.slotId ? ` · locker ${d.order.slotId}` : ""}
            </li>
            <li>
              Buyer {d.order.buyer.fullName}, seller {d.order.seller.fullName}
            </li>
          </>
        )}
        {!d.order && item && (
          <li data-detail-listing="">
            Listing: {item.title} ({item.status.toLowerCase()}) by {d.item?.seller.fullName}
          </li>
        )}
        {d.target && <li>About {d.target.fullName}{d.target.deactivatedAt ? " (already deactivated)" : ""}</li>}
        {d.penaltiesOnTarget > 0 && <li>{d.penaltiesOnTarget} earlier penalt{d.penaltiesOnTarget === 1 ? "y" : "ies"} on record</li>}
        {d.otherReports > 0 && <li>{d.otherReports} other report{d.otherReports === 1 ? "" : "s"} about the same order or person</li>}
      </ul>
      {d.report.media.length > 0 && (
        <ul className="prob-media" data-detail-media={d.report.media.length}>
          {d.report.media.map((m) => (
            <li key={m.id}>
              {m.kind === "VIDEO" ? (
                <video src={mediaSrc(m.url)} controls preload="metadata" />
              ) : (
                <a href={mediaSrc(m.url)} target="_blank" rel="noreferrer" aria-label="Open the photo full size">
                  <img src={mediaSrc(m.url)} alt="Evidence added by the reporter" />
                </a>
              )}
            </li>
          ))}
        </ul>
      )}
      <div className="stock-openings" data-detail-openings={d.openings.length}>
        <p className="stock-openings-title">Locker openings around it</p>
        {d.openings.length === 0 ? (
          <p className="subs-muted">No opening is linked to this report.</p>
        ) : (
          <ul>
            {d.openings.map((o) => (
              <li key={o.id} data-detail-opening={o.role}>
                <span className="tnum">{formatWhen(o.unlockedAt)}</span> · {ROLE_WORD[o.role] ?? o.role}
                {o.recordingStatus === "DONE" ? (
                  <a className="subs-user stock-clip" href={`/openings?review=all&slotId=${o.slotId}`}>
                    watch the clip
                  </a>
                ) : (
                  <span className="subs-muted"> · not recorded</span>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

type Draft = { outcome: "DISMISS" | "ACTION"; refund: boolean; hide: boolean; deactivate: boolean; penalty: boolean };
const NO_DRAFT: Draft = { outcome: "DISMISS", refund: false, hide: false, deactivate: false, penalty: false };

export function ProblemReportsAdmin() {
  const params = useSearchParams();
  const router = useRouter();
  const status = params.get("status") === "done" ? "done" : "open";
  const target = (["ORDER", "LISTING", "USER"] as const).find((t) => t === params.get("target")) ?? null;
  const [state, setState] = useState<State>({ kind: "loading" });
  const [deciding, setDeciding] = useState<ProblemReportRow | null>(null);
  const [detail, setDetail] = useState<ProblemReportDetail | null>(null);
  const [detailError, setDetailError] = useState<unknown>(null);
  const [draft, setDraft] = useState<Draft>(NO_DRAFT);

  const load = useCallback(async () => {
    try {
      const r = await problemReportsApi.list(status, target ?? undefined);
      setState({ kind: "ready", rows: r.reports, open: r.open });
    } catch (error) {
      setState({ kind: "failed", error });
    }
  }, [status, target]);

  useEffect(() => {
    setState({ kind: "loading" });
    void load();
  }, [load]);

  const open = (r: ProblemReportRow) => {
    setDraft(NO_DRAFT);
    setDetail(null);
    setDetailError(null);
    setDeciding(r);
    problemReportsApi.detail(r.id).then(setDetail, setDetailError);
  };

  const url = (s: string, t: string | null) => {
    const q = new URLSearchParams();
    if (s !== "open") q.set("status", s);
    if (t) q.set("target", t);
    return `/problem-reports${q.size ? `?${q}` : ""}`;
  };

  const rows = state.kind === "ready" ? state.rows : [];
  const refundable = detail?.order?.status === "HELD";
  const hideable = !!detail?.item && (detail.item.status === "DRAFT" || detail.item.status === "ACTIVE");
  const parties = detail
    ? [
        ...(detail.order ? [{ id: detail.order.buyer.id, name: `${detail.order.buyer.fullName} (buyer)` }, { id: detail.order.seller.id, name: `${detail.order.seller.fullName} (seller)` }] : []),
        ...(!detail.order && detail.item ? [{ id: detail.item.seller.id, name: `${detail.item.seller.fullName} (seller)` }] : []),
        ...(detail.target ? [{ id: detail.target.id, name: detail.target.fullName }] : []),
      ].filter((p, i, all) => all.findIndex((q) => q.id === p.id) === i)
    : [];
  const deactivatable = detail?.target && !detail.target.deactivatedAt ? detail.target : null;

  return (
    <article className="subs" data-problem-reports={state.kind}>
      <header className="subs-head">
        <h1 className="subs-h1">Problem reports</h1>
        <p className="subs-muted">
          Buyers and sellers report an order, a listing or a person here. Read what happened, look at the locker openings and any photos,
          then dismiss it or act: refund the buyer, charge a penalty, take a listing down, or deactivate an account. Both sides are told the
          outcome and your note, never what was done to the other person.
          {state.kind === "ready" && state.open > 0 ? ` ${state.open} waiting.` : ""}
        </p>
      </header>

      <div className="subs-filters">
        <SegmentedControl legend="Status" legendHidden name="problem-status" value={status} onChange={(v) => router.replace(url(v, target))} options={STATUS} data-problem-status="" />
        <SegmentedControl legend="About" legendHidden name="problem-target" value={target ?? "all"} onChange={(v) => router.replace(url(status, v === "all" ? null : v))} options={TARGETS} data-problem-target="" />
      </div>

      {state.kind === "loading" && (
        <SkeletonGroup label="Loading the reports" className="subs-list">
          {[0, 1].map((i) => (
            <Bone key={i} shape="block" w="100%" h="8rem" />
          ))}
        </SkeletonGroup>
      )}
      {state.kind === "failed" && (
        <StateBlock variant={variantOf(state.error)} title="The reports did not load" reason={reasonOf(state.error)} action={{ label: "Try again", onClick: () => void load() }} />
      )}
      {state.kind === "ready" &&
        (rows.length === 0 ? (
          <StateBlock variant="empty" title={status === "open" ? "Nothing to decide" : "Nothing decided yet"}>
            Reports appear when someone uses “Report a problem” on an order, a listing or a profile.
          </StateBlock>
        ) : (
          <ul className="subs-list" data-problem-count={rows.length}>
            {rows.map((r) => (
              <Row key={r.id} r={r} onDecide={open} />
            ))}
          </ul>
        ))}

      <FormDialog
        open={!!deciding}
        onClose={() => setDeciding(null)}
        title={`Decide: ${deciding ? REASON_WORD[deciding.reason] ?? deciding.reason : ""}`}
        description={deciding ? `${TARGET_WORD[deciding.target]} report from ${deciding.reporter.fullName}` : undefined}
        submitLabel="Decide"
        data-problem-decide-dialog=""
        onSubmit={async (form) => {
          if (!deciding) return;
          const data = new FormData(form);
          const note = String(data.get("note") ?? "").trim();
          const errors: Record<string, string> = {};
          if (note.length < 3) errors.note = "Say how you decided (at least 3 characters).";
          const actions: ProblemAction[] = [];
          if (draft.outcome === "ACTION") {
            if (draft.refund) actions.push({ type: "REFUND_BUYER" });
            if (draft.hide) actions.push({ type: "HIDE_LISTING" });
            if (draft.deactivate && deactivatable) actions.push({ type: "DEACTIVATE_USER", userId: deactivatable.id });
            if (draft.penalty) {
              const amount = Number(data.get("amount"));
              const reason = String(data.get("penaltyReason") ?? "").trim();
              const userId = String(data.get("penaltyUser") ?? "");
              if (!userId) errors.penaltyUser = "Choose who is charged.";
              if (!Number.isFinite(amount) || amount <= 0 || amount > 1000) errors.amount = "An amount from ₱1 to ₱1,000.";
              if (reason.length < 5) errors.penaltyReason = "Say what it is for (at least 5 characters).";
              if (!errors.penaltyUser && !errors.amount && !errors.penaltyReason) actions.push({ type: "PENALTY", userId, kind: "ADMIN_ISSUED", amount, reason });
            }
            if (actions.length === 0 && Object.keys(errors).length === 0) errors.outcome = "Choose at least one action, or dismiss the report.";
          }
          if (Object.keys(errors).length) throw new FormError(errors);
          try {
            await problemReportsApi.decide(deciding.id, draft.outcome === "DISMISS" ? { outcome: "DISMISS", note } : { outcome: "ACTION", note, actions });
          } catch (e) {
            throw new Error(modalErrorMessage(e));
          }
          setDeciding(null);
          await load();
        }}
      >
        {({ fieldErrors, busy }) => (
          <>
            {detail ? <Detail d={detail} /> : detailError ? <p className="subs-muted">The details did not load: {reasonOf(detailError)}</p> : <Bone shape="block" w="100%" h="6rem" />}
            <RadioGroup
              legend="Decision"
              name="outcome"
              value={draft.outcome}
              onValueChange={(v) => setDraft({ ...draft, outcome: v as Draft["outcome"] })}
              error={fieldErrors.outcome}
              options={[
                { value: "DISMISS", label: "Dismiss", hint: "Nothing is done to anyone" },
                { value: "ACTION", label: "Act on it", hint: "Choose what to do below" },
              ]}
              data-problem-outcome=""
            />
            {draft.outcome === "ACTION" && (
              <CheckboxGroup legend="What to do" data-problem-actions="">
                {refundable && <Checkbox label="Refund the buyer" hint="The money is still held: it goes back to their wallet" checked={draft.refund} onChange={(e) => setDraft({ ...draft, refund: e.target.checked })} disabled={busy} data-action="refund" />}
                {hideable && <Checkbox label="Take the listing down" hint="It comes off sale and the seller is told" checked={draft.hide} onChange={(e) => setDraft({ ...draft, hide: e.target.checked })} disabled={busy} data-action="hide" />}
                {deactivatable && <Checkbox label={`Deactivate ${deactivatable.fullName}`} hint="They cannot sign in until an admin turns the account back on" checked={draft.deactivate} onChange={(e) => setDraft({ ...draft, deactivate: e.target.checked })} disabled={busy} data-action="deactivate" />}
                <Checkbox label="Charge a penalty" hint="They owe it until they pay or you waive it" checked={draft.penalty} onChange={(e) => setDraft({ ...draft, penalty: e.target.checked })} disabled={busy} data-action="penalty" />
              </CheckboxGroup>
            )}
            {draft.outcome === "ACTION" && draft.penalty && (
              <div className="prob-penalty" data-problem-penalty="">
                <RadioGroup
                  legend="Who is charged"
                  name="penaltyUser"
                  options={parties.map((p) => ({ value: p.id, label: p.name }))}
                  error={fieldErrors.penaltyUser}
                  data-problem-penalty-user=""
                />
                <TextField label="Amount (₱)" name="amount" type="number" inputMode="decimal" min={1} max={1000} disabled={busy} error={fieldErrors.amount} data-problem-amount="" />
                <TextArea label="What the penalty is for" name="penaltyReason" rows={2} maxChars={500} disabled={busy} error={fieldErrors.penaltyReason} data-problem-penalty-reason="" />
              </div>
            )}
            <TextArea label="Your note to both sides" name="note" rows={3} maxChars={500} disabled={busy} error={fieldErrors.note} data-problem-note="" />
          </>
        )}
      </FormDialog>
    </article>
  );
}
