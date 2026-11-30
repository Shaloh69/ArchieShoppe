"use client";

// Reference: design/references/pages/admin-refund-id/
//
// The Return review (Phase 5E E1.3): a NEW admin page built from the template (CLAUDE.md §1 rule 2a, gate.json reuses).
// The photos and their comparison (components/photo-compare), the refund's history (components/event-timeline), and a
// decision panel: the return state, the amounts from the API (elements/price), Approve and Deny (elements/button,
// components/modal). The vision score is advice; the admin decides. Styles in refund-review.css.

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { Button } from "@/components/button/button";
import { EventTimeline, EventTimelineSkeleton, formatWhen, refundSteps } from "@/components/event-timeline/event-timeline";
import { Icon } from "@/components/icon/icon";
import type { IconName } from "@/components/icon/map";
import { Checkbox } from "@/components/choice/choice";
import { ConfirmDialog, FormDialog, FormError, modalErrorMessage } from "@/components/modal/modal";
import { PhotoCompare } from "@/components/photo-compare/photo-compare";
import { Price } from "@/components/price/price";
import { Bone, SkeletonGroup } from "@/components/skeleton/skeleton";
import { StateBlock, reasonOf, variantOf } from "@/components/state-block/state-block";
import { StatusPill } from "@/components/status-pill/status-pill";
import { TextArea } from "@/components/text-field/text-field";
import { REASON_KIND_WORD, mediaSrc, penaltiesApi, refundsApi, type RefundReview } from "@/lib/api-client";

import "../openings-admin/openings-admin.css";

import "./refund-review.css";

const OPEN = ["REQUESTED", "PROCESSING"];
const EXPIRED_NOTE = "Not returned in time";

const POLICY: Record<string, string> = {
  FULL: "Asked within 12 hours of buying: the whole amount comes back.",
  PARTIAL: "Asked 12 to 24 hours after buying: 75% comes back, the seller keeps 25%.",
  DENY: "Asked more than 24 hours after buying: nothing is due.",
};

function ReturnState({ r }: { r: RefundReview }) {
  const s = r.refund.status;
  let tone: "positive" | "caution" | "notice" | "neutral" = "neutral";
  let icon: IconName = "info";
  let title = "";
  let text = "";
  if (s === "REQUESTED") {
    tone = "caution";
    icon = "hold";
    title = "Not returned yet";
    text = `Due back in its locker by ${formatWhen(r.refund.returnDeadline)}.`;
  } else if (s === "PROCESSING" || (r.returned && !OPEN.includes(s))) {
    tone = s === "PROCESSING" ? "positive" : "neutral";
    icon = "locker";
    title = "Returned";
    text = r.returned
      ? `Back in locker ${r.order.slotId} ${formatWhen(r.returned.at)}, ${r.returned.photo ? "photographed" : "without a photo"}.`
      : `Back in locker ${r.order.slotId}.`;
  } else if (r.refund.adminNotes === EXPIRED_NOTE) {
    tone = "caution";
    icon = "hold";
    title = "Not returned in time";
    text = `The ${r.refund.windowHours}-hour return window closed, so the sale stood.`;
  } else {
    title = "Never returned";
    text = "The refund was decided before the item came back.";
  }
  return (
    <div className="review-return" data-tone={tone} data-return-state={s}>
      <Icon name={icon} size="sm" />
      <div>
        <p className="review-return-title">{title}</p>
        <p className="review-return-text">{text}</p>
      </div>
    </div>
  );
}

function Decided({ r }: { r: RefundReview }) {
  const s = r.refund.status;
  const expired = r.refund.adminNotes === EXPIRED_NOTE;
  const title = expired ? "Closed automatically" : s === "DENIED" ? "Denied" : s === "APPROVED" ? "Approved" : "Part approved";
  return (
    <div className="review-decided" data-decided={s}>
      <p className="review-decided-title">
        <Icon name={s === "DENIED" ? "error" : "success"} size="sm" />
        {title}
        {r.refund.processedAt && <span className="review-decided-at"> {formatWhen(r.refund.processedAt)}</span>}
      </p>
      {r.refund.adminNotes && !expired && <p className="review-decided-note" data-decided-note="">&ldquo;{r.refund.adminNotes}&rdquo;</p>}
    </div>
  );
}

function DecisionPanel({ r, onDecided }: { r: RefundReview; onDecided: () => Promise<void> }) {
  const [approving, setApproving] = useState(false);
  const [denying, setDenying] = useState(false);
  const open = OPEN.includes(r.refund.status);
  const back = Number(r.refund.buyerRefundAmount);
  const keeps = Number(r.refund.sellerFeeAmount);

  const decide = async (approved: boolean, adminNotes?: string) => {
    try {
      await refundsApi.process(r.refund.id, { approved, adminNotes });
    } catch (e) {
      // Decided elsewhere at the same moment: show what was decided instead of an error.
      if ((e as { status?: number }).status === 400) {
        await onDecided();
        return;
      }
      throw e;
    }
    await onDecided();
  };

  return (
    <aside className="review-panel" aria-label="Decision" data-decision-panel={open ? "open" : "decided"}>
      <ReturnState r={r} />

      <dl className="review-amounts">
        <div>
          <dt>Buyer gets back</dt>
          <dd>
            <Price amount={back} size="md" data-amount-back="" />
          </dd>
        </div>
        {keeps > 0 && (
          <div>
            <dt>Seller keeps</dt>
            <dd>
              <Price amount={keeps} size="md" />
            </dd>
          </div>
        )}
        <div>
          <dt>Paid</dt>
          <dd>
            <Price amount={Number(r.order.amount)} tone="muted" />
          </dd>
        </div>
      </dl>
      <p className="review-policy">{POLICY[r.refund.policy]}</p>

      {open ? (
        <>
          {r.refund.status === "REQUESTED" && (
            <p className="review-warn" data-not-back="">
              <Icon name="warning" size="xs" />
              The item is not back yet. Approving refunds the buyer while they still have it.
            </p>
          )}
          <div className="review-actions">
            <Button block icon="success" onClick={() => setApproving(true)} data-approve="">
              Approve refund
            </Button>
            <Button block variant="outline" icon="close" onClick={() => setDenying(true)} data-deny="">
              Deny
            </Button>
          </div>
        </>
      ) : (
        <Decided r={r} />
      )}

      <ConfirmDialog
        open={approving}
        onClose={() => setApproving(false)}
        title="Approve this refund?"
        confirmLabel={`Refund ${new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP" }).format(back)}`}
        onConfirm={async () => {
          await decide(true);
          setApproving(false);
        }}
        data-approve-dialog=""
      >
        <p>
          {r.buyer.fullName}&rsquo;s wallet gets {new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP" }).format(back)} back and
          the item stays off sale in locker {r.order.slotId}, reported damaged: the seller is told to replace it, collect it or remove
          the listing.{keeps > 0 ? " The seller keeps their 25% share." : ""}
        </p>
      </ConfirmDialog>

      <FormDialog
        open={denying}
        onClose={() => setDenying(false)}
        title="Deny this refund?"
        description="The sale stands: the item counts as sold and the seller is paid. The buyer sees your reason."
        submitLabel="Deny refund"
        onSubmit={async (form) => {
          const data = new FormData(form);
          const reason = String(data.get("reason") ?? "").trim();
          if (reason.length < 5) throw new FormError({ reason: "Say why in a few words (at least 5 characters)." });
          try {
            await decide(false, reason);
            // Phase 5E E3 (docs/decisions/penalties-and-manual-payments.md): a wrong or damaged item returned is penalised;
            // the API escalates a repeat within 90 days (higher fee, account on hold).
            if (data.get("penalise") === "on") {
              await penaltiesApi.issue({ userId: r.buyer.id, kind: "WRONG_ITEM_RETURN", reason, orderId: r.order.id });
            }
          } catch (e) {
            throw new Error(modalErrorMessage(e));
          }
          setDenying(false);
        }}
        data-deny-dialog=""
      >
        {({ fieldErrors, busy }) => (
          <>
          <TextArea
            label="Reason"
            name="reason"
            rows={3}
            maxChars={300}
            disabled={busy}
            error={fieldErrors.reason}
            hint="For example: a different item came back, or it is damaged."
            data-deny-reason=""
          />
          <Checkbox
            name="penalise"
            label="Also issue a wrong-item penalty to the buyer"
            hint="₱50 the first time; a second within 90 days costs ₱100 and puts the account on hold until reviewed."
            disabled={busy}
            data-deny-penalise=""
          />
          </>
        )}
      </FormDialog>
    </aside>
  );
}

/**
 * Phase 5E E11.1 (owner 2026-11-10: "Refunds dont actually show why, Admin dont see Evidences Shown"): the buyer's own reason,
 * its kind and the photos and videos they sent, in the capture print the openings page uses for its clips (theming/imagery).
 */
function BuyerClaim({ r }: { r: RefundReview }) {
  // The seller's own photos (E11.23) are shown under "What the seller says", not as the buyer's.
  const evidence = (r.evidence ?? []).filter((e) => !e.uploadedById || e.uploadedById !== r.seller.id);
  return (
    <section className="review-claim" aria-labelledby="review-claim-h" data-buyer-claim={r.refund.reason ? "reason" : "none"}>
      <h2 id="review-claim-h" className="review-h2">
        What the buyer says
      </h2>
      {r.refund.reasonKind && (
        <p className="review-claim-kind" data-claim-kind={r.refund.reasonKind}>
          {REASON_KIND_WORD[r.refund.reasonKind]}
        </p>
      )}
      {r.refund.reason ? (
        <blockquote className="review-claim-reason" data-claim-reason="">
          &ldquo;{r.refund.reason}&rdquo;
          <footer className="review-claim-by">{r.buyer.fullName}</footer>
        </blockquote>
      ) : (
        <p className="review-claim-none">This refund was asked before reasons were kept, so its reason was not recorded.</p>
      )}
      {evidence.length === 0 ? (
        <p className="review-claim-none" data-claim-evidence="0">
          No photos or videos sent.
        </p>
      ) : (
        <ul className="review-claim-evidence" data-claim-evidence={evidence.length}>
          {evidence.map((e, i) => (
            <li key={e.id}>
              <figure className="open-print review-claim-print" data-evidence-kind={e.kind}>
                {e.kind === "VIDEO" ? (
                  // eslint-disable-next-line jsx-a11y/media-has-caption
                  <video className="open-video" src={mediaSrc(e.url)} controls preload="metadata" data-evidence-video="" />
                ) : (
                  <a href={mediaSrc(e.url)} target="_blank" rel="noreferrer" aria-label={`Open the buyer's photo ${i + 1} full size`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img className="open-video" src={mediaSrc(e.url)} alt="" data-evidence-photo="" />
                  </a>
                )}
                <figcaption className="open-caption">
                  <strong>{e.kind === "VIDEO" ? "Video" : "Photo"} {i + 1}</strong>
                  <span>{formatWhen(e.createdAt)}</span>
                </figcaption>
              </figure>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** Phase 5E E11.23: the seller's answer to the request, with their photos; nothing is drawn until they answer. */
function SellerClaim({ r }: { r: RefundReview }) {
  if (!r.refund.sellerResponse) return null;
  const evidence = (r.evidence ?? []).filter((e) => e.uploadedById === r.seller.id);
  return (
    <section className="review-claim" aria-labelledby="review-seller-h" data-seller-claim={r.refund.sellerResponse}>
      <h2 id="review-seller-h" className="review-h2">
        What the seller says
      </h2>
      <p className="review-claim-kind">{r.refund.sellerResponse === "ACCEPT" ? "Agrees to the refund" : "Contests the refund"}</p>
      {r.refund.sellerNote && (
        <blockquote className="review-claim-reason" data-seller-note="">
          &ldquo;{r.refund.sellerNote}&rdquo;
          <footer className="review-claim-by">{r.seller.fullName}</footer>
        </blockquote>
      )}
      {evidence.length > 0 && (
        <ul className="review-claim-evidence" data-seller-evidence={evidence.length}>
          {evidence.map((e, i) => (
            <li key={e.id}>
              <figure className="open-print review-claim-print" data-evidence-kind={e.kind}>
                {e.kind === "VIDEO" ? (
                  // eslint-disable-next-line jsx-a11y/media-has-caption
                  <video className="open-video" src={mediaSrc(e.url)} controls preload="metadata" />
                ) : (
                  <a href={mediaSrc(e.url)} target="_blank" rel="noreferrer" aria-label={`Open the seller's photo ${i + 1} full size`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img className="open-video" src={mediaSrc(e.url)} alt="" />
                  </a>
                )}
                <figcaption className="open-caption">
                  <strong>{e.kind === "VIDEO" ? "Video" : "Photo"} {i + 1}</strong>
                  <span>{formatWhen(e.createdAt)}</span>
                </figcaption>
              </figure>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function RefundReviewSkeleton() {
  return (
    <SkeletonGroup label="Loading the refund" className="review" data-refund-review="loading">
      <Bone w="5rem" h="1rem" />
      <Bone w="60%" h="2rem" className="mt-sp-3" />
      <Bone w="40%" h="1rem" className="mt-sp-2" />
      <div className="review-grid mt-sp-6">
        <div className="review-photos grid gap-sp-4">
          <Bone shape="block" w="100%" h="3.5rem" />
          <div className="review-skeleton-pair">
            <Bone shape="block" w="100%" h="16rem" />
            <Bone shape="block" w="100%" h="16rem" />
          </div>
        </div>
        <div className="review-panel">
          <Bone shape="block" w="100%" h="18rem" />
        </div>
        <div className="review-history">
          <EventTimelineSkeleton />
        </div>
      </div>
    </SkeletonGroup>
  );
}

export function RefundReviewView({ review, onDecided }: { review: RefundReview; onDecided: () => Promise<void> }) {
  const r = review;
  return (
    <article className="review" data-refund-review={r.refund.status}>
      <Link href="/refunds" className="review-back" data-back="">
        <Icon name="back" size="xs" /> Refunds
      </Link>
      <header className="review-head">
        <div className="review-title-row">
          <h1 className="review-title">{r.item.title}</h1>
          <StatusPill kind="refund" status={r.refund.status} size="lg" />
        </div>
        <p className="review-meta">
          Refund asked {formatWhen(r.refund.requestedAt)} · {r.buyer.fullName} bought from {r.seller.fullName} · Locker {r.order.slotId}
        </p>
      </header>

      <div className="review-grid">
        <BuyerClaim r={r} />
        <SellerClaim r={r} />
        <div className="review-photos">
          <PhotoCompare
            title={r.item.title}
            dropOff={r.dropOffPhoto}
            returns={r.returnPhotos}
            comparison={r.comparison}
            returnedWithoutPhoto={Boolean(r.returned && !r.returned.photo)}
          />
        </div>
        <DecisionPanel r={r} onDecided={onDecided} />
        <div className="review-history">
          <h2 className="review-h2">History</h2>
          <EventTimeline steps={refundSteps(r)} />
        </div>
      </div>
    </article>
  );
}

/** Loads GET /api/refunds/:id/review and draws the page, with its loading, not-found and failed states. */
export function RefundReviewPage({ id }: { id: string }) {
  const [review, setReview] = useState<RefundReview>();
  const [error, setError] = useState<unknown>();
  const [retrying, setRetrying] = useState(false);

  const load = useCallback(async () => {
    try {
      setReview(await refundsApi.review(id));
      setError(undefined);
    } catch (e) {
      setError(e);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  if (error) {
    if ((error as { status?: number }).status === 404) {
      return (
        <div className="review" data-refund-review="not-found">
          <StateBlock variant="not-found" title="No refund with this link" secondary={{ label: "Back to refunds", href: "/refunds" }}>
            It may have been typed wrong. Every refund is listed on the Refunds page.
          </StateBlock>
        </div>
      );
    }
    return (
      <div className="review" data-refund-review="failed">
        <StateBlock
          variant={variantOf(error)}
          title="The refund did not load"
          reason={reasonOf(error)}
          action={{
            label: "Try again",
            busy: retrying,
            onClick: () => {
              setRetrying(true);
              void load().finally(() => setRetrying(false));
            },
          }}
        />
      </div>
    );
  }
  if (!review) return <RefundReviewSkeleton />;
  return <RefundReviewView review={review} onDecided={load} />;
}
