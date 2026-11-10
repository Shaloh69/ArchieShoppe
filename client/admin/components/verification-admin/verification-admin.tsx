"use client";

// Reference: design/references/pages/admin-verification/
//
// NEW /verification (Phase 5E E11.5, docs/decisions/account-verification.md), from the template (CLAUDE.md §1 rule 2a): the
// payment-proofs page's structure (head, SegmentedControl filter, raised rows with a plate at the left: here the student-ID photo),
// components/modal (ConfirmDialog to approve, FormDialog to refuse with a reason the student reads), components/state-block,
// loading/skeletons. The photo is private: it is fetched with the admin's token (an <img src> cannot send it) and shown through
// an object URL that is revoked when the row goes. Approve sets the account verified once, server side; this page only asks.

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { Button } from "@/components/button/button";
import { formatWhen } from "@/components/event-timeline/event-timeline";
import { ConfirmDialog, FormDialog, FormError, modalErrorMessage } from "@/components/modal/modal";
import { Bone, SkeletonGroup } from "@/components/skeleton/skeleton";
import { StateBlock, reasonOf, variantOf } from "@/components/state-block/state-block";
import { SegmentedControl } from "@/components/tabs/tabs";
import { TextArea } from "@/components/text-field/text-field";
import { fetchPrivateBlob, verificationApi, type VerificationRequestRow, type VerificationStatus } from "@/lib/api-client";

import "../subscriptions-admin/subscriptions-admin.css";
import "../stock-admin/stock-admin.css";
import "../proofs-admin/proofs-admin.css";
import "./verification-admin.css";

type State = { kind: "loading" } | { kind: "failed"; error: unknown } | { kind: "ready"; rows: VerificationRequestRow[]; total: number };

const STATUS: { value: VerificationStatus; label: string }[] = [
  { value: "PENDING", label: "To check" },
  { value: "APPROVED", label: "Approved" },
  { value: "REFUSED", label: "Refused" },
];
const ROLE_WORD: Record<string, string> = { BUYER: "Buyer", SELLER: "Seller", ADMIN: "Admin" };
const joined = (iso: string) => new Date(iso).toLocaleDateString("en-PH", { month: "short", day: "numeric", year: "numeric", timeZone: "Asia/Manila" });

/** The private photo: loaded with the token, shown by an object URL, opened full size in a new tab. */
function IdPhoto({ row }: { row: VerificationRequestRow }) {
  const [url, setUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    let made: string | null = null;
    fetchPrivateBlob(row.photoUrl).then(
      (blob) => {
        if (!live) return;
        made = URL.createObjectURL(blob);
        setUrl(made);
      },
      (e: Error) => live && setFailed(e.message),
    );
    return () => {
      live = false;
      if (made) URL.revokeObjectURL(made);
    };
  }, [row.photoUrl]);

  if (failed) {
    return (
      <span className="proofs-shot verify-shot" data-verify-photo="failed">
        <span className="subs-muted">{failed}</span>
      </span>
    );
  }
  if (!url) return <span className="proofs-shot verify-shot" data-verify-photo="loading" aria-busy="true" />;
  return (
    <a className="proofs-shot verify-shot" href={url} target="_blank" rel="noreferrer" aria-label={`Open ${row.user.fullName}'s student ID full size`} data-verify-photo="ready">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={url} alt={`${row.user.fullName}'s student ID`} />
    </a>
  );
}

function Row({ r, onApprove, onRefuse }: { r: VerificationRequestRow; onApprove: (r: VerificationRequestRow) => void; onRefuse: (r: VerificationRequestRow) => void }) {
  return (
    <li className="subs-row proofs-row" data-verify={r.id} data-status={r.status}>
      <IdPhoto row={r} />
      <div className="subs-text">
        <div className="subs-top">
          <p className="subs-title">
            <span data-verify-name="">{r.user.fullName}</span>
            <span className="subs-muted"> {r.user.email}</span>
          </p>
        </div>
        <dl className="proofs-facts">
          <div>
            <dt>Account</dt>
            <dd>
              {ROLE_WORD[r.user.role] ?? r.user.role} since {joined(r.user.createdAt)}
            </dd>
          </div>
          <div>
            <dt>On UniThrift</dt>
            <dd className="tnum" data-verify-counts="">
              {r.user.listings} listing{r.user.listings === 1 ? "" : "s"} · {r.user.orders} order{r.user.orders === 1 ? "" : "s"}
            </dd>
          </div>
          <div>
            <dt>Sent</dt>
            <dd>{formatWhen(r.createdAt)}</dd>
          </div>
        </dl>
        {r.user.deactivated && (
          <p className="stock-state" data-tone="caution" data-verify-deactivated="">
            This account is deactivated.
          </p>
        )}
        {r.status === "PENDING" ? (
          <div className="subs-actions">
            <Button size="sm" onClick={() => onApprove(r)} data-verify-approve="">
              Approve
            </Button>
            <Button size="sm" variant="ghost" onClick={() => onRefuse(r)} data-verify-refuse="">
              Refuse
            </Button>
          </div>
        ) : (
          <p className="subs-muted" data-verify-decided="">
            {r.status === "APPROVED" ? "Approved" : "Refused"} {r.decidedAt ? formatWhen(r.decidedAt) : ""}
            {r.decidedBy ? ` by ${r.decidedBy}` : ""}
            {r.reason ? `: “${r.reason}”` : ""}
          </p>
        )}
      </div>
    </li>
  );
}

export function VerificationAdmin() {
  const params = useSearchParams();
  const router = useRouter();
  const raw = params.get("status");
  const status: VerificationStatus = raw === "APPROVED" || raw === "REFUSED" ? raw : "PENDING";
  const [state, setState] = useState<State>({ kind: "loading" });
  const [approving, setApproving] = useState<VerificationRequestRow | null>(null);
  const [refusing, setRefusing] = useState<VerificationRequestRow | null>(null);

  const load = useCallback(async () => {
    try {
      const r = await verificationApi.queue({ status, limit: 100 });
      setState({ kind: "ready", rows: r.requests, total: r.total });
    } catch (error) {
      setState({ kind: "failed", error });
    }
  }, [status]);

  useEffect(() => {
    setState({ kind: "loading" });
    void load();
  }, [load]);

  const rows = state.kind === "ready" ? state.rows : [];

  return (
    <article className="subs" data-verification={state.kind}>
      <header className="subs-head">
        <h1 className="subs-h1">Student IDs</h1>
        <p className="subs-muted">
          Students who asked to be verified, with a photo of their student ID. Check that the card is a UCLM student ID and that its
          name matches the account, then approve, or say what to fix. Only admins see these photos; they are deleted with the account.
        </p>
      </header>

      <div className="subs-filters">
        <SegmentedControl
          legend="Status"
          legendHidden
          name="verify-status"
          value={status}
          onChange={(v) => router.replace(v === "PENDING" ? "/verification" : `/verification?status=${v}`)}
          options={STATUS}
          data-verify-filter=""
        />
      </div>

      {state.kind === "loading" && (
        <SkeletonGroup label="Loading the student IDs" className="subs-list">
          {[0, 1].map((i) => (
            <Bone key={i} shape="block" w="100%" h="10rem" />
          ))}
        </SkeletonGroup>
      )}
      {state.kind === "failed" && (
        <StateBlock variant={variantOf(state.error)} title="The student IDs did not load" reason={reasonOf(state.error)} action={{ label: "Try again", onClick: () => void load() }} />
      )}
      {state.kind === "ready" &&
        (rows.length === 0 ? (
          <StateBlock variant="empty" title={status === "PENDING" ? "Nothing to check" : status === "APPROVED" ? "Nobody approved yet" : "Nothing refused"}>
            Requests appear when a student sends a photo of their student ID from their profile.
          </StateBlock>
        ) : (
          <ul className="subs-list" data-verify-count={rows.length}>
            {rows.map((r) => (
              <Row key={r.id} r={r} onApprove={setApproving} onRefuse={setRefusing} />
            ))}
          </ul>
        ))}

      <ConfirmDialog
        open={!!approving}
        onClose={() => setApproving(null)}
        title={`Verify ${approving?.user.fullName ?? ""}?`}
        confirmLabel="Approve"
        onConfirm={async () => {
          if (!approving) return;
          try {
            await verificationApi.decide(approving.id, { approved: true });
          } catch (e) {
            throw new Error(modalErrorMessage(e));
          }
          setApproving(null);
          await load();
        }}
        data-verify-approve-dialog=""
      >
        The account becomes a verified student account and {approving?.user.fullName ?? "the student"} is told. Approve only when the
        card is a UCLM student ID with the same name as the account.
      </ConfirmDialog>

      <FormDialog
        open={!!refusing}
        onClose={() => setRefusing(null)}
        title="Refuse this photo"
        description={`${refusing?.user.fullName ?? "The student"} reads your reason on their profile and can send a new photo.`}
        submitLabel="Refuse"
        data-verify-refuse-dialog=""
        onSubmit={async (form) => {
          if (!refusing) return;
          const reason = String(new FormData(form).get("reason") ?? "").trim();
          if (reason.length < 10) throw new FormError({ reason: "Say what to fix, in at least 10 characters." });
          try {
            await verificationApi.decide(refusing.id, { approved: false, reason });
          } catch (e) {
            throw new Error(modalErrorMessage(e));
          }
          setRefusing(null);
          await load();
        }}
      >
        {({ fieldErrors, busy }) => (
          <TextArea
            label="What to fix"
            name="reason"
            rows={3}
            maxChars={500}
            disabled={busy}
            error={fieldErrors.reason}
            hint="For example: the photo is blurred, or the name on the card is not the account's."
          />
        )}
      </FormDialog>
    </article>
  );
}
