"use client";

// Reference: design/references/pages/admin-payment-proofs/
//
// NEW /payment-proofs (Phase 5E E6.3), from the template (CLAUDE.md §1 rule 2a): the stock and penalties pages' structure (head,
// SegmentedControl filters, raised rows with a plate at the left: here the receipt screenshot itself), elements/status-pill (proof
// kind), components/modal (ConfirmDialog to accept, FormDialog to reject with a reason and to change the QR), elements/text-input,
// elements/price. The platform's GCash QR comes first, in a raised card: it is what payers scan. Accept credits the top-up or marks
// the penalty paid exactly once, server side (docs/decisions/gcash-qr-and-proofs.md); this page only asks.

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { Button } from "@/components/button/button";
import { formatWhen } from "@/components/event-timeline/event-timeline";
import { ConfirmDialog, FormDialog, FormError, modalErrorMessage } from "@/components/modal/modal";
import { KIND_WORD } from "@/components/penalties-admin/penalties-admin";
import { formatPeso } from "@/components/price/price";
import { Bone, SkeletonGroup } from "@/components/skeleton/skeleton";
import { StateBlock, reasonOf, variantOf } from "@/components/state-block/state-block";
import { StatusPill } from "@/components/status-pill/status-pill";
import { SegmentedControl } from "@/components/tabs/tabs";
import { Field, TextArea, TextField } from "@/components/text-field/text-field";
import { paymentsApi, type PaymentOptions, type PaymentProof } from "@/lib/api-client";

import "../subscriptions-admin/subscriptions-admin.css";
import "../stock-admin/stock-admin.css";
import "./proofs-admin.css";

type State = { kind: "loading" } | { kind: "failed"; error: unknown } | { kind: "ready"; rows: PaymentProof[]; options: PaymentOptions };

const STATUS = [
  { value: "SUBMITTED", label: "To check" },
  { value: "ACCEPTED", label: "Accepted" },
  { value: "REJECTED", label: "Rejected" },
];
const KIND = [
  { value: "ALL", label: "All" },
  { value: "TOPUP", label: "Top-ups" },
  { value: "PENALTY", label: "Penalties" },
];

/** What the proof pays, in the admin's words. */
function paysFor(p: PaymentProof) {
  if (p.kind === "TOPUP") return `Top-up ${p.topUp?.reference ?? ""}`.trim();
  return `Penalty: ${p.penalty ? (KIND_WORD[p.penalty.kind] ?? p.penalty.kind).toLowerCase() : "unknown"}`;
}

function QrCard({ options, onChange }: { options: PaymentOptions; onChange: () => void }) {
  return (
    <section className="proofs-qr" aria-labelledby="proofs-qr-title" data-proofs-qr={options.qrUrl ? "set" : "none"}>
      <div className="proofs-qr-image">
        {options.qrUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={options.qrUrl} alt="The GCash QR payers scan" data-proofs-qr-img="" />
        ) : (
          <span className="subs-muted">No QR yet</span>
        )}
      </div>
      <div className="subs-text">
        <h2 id="proofs-qr-title" className="subs-title">
          The {options.channel} QR payers scan
        </h2>
        <p className="subs-muted" data-proofs-account="">
          {options.accountName ?? "No account name"}
          {options.accountNumber ? ` · ${options.accountNumber}` : " · no number set"}
        </p>
        <p className="subs-muted">
          Shown on the shop&rsquo;s Top up and Penalties pages with the amount to send. Payers then send their GCash reference number and
          a screenshot, listed below.
        </p>
        <div className="subs-actions">
          <Button size="sm" variant="secondary" onClick={onChange} data-proofs-qr-change="">
            {options.qrUrl ? "Change the QR or account" : "Upload the QR"}
          </Button>
        </div>
      </div>
    </section>
  );
}

function Row({ p, onAccept, onReject }: { p: PaymentProof; onAccept: (p: PaymentProof) => void; onReject: (p: PaymentProof) => void }) {
  return (
    <li className="subs-row proofs-row" data-proof={p.id} data-status={p.status} data-kind={p.kind}>
      <a className="proofs-shot" href={p.proofUrl} target="_blank" rel="noreferrer" aria-label={`Open ${p.user.fullName}'s receipt full size`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={p.proofUrl} alt="" />
      </a>
      <div className="subs-text">
        <div className="subs-top">
          <p className="subs-title">
            {paysFor(p)} · <span>{p.user.fullName}</span>
            <span className="subs-muted"> {p.user.email}</span>
          </p>
          <StatusPill kind="proof" status={p.status} size="sm" />
        </div>
        <dl className="proofs-facts">
          <div>
            <dt>Amount</dt>
            <dd className="tnum" data-proof-amount="">{formatPeso(Number(p.amount))}</dd>
          </div>
          <div>
            <dt>GCash reference</dt>
            <dd className="tnum" data-proof-reference="">{p.gcashReference}</dd>
          </div>
          <div>
            <dt>Sent</dt>
            <dd>{formatWhen(p.createdAt)}</dd>
          </div>
        </dl>
        {p.duplicateOfId && (
          <p className="stock-state proofs-dup" data-tone="caution" data-proof-duplicate="">
            This reference number was already sent for another payment. Check it in GCash before accepting.
          </p>
        )}
        {p.kind === "PENALTY" && p.penalty && <p className="subs-contents">&ldquo;{p.penalty.reason}&rdquo;</p>}
        {p.status === "SUBMITTED" ? (
          <div className="subs-actions">
            <Button size="sm" onClick={() => onAccept(p)} data-proof-accept="">
              Accept
            </Button>
            <Button size="sm" variant="ghost" onClick={() => onReject(p)} data-proof-reject="">
              Reject
            </Button>
          </div>
        ) : (
          <p className="subs-muted" data-proof-decided="">
            {p.status === "ACCEPTED" ? "Accepted" : "Rejected"} {p.reviewedAt ? formatWhen(p.reviewedAt) : ""}
            {p.rejectReason ? `: “${p.rejectReason}”` : ""}
          </p>
        )}
      </div>
    </li>
  );
}

export function ProofsAdmin() {
  const params = useSearchParams();
  const router = useRouter();
  const status = params.get("status") ?? "SUBMITTED";
  const kind = params.get("kind") ?? "ALL";
  const [state, setState] = useState<State>({ kind: "loading" });
  const [accepting, setAccepting] = useState<PaymentProof | null>(null);
  const [rejecting, setRejecting] = useState<PaymentProof | null>(null);
  const [changingQr, setChangingQr] = useState(false);

  const load = useCallback(async () => {
    try {
      const [list, options] = await Promise.all([
        paymentsApi.proofs({ status, ...(kind === "ALL" ? {} : { kind }) }),
        paymentsApi.options(),
      ]);
      setState({ kind: "ready", rows: list.proofs, options });
    } catch (error) {
      setState({ kind: "failed", error });
    }
  }, [status, kind]);

  useEffect(() => {
    setState({ kind: "loading" });
    void load();
  }, [load]);

  const go = (next: { status?: string; kind?: string }) => {
    const q = new URLSearchParams();
    const s = next.status ?? status;
    const k = next.kind ?? kind;
    if (s !== "SUBMITTED") q.set("status", s);
    if (k !== "ALL") q.set("kind", k);
    router.replace(q.size ? `/payment-proofs?${q}` : "/payment-proofs");
  };

  const rows = state.kind === "ready" ? state.rows : [];

  return (
    <article className="subs" data-proofs={state.kind}>
      <header className="subs-head">
        <h1 className="subs-h1">Payment proofs</h1>
        <p className="subs-muted">
          Top-ups and penalties paid by GCash. Find each reference number in the GCash inbox, check the amount, then accept or say why
          not. Accepting adds the money to the wallet or marks the penalty paid, once.
        </p>
      </header>

      {state.kind === "ready" && <QrCard options={state.options} onChange={() => setChangingQr(true)} />}

      <div className="subs-filters">
        <SegmentedControl legend="Status" legendHidden name="proof-status" value={status} onChange={(v) => go({ status: v })} options={STATUS} data-proofs-filter="" />
        <SegmentedControl legend="Kind" legendHidden name="proof-kind" value={kind} onChange={(v) => go({ kind: v })} options={KIND} data-proofs-kind="" />
      </div>

      {state.kind === "loading" && (
        <SkeletonGroup label="Loading the payment proofs" className="subs-list">
          {[0, 1].map((i) => (
            <Bone key={i} shape="block" w="100%" h="10rem" />
          ))}
        </SkeletonGroup>
      )}
      {state.kind === "failed" && (
        <StateBlock variant={variantOf(state.error)} title="The payment proofs did not load" reason={reasonOf(state.error)} action={{ label: "Try again", onClick: () => void load() }} />
      )}
      {state.kind === "ready" &&
        (rows.length === 0 ? (
          <StateBlock variant="empty" title={status === "SUBMITTED" ? "Nothing to check" : status === "ACCEPTED" ? "Nothing accepted yet" : "Nothing rejected"}>
            Proofs appear when someone pays a top-up or a penalty by GCash and sends the reference number and a screenshot.
          </StateBlock>
        ) : (
          <ul className="subs-list" data-proofs-count={rows.length}>
            {rows.map((p) => (
              <Row key={p.id} p={p} onAccept={setAccepting} onReject={setRejecting} />
            ))}
          </ul>
        ))}

      <ConfirmDialog
        open={!!accepting}
        onClose={() => setAccepting(null)}
        title={`Accept ${accepting ? formatPeso(Number(accepting.amount)) : ""} from ${accepting?.user.fullName ?? ""}?`}
        confirmLabel="Accept"
        onConfirm={async () => {
          if (!accepting) return;
          try {
            await paymentsApi.accept(accepting.id);
          } catch (e) {
            throw new Error(modalErrorMessage(e));
          }
          setAccepting(null);
          await load();
        }}
        data-proof-accept-dialog=""
      >
        {accepting?.kind === "TOPUP"
          ? `The wallet gains ${formatPeso(Number(accepting.amount))}. Accept only when GCash shows reference ${accepting.gcashReference} for this amount.`
          : `The penalty is marked paid by GCash. Accept only when GCash shows reference ${accepting?.gcashReference ?? ""} for this amount.`}
      </ConfirmDialog>

      <FormDialog
        open={!!rejecting}
        onClose={() => setRejecting(null)}
        title="Reject this proof"
        description={`${rejecting ? paysFor(rejecting) : ""}. The payment stays open and ${rejecting?.user.fullName ?? "the payer"} is told why, so they can send it again.`}
        submitLabel="Reject"
        data-proof-reject-dialog=""
        onSubmit={async (form) => {
          if (!rejecting) return;
          const reason = String(new FormData(form).get("reason") ?? "").trim();
          if (reason.length < 3) throw new FormError({ reason: "Say why, so they can fix it." });
          try {
            await paymentsApi.reject(rejecting.id, reason);
          } catch (e) {
            throw new Error(modalErrorMessage(e));
          }
          setRejecting(null);
          await load();
        }}
      >
        {({ fieldErrors, busy }) => (
          <TextArea label="Why" name="reason" rows={3} maxChars={300} disabled={busy} error={fieldErrors.reason} hint="For example: the screenshot is cut off, or GCash shows a different amount." />
        )}
      </FormDialog>

      <FormDialog
        open={changingQr}
        onClose={() => setChangingQr(false)}
        title="The GCash QR and account"
        description="Leave a field empty to keep what is there."
        submitLabel="Save"
        data-proofs-qr-dialog=""
        onSubmit={async (form) => {
          const data = new FormData(form);
          const qr = data.get("qr");
          const send = new FormData();
          if (qr instanceof File && qr.size > 0) send.set("qr", qr);
          for (const key of ["accountName", "accountNumber"]) {
            const v = String(data.get(key) ?? "").trim();
            if (v) send.set(key, v);
          }
          if (!send.has("qr") && !send.has("accountName") && !send.has("accountNumber")) throw new FormError({ qr: "Choose a QR image, or change the name or number." });
          try {
            await paymentsApi.setOptions(send);
          } catch (e) {
            const errors = (e as { errors?: Record<string, string[]> }).errors;
            if (errors?.accountNumber) throw new FormError({ accountNumber: errors.accountNumber[0] });
            throw new Error(modalErrorMessage(e));
          }
          setChangingQr(false);
          await load();
        }}
      >
        {({ fieldErrors, busy }) => (
          <>
            <Field label="QR image" hint="The QR from the GCash app (jpg, png or webp)." error={fieldErrors.qr} optional>
              {({ control, describedBy }) => (
                <input id={control} aria-describedby={describedBy} type="file" name="qr" accept="image/jpeg,image/png,image/webp" disabled={busy} className="proofs-file" data-proofs-qr-file="" />
              )}
            </Field>
            <TextField label="Account name" name="accountName" optional disabled={busy} placeholder={state.kind === "ready" ? (state.options.accountName ?? "") : ""} />
            <TextField label="GCash number" name="accountNumber" optional inputMode="tel" disabled={busy} error={fieldErrors.accountNumber} placeholder={state.kind === "ready" ? (state.options.accountNumber ?? "") : ""} />
          </>
        )}
      </FormDialog>
    </article>
  );
}
