"use client";

// Reference: design/references/pages/admin-openings/
//
// NEW /openings (Phase 5E E4.4), from the template (CLAUDE.md §1 rule 2a): the rentals/penalties pages' structure (head,
// SegmentedControl filters, raised rows with a door-plate at the left), the recording in theming/imagery's capture frame (4:3 on
// a paper mat, like components/photo-compare's prints), elements/status-pill (opening kind), components/modal (left open → a
// note, then the LOCKER_LEFT_OPEN penalty), elements/button. docs/decisions/locker-openings-and-recordings.md.

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { Button } from "@/components/button/button";
import { formatWhen } from "@/components/event-timeline/event-timeline";
import { FormDialog, FormError, modalErrorMessage } from "@/components/modal/modal";
import { Bone, SkeletonGroup } from "@/components/skeleton/skeleton";
import { StateBlock, reasonOf, variantOf } from "@/components/state-block/state-block";
import { StatusPill } from "@/components/status-pill/status-pill";
import { SegmentedControl } from "@/components/tabs/tabs";
import { TextArea } from "@/components/text-field/text-field";
import { mediaSrc, openingsApi, type AdminOpening } from "@/lib/api-client";

import "../subscriptions-admin/subscriptions-admin.css";
import "./openings-admin.css";

type State = { kind: "loading" } | { kind: "failed"; error: unknown } | { kind: "ready"; rows: AdminOpening[] };

export const ROLE_WORD: Record<string, string> = {
  SELLER: "Seller drop-off or restock",
  BUYER: "Buyer pickup",
  RETURN: "Buyer return",
  ADMIN: "Opened by an admin",
  KEYPAD: "Pickup at the locker keypad",
  TEST: "Solenoid test",
};

const RECORDING_WORD: Record<string, string> = {
  REQUESTED: "Asked the camera to record…",
  RECORDING: "Recording now (up to 10 minutes)",
  FAILED: "The recording failed",
  UNAVAILABLE: "Not recorded",
  DELETED: "Deleted after 30 days",
  NONE: "Not recorded",
};

const REVIEW = [
  { value: "pending", label: "To review" },
  { value: "done", label: "Reviewed" },
  { value: "all", label: "All" },
];
const LOCKERS = ["S-01", "S-02", "S-03", "S-04", "S-05", "S-06"];

const reviewState = (o: AdminOpening) => (o.closedConfirmed === null ? "PENDING" : o.closedConfirmed ? "CLOSED" : "LEFT_OPEN");
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

function Row({ o, onClosed, onLeftOpen }: { o: AdminOpening; onClosed: (o: AdminOpening) => void; onLeftOpen: (o: AdminOpening) => void }) {
  const src = o.recordingStatus === "DONE" ? mediaSrc(o.recordingUrl) : undefined;
  return (
    <li className="subs-row open-row" data-opening={o.id} data-review={reviewState(o)}>
      <div className="subs-plate" aria-hidden>
        <span className="subs-plate-label">Locker</span>
        <span className="subs-plate-no tnum">{o.slotId.replace(/^S-0?/, "")}</span>
      </div>
      <div className="subs-text">
        <div className="subs-top">
          <p className="subs-title">
            {ROLE_WORD[o.role] ?? o.role}
            {o.user && (
              <>
                {" · "}
                {o.user.fullName}
                <span className="subs-muted"> {o.user.email}</span>
              </>
            )}
          </p>
          <StatusPill kind="opening" status={reviewState(o)} size="sm" />
        </div>
        <p className="subs-muted" data-opening-when="">
          Locker {o.slotId} opened {formatWhen(o.unlockedAt)}
          {o.item ? ` · ${o.item.title}` : ""}
          {o.delivered ? "" : " · the board did not confirm the unlock"}
        </p>
        <div className="open-clip" data-opening-recording={o.recordingStatus}>
          {src ? (
            <figure className="open-print">
              {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
              <video className="open-video" src={src} controls preload="metadata" data-opening-video="" />
              <figcaption className="open-caption">
                <strong>Recording</strong>
                <span className="tnum">{o.recordingSeconds !== null ? mmss(o.recordingSeconds) : ""}</span>
              </figcaption>
            </figure>
          ) : (
            <p className="subs-muted open-norec">
              {RECORDING_WORD[o.recordingStatus] ?? o.recordingStatus}
              {o.recordingError ? `: ${o.recordingError}` : ""}
            </p>
          )}
        </div>
        {o.reviewedAt ? (
          <p className="subs-muted" data-opening-reviewed="">
            Reviewed {formatWhen(o.reviewedAt)}
            {o.reviewNote ? `: “${o.reviewNote}”` : ""}
            {o.penaltyId ? " · a left-open penalty was issued" : ""}
          </p>
        ) : (
          <div className="subs-actions">
            <Button size="sm" variant="secondary" icon="success" onClick={() => onClosed(o)} data-opening-closed="">
              Closed properly
            </Button>
            <Button size="sm" variant="ghost" icon="warning" onClick={() => onLeftOpen(o)} data-opening-left-open="">
              Left open
            </Button>
          </div>
        )}
      </div>
    </li>
  );
}

export function OpeningsAdmin() {
  const params = useSearchParams();
  const router = useRouter();
  const review = params.get("review") ?? "pending";
  const slotId = params.get("slotId") ?? "";
  const [state, setState] = useState<State>({ kind: "loading" });
  const [leftOpen, setLeftOpen] = useState<AdminOpening | null>(null);

  const load = useCallback(async () => {
    try {
      const q: Record<string, string> = { limit: "100" };
      if (review !== "all") q.review = review;
      if (slotId) q.slotId = slotId;
      const res = await openingsApi.adminAll(q);
      setState({ kind: "ready", rows: res.openings });
    } catch (error) {
      setState({ kind: "failed", error });
    }
  }, [review, slotId]);

  useEffect(() => {
    setState({ kind: "loading" });
    void load();
  }, [load]);

  const setParam = (key: string, value: string, fallback: string) => {
    const next = new URLSearchParams(params.toString());
    if (value === fallback) next.delete(key);
    else next.set(key, value);
    router.replace(`/openings${next.toString() ? `?${next}` : ""}`);
  };

  const closed = async (o: AdminOpening) => {
    await openingsApi.review(o.id, true);
    await load();
  };

  const rows = state.kind === "ready" ? state.rows : [];

  return (
    <article className="subs" data-openings={state.kind}>
      <header className="subs-head">
        <h1 className="subs-h1">Locker openings</h1>
        <p className="subs-muted">
          Every time a locker opened: who, why, and the recording (up to 10 minutes, kept 30 days). Mark each one closed properly or left
          open; left open issues a penalty to whoever opened it.
        </p>
      </header>

      <div className="open-filters">
        <SegmentedControl legend="Review" legendHidden name="open-review" value={review} onChange={(v) => setParam("review", v, "pending")} options={REVIEW} data-openings-filter="" />
        <SegmentedControl
          legend="Locker"
          legendHidden
          name="open-locker"
          value={slotId || "all"}
          onChange={(v) => setParam("slotId", v === "all" ? "" : v, "")}
          options={[{ value: "all", label: "All" }, ...LOCKERS.map((l) => ({ value: l, label: l.replace("S-0", "") }))]}
          data-openings-locker=""
        />
      </div>

      {state.kind === "loading" && (
        <SkeletonGroup label="Loading the openings" className="subs-list">
          {[0, 1, 2].map((i) => (
            <Bone key={i} shape="block" w="100%" h="9rem" />
          ))}
        </SkeletonGroup>
      )}
      {state.kind === "failed" && (
        <StateBlock variant={variantOf(state.error)} title="The openings did not load" reason={reasonOf(state.error)} action={{ label: "Try again", onClick: () => void load() }} />
      )}
      {state.kind === "ready" &&
        (rows.length === 0 ? (
          <StateBlock variant="empty" title={review === "pending" ? "Nothing to review" : "No openings here"}>
            Each time a locker opens (a drop-off, a pickup, a return, an admin) it is listed here with its recording.
          </StateBlock>
        ) : (
          <ul className="subs-list" data-openings-count={rows.length}>
            {rows.map((o) => (
              <Row key={o.id} o={o} onClosed={closed} onLeftOpen={setLeftOpen} />
            ))}
          </ul>
        ))}

      <FormDialog
        open={!!leftOpen}
        onClose={() => setLeftOpen(null)}
        title={`Locker ${leftOpen?.slotId ?? ""} was left open?`}
        description={
          leftOpen?.user
            ? `${leftOpen.user.fullName} is issued the left-open penalty and sees your note as the reason.`
            : "Nobody is linked to this opening, so no penalty is issued; the review is recorded."
        }
        submitLabel="Mark left open"
        data-opening-left-open-dialog=""
        onSubmit={async (form) => {
          if (!leftOpen) return;
          const note = String(new FormData(form).get("note") ?? "").trim();
          if (note.length < 5) throw new FormError({ note: "Say what the recording shows (at least 5 characters)." });
          try {
            await openingsApi.review(leftOpen.id, false, note);
          } catch (e) {
            throw new Error(modalErrorMessage(e));
          }
          setLeftOpen(null);
          await load();
        }}
      >
        {({ fieldErrors, busy }) => <TextArea label="What the recording shows" name="note" rows={3} maxChars={500} disabled={busy} error={fieldErrors.note} data-opening-note="" />}
      </FormDialog>
    </article>
  );
}
