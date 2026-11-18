"use client";

// Reference: design/references/pages/admin-verification/
//
// /verification "Student IDs" (Phase 5E E11.5, docs/decisions/account-verification.md), rebuilt 2026-11-18 (owner: "I still cant
// see the ID Images Attached. Revamp that page"): a review desk instead of a list of small plates. Composed from the template
// (CLAUDE.md §1 rule 2a): pages/admin-refund-id (the head, the sticky decision panel with its status callout, block Approve and
// outline Refuse, the decided block with the note), pages/admin-listing-id (the big photo stage and the facts grid), the
// SegmentedControl filter and the queue head from pages/admin-payment-proofs, components/modal (ConfirmDialog to approve,
// FormDialog to refuse with a reason the student reads), components/state-block, loading/skeletons.
//
// The photo is private: it is fetched with the admin's token (an <img src> cannot send it) and drawn from an object URL that is
// revoked when another request is opened. Only the open request's photo is fetched. Approve sets the account verified once,
// server side; this page only asks.

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";

import { Button } from "@/components/button/button";
import { formatWhen } from "@/components/event-timeline/event-timeline";
import { Icon } from "@/components/icon/icon";
import { ConfirmDialog, FormDialog, FormError, modalErrorMessage } from "@/components/modal/modal";
import { Bone, SkeletonGroup } from "@/components/skeleton/skeleton";
import { StateBlock, reasonOf, variantOf } from "@/components/state-block/state-block";
import { SegmentedControl } from "@/components/tabs/tabs";
import { TextArea } from "@/components/text-field/text-field";
import { fetchPrivateBlob, verificationApi, type VerificationRequestRow, type VerificationStatus } from "@/lib/api-client";

import "../subscriptions-admin/subscriptions-admin.css";
import "../stock-admin/stock-admin.css";
import "../refund-review/refund-review.css";
import "./verification-admin.css";

type State = { kind: "loading" } | { kind: "failed"; error: unknown } | { kind: "ready"; rows: VerificationRequestRow[]; total: number };

const STATUS: { value: VerificationStatus; label: string }[] = [
  { value: "PENDING", label: "To check" },
  { value: "APPROVED", label: "Approved" },
  { value: "REFUSED", label: "Refused" },
];
const ROLE_WORD: Record<string, string> = { BUYER: "Buyer", SELLER: "Seller", ADMIN: "Admin" };
const joined = (iso: string) => new Date(iso).toLocaleDateString("en-PH", { month: "short", day: "numeric", year: "numeric", timeZone: "Asia/Manila" });
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

type Photo = { kind: "loading" } | { kind: "failed"; message: string } | { kind: "ready"; url: string };

/** The open request's private photo: fetched with the token, drawn from an object URL, revoked when it changes. */
function usePrivatePhoto(path: string | null): Photo {
  const [photo, setPhoto] = useState<Photo>({ kind: "loading" });
  useEffect(() => {
    if (!path) return;
    let live = true;
    let made: string | null = null;
    setPhoto({ kind: "loading" });
    fetchPrivateBlob(path).then(
      (blob) => {
        if (!live) return;
        made = URL.createObjectURL(blob);
        setPhoto({ kind: "ready", url: made });
      },
      (e: Error) => live && setPhoto({ kind: "failed", message: e.message }),
    );
    return () => {
      live = false;
      if (made) URL.revokeObjectURL(made);
    };
  }, [path]);
  return photo;
}

/** The photo stage: the whole card at reading size, with zoom (2x, scrollable), rotate (a quarter turn) and full size. */
function IdStage({ row }: { row: VerificationRequestRow }) {
  const photo = usePrivatePhoto(row.photoUrl);
  const [zoom, setZoom] = useState(false);
  const [turn, setTurn] = useState(0);
  useEffect(() => {
    setZoom(false);
    setTurn(0);
  }, [row.id]);
  const sideways = turn % 2 === 1;

  return (
    <section className="verify-stage-wrap" aria-label={`${row.user.fullName}'s student ID`}>
      <div className="verify-stage" data-verify-photo={photo.kind} data-zoom={zoom ? "in" : "fit"} aria-busy={photo.kind === "loading" || undefined}>
        {photo.kind === "failed" && (
          <p className="verify-stage-msg">
            <Icon name="warning" size="sm" />
            {photo.message}
          </p>
        )}
        {photo.kind === "ready" && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={photo.url}
            alt={`${row.user.fullName}'s student ID`}
            style={{ transform: `rotate(${turn * 90}deg)${sideways && !zoom ? " scale(0.62)" : ""}` }}
          />
        )}
      </div>
      <div className="verify-tools" role="group" aria-label="Photo tools">
        <Button size="sm" variant="outline" disabled={photo.kind !== "ready"} onClick={() => setZoom((z) => !z)} aria-pressed={zoom} data-verify-zoom="">
          {zoom ? "Fit the card" : "Zoom in"}
        </Button>
        <Button size="sm" variant="outline" disabled={photo.kind !== "ready"} onClick={() => setTurn((t) => (t + 1) % 4)} data-verify-rotate="">
          Rotate
        </Button>
        {photo.kind === "ready" ? (
          <a className="verify-open" href={photo.url} target="_blank" rel="noreferrer" data-verify-open="">
            Open full size
          </a>
        ) : null}
      </div>
    </section>
  );
}

/** What the admin checks, with this account's name in it: not recorded, a reading aid. */
function Checklist({ row }: { row: VerificationRequestRow }) {
  const items = [
    <>It is a <strong>UCLM student ID</strong>, the front of the card.</>,
    <>The name on the card is <strong data-verify-check-name="">{row.user.fullName}</strong>, the account&apos;s name.</>,
    <>The name, photo and ID number can be read: not blurred, cut off or covered.</>,
  ];
  return (
    <section className="verify-section" aria-labelledby="verify-check-title">
      <h2 id="verify-check-title" className="review-h2">
        Check before you approve
      </h2>
      <ol className="verify-check" data-verify-check="">
        {items.map((it, i) => (
          <li key={i}>
            <span className="verify-check-n" aria-hidden>
              {i + 1}
            </span>
            <span>{it}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

function Facts({ row }: { row: VerificationRequestRow }) {
  const u = row.user;
  return (
    <section className="verify-section" aria-labelledby="verify-account-title">
      <h2 id="verify-account-title" className="review-h2">
        The account
      </h2>
      <dl className="verify-facts">
        <div>
          <dt>Name</dt>
          <dd>{u.fullName}</dd>
        </div>
        <div>
          <dt>Email</dt>
          <dd className="verify-break">{u.email}</dd>
        </div>
        <div>
          <dt>Account</dt>
          <dd>
            {ROLE_WORD[u.role] ?? u.role} since {joined(u.createdAt)}
          </dd>
        </div>
        <div>
          <dt>On UniThrift</dt>
          <dd className="tnum" data-verify-counts="">
            {plural(u.listings, "listing")} · {plural(u.orders, "order")}
          </dd>
        </div>
        <div>
          <dt>Verified now</dt>
          <dd data-verify-is-verified={u.isVerified ? "yes" : "no"}>{u.isVerified ? "Yes" : "Not yet"}</dd>
        </div>
      </dl>
      {u.deactivated && (
        <p className="stock-state" data-tone="caution" data-verify-deactivated="">
          This account is deactivated.
        </p>
      )}
    </section>
  );
}

function DecisionPanel({ row, position, onApprove, onRefuse }: { row: VerificationRequestRow; position: string; onApprove: () => void; onRefuse: () => void }) {
  if (row.status === "PENDING") {
    return (
      <aside className="review-panel" aria-label="Decision" data-decision-panel="open">
        <div className="review-return" data-tone="caution">
          <Icon name="hold" size="sm" />
          <div>
            <p className="review-return-title">Waiting for you</p>
            <p className="review-return-text">Sent {formatWhen(row.createdAt)}. {position}</p>
          </div>
        </div>
        <p className="review-policy">
          Approving makes this a verified student account: {row.user.fullName} can then buy, sell and rent a locker, and is told.
          Refusing sends your reason; they can send a new photo.
        </p>
        <div className="review-actions">
          <Button block icon="success" onClick={onApprove} data-verify-approve="">
            Approve
          </Button>
          <Button block variant="outline" icon="close" onClick={onRefuse} data-verify-refuse="">
            Refuse
          </Button>
        </div>
      </aside>
    );
  }
  const approved = row.status === "APPROVED";
  return (
    <aside className="review-panel" aria-label="Decision" data-decision-panel="decided">
      <div className="review-return" data-tone={approved ? "positive" : "caution"}>
        <Icon name={approved ? "success" : "error"} size="sm" />
        <div>
          <p className="review-return-title">{approved ? "Approved" : "Refused"}</p>
          <p className="review-return-text">Sent {formatWhen(row.createdAt)}.</p>
        </div>
      </div>
      <div className="review-decided" data-verify-decided="">
        <p className="review-decided-title">
          {approved ? "Approved" : "Refused"}
          {row.decidedBy ? ` by ${row.decidedBy}` : ""}
          {row.decidedAt && <span className="review-decided-at"> {formatWhen(row.decidedAt)}</span>}
        </p>
        {row.reason && <p className="review-decided-note">&ldquo;{row.reason}&rdquo;</p>}
      </div>
    </aside>
  );
}

function Queue({ rows, openId, status, onOpen }: { rows: VerificationRequestRow[]; openId: string; status: VerificationStatus; onOpen: (id: string) => void }) {
  return (
    <nav className="verify-queue" aria-label={status === "PENDING" ? "Students waiting" : "Requests"}>
      <ol className="verify-queue-list" data-verify-count={rows.length}>
        {rows.map((r, i) => (
          <li key={r.id}>
            <button
              type="button"
              className="verify-queue-item"
              aria-current={r.id === openId ? "true" : undefined}
              onClick={() => onOpen(r.id)}
              data-verify-item={r.id}
            >
              <span className="verify-queue-n tnum" aria-hidden>
                {i + 1}
              </span>
              <span className="verify-queue-text">
                <span className="verify-queue-name">{r.user.fullName}</span>
                <span className="verify-queue-sub">{formatWhen(r.status === "PENDING" ? r.createdAt : (r.decidedAt ?? r.createdAt))}</span>
                {r.user.deactivated && <span className="verify-queue-flag">Deactivated</span>}
              </span>
            </button>
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function VerificationAdmin() {
  const params = useSearchParams();
  const router = useRouter();
  const raw = params.get("status");
  const status: VerificationStatus = raw === "APPROVED" || raw === "REFUSED" ? raw : "PENDING";
  const wanted = params.get("id");
  const [state, setState] = useState<State>({ kind: "loading" });
  const [approving, setApproving] = useState<VerificationRequestRow | null>(null);
  const [refusing, setRefusing] = useState<VerificationRequestRow | null>(null);

  const href = useCallback(
    (s: VerificationStatus, id?: string) => {
      const q = new URLSearchParams();
      if (s !== "PENDING") q.set("status", s);
      if (id) q.set("id", id);
      const qs = q.toString();
      return qs ? `/verification?${qs}` : "/verification";
    },
    [],
  );

  const load = useCallback(async () => {
    try {
      const r = await verificationApi.queue({ status, limit: 100 });
      setState({ kind: "ready", rows: r.requests, total: r.total });
      return r.requests;
    } catch (error) {
      setState({ kind: "failed", error });
      return null;
    }
  }, [status]);

  useEffect(() => {
    setState({ kind: "loading" });
    void load();
  }, [load]);

  const rows = useMemo(() => (state.kind === "ready" ? state.rows : []), [state]);
  const openIndex = Math.max(0, rows.findIndex((r) => r.id === wanted));
  const open = rows[openIndex] ?? null;

  /** After a decision: the list reloads and the next student in line opens (the one now at the same place). */
  const decided = async (index: number) => {
    const next = await load();
    if (!next) return;
    const target = next[Math.min(index, next.length - 1)];
    router.replace(href(status, target?.id));
  };

  const oldest = status === "PENDING" && rows.length ? rows[0] : null;

  return (
    <article className="subs verify" data-verification={state.kind}>
      <header className="subs-head">
        <h1 className="subs-h1">Student IDs</h1>
        <p className="subs-muted">
          Students who asked to be verified, with a photo of their student ID. Open each one, check the card against the account, then
          approve or say what to fix. Only admins see these photos; they are deleted with the account.
        </p>
        {state.kind === "ready" && (
          <p className="verify-summary" data-verify-summary="">
            {status === "PENDING"
              ? rows.length === 0
                ? "Nobody is waiting."
                : `${plural(state.total, "student")} waiting · the oldest sent ${formatWhen(oldest!.createdAt)}`
              : `${plural(state.total, "request")} ${status === "APPROVED" ? "approved" : "refused"}`}
          </p>
        )}
      </header>

      <div className="subs-filters">
        <SegmentedControl
          legend="Status"
          legendHidden
          name="verify-status"
          value={status}
          onChange={(v) => router.replace(href(v as VerificationStatus))}
          options={STATUS}
          data-verify-filter=""
        />
      </div>

      {state.kind === "loading" && (
        <SkeletonGroup label="Loading the student IDs" className="verify-desk">
          <div className="verify-queue">
            {[0, 1, 2].map((i) => (
              <Bone key={i} shape="block" w="100%" h="3.5rem" />
            ))}
          </div>
          <div className="verify-detail">
            <Bone shape="block" w="100%" h="22rem" />
          </div>
        </SkeletonGroup>
      )}
      {state.kind === "failed" && (
        <StateBlock variant={variantOf(state.error)} title="The student IDs did not load" reason={reasonOf(state.error)} action={{ label: "Try again", onClick: () => void load() }} />
      )}
      {state.kind === "ready" &&
        (rows.length === 0 || !open ? (
          <StateBlock variant="empty" title={status === "PENDING" ? "Nothing to check" : status === "APPROVED" ? "Nobody approved yet" : "Nothing refused"}>
            Requests appear when a student sends a photo of their student ID from their profile.
          </StateBlock>
        ) : (
          <div className="verify-desk">
            <Queue rows={rows} openId={open.id} status={status} onOpen={(id) => router.replace(href(status, id))} />
            <div className="verify-detail" data-verify={open.id} data-status={open.status}>
              <header className="verify-who">
                <h2 className="verify-who-name" data-verify-name="">
                  {open.user.fullName}
                </h2>
                <p className="review-meta">
                  {open.user.email} · {ROLE_WORD[open.user.role] ?? open.user.role}
                </p>
              </header>
              <IdStage row={open} />
              <div className="verify-below">
                <DecisionPanel
                  row={open}
                  position={rows.length > 1 ? `${openIndex + 1} of ${rows.length} waiting.` : "The only one waiting."}
                  onApprove={() => setApproving(open)}
                  onRefuse={() => setRefusing(open)}
                />
                <div className="verify-info">
                  {open.status === "PENDING" && <Checklist row={open} />}
                  <Facts row={open} />
                </div>
              </div>
            </div>
          </div>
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
          await decided(openIndex);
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
          await decided(openIndex);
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
