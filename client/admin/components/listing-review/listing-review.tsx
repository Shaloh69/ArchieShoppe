"use client";

// Reference: design/references/pages/admin-listing-id/
//
// The listing review (Phase 5E E11.4, owner 2026-11-10: "Admin dont see Evidences Shown"): a NEW admin page built from the
// template (CLAUDE.md §1 rule 2a, gate.json reuses), laid out as the Return review beside it (pages/admin-refund-id): every photo
// and the video (components/media-gallery, admin port), the drop-off capture in the capture print (theming/imagery, as on
// Openings), the facts with the price from the API (elements/price), the seller, the history (components/event-timeline), and a
// decision panel: Approve (a DRAFT) and Reject with a reason the seller reads (components/modal), or the decision once made.

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { Button } from "@/components/button/button";
import { EventTimeline, EventTimelineSkeleton, formatWhen, type EventStep } from "@/components/event-timeline/event-timeline";
import { Icon } from "@/components/icon/icon";
import { MediaGallery } from "@/components/media-gallery/media-gallery";
import { ConfirmDialog, FormDialog, FormError, modalErrorMessage } from "@/components/modal/modal";
import { Price } from "@/components/price/price";
import { Bone, SkeletonGroup } from "@/components/skeleton/skeleton";
import { StateBlock, reasonOf, variantOf } from "@/components/state-block/state-block";
import { StatusPill } from "@/components/status-pill/status-pill";
import { TextArea } from "@/components/text-field/text-field";
import { itemsApi, mediaSrc, type ListingReview } from "@/lib/api-client";

import "../openings-admin/openings-admin.css";
import "../refund-review/refund-review.css";
import "./listing-review.css";

const CONDITION: Record<string, string> = { NEW: "Brand new", LIKE_NEW: "Like new", GOOD: "Good", FAIR: "Fair" };
const STATUS_WORD: Record<string, string> = { DRAFT: "waiting for review", ACTIVE: "for sale", PENDING: "with an open order", SOLD: "sold", REMOVED: "removed" };

/** The item's audit rows as the template's timeline steps (oldest first). */
export function listingSteps(r: ListingReview): EventStep[] {
  const by = (actorId: string) => (actorId === r.seller.id ? r.seller.fullName : actorId === "KIOSK" ? "Kiosk" : "An admin");
  return r.history.map((h, i): EventStep => {
    const meta = (h.metadata ?? {}) as Record<string, unknown>;
    switch (h.action) {
      case "ITEM_CREATED":
        return { key: `h${i}`, title: "Listed", by: by(h.actorId), at: h.at, text: typeof meta.slotId === "string" ? `Locker ${meta.slotId} reserved.` : "Listing created.", tone: "done", icon: "sell" };
      case "ITEM_EDITED":
        return { key: `h${i}`, title: "Edited", by: by(h.actorId), at: h.at, text: `Changed: ${Object.keys(meta).join(", ") || "details"}.`, tone: "done", icon: "draft" };
      case "ITEM_ACTIVATED":
        return { key: `h${i}`, title: "Approved", by: by(h.actorId), at: h.at, text: "Put on sale.", tone: "done", icon: "success" };
      case "ITEM_REJECTED":
        return { key: `h${i}`, title: "Not approved", by: by(h.actorId), at: h.at, text: typeof meta.reason === "string" ? `“${meta.reason}”` : "Removed.", tone: "critical", icon: "error" };
      case "ITEM_REMOVED":
        return { key: `h${i}`, title: "Removed", by: by(h.actorId), at: h.at, text: "Taken off sale.", tone: "caution", icon: "close" };
      default:
        return { key: `h${i}`, title: h.action.replace(/^ITEM_/, "").toLowerCase().replace(/_/g, " "), by: by(h.actorId), at: h.at, text: "", tone: "done", icon: "info" };
    }
  });
}

function DecisionPanel({ r, onDecided }: { r: ListingReview; onDecided: () => Promise<void> }) {
  const [approving, setApproving] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const s = r.item.status;
  const canApprove = s === "DRAFT";
  const canReject = s === "DRAFT" || s === "ACTIVE";

  return (
    <aside className="review-panel" aria-label="Decision" data-decision-panel={canReject ? "open" : "decided"}>
      <dl className="review-amounts">
        <div>
          <dt>Seller&apos;s price</dt>
          <dd>
            <Price amount={Number(r.item.price)} size="md" data-listing-price="" />
          </dd>
        </div>
        {r.item.subscriptionPlan && (
          <div>
            <dt>Locker plan</dt>
            <dd className="listing-review-dd">
              {r.item.subscriptionPlan.name}
              {r.item.subscriptionEndsAt ? `, until ${formatWhen(r.item.subscriptionEndsAt)}` : ""}
            </dd>
          </div>
        )}
      </dl>
      <p className="review-policy">This listing is {STATUS_WORD[s] ?? s.toLowerCase()}.</p>

      {canReject ? (
        <>
          {s === "DRAFT" && !r.dropOff && (
            <p className="review-warn" data-not-placed="">
              <Icon name="warning" size="xs" />
              Not dropped off yet: no locker photo to check against.
            </p>
          )}
          <div className="review-actions">
            {canApprove && (
              <Button block icon="success" onClick={() => setApproving(true)} data-approve="">
                Approve listing
              </Button>
            )}
            <Button block variant="outline" icon="close" onClick={() => setRejecting(true)} data-reject="">
              {s === "ACTIVE" ? "Take off sale" : "Reject"}
            </Button>
          </div>
        </>
      ) : s === "REMOVED" ? (
        <div className="review-decided" data-decided="REMOVED">
          <p className="review-decided-title">
            <Icon name="error" size="sm" />
            Not approved
            {r.item.removedAt && <span className="review-decided-at"> {formatWhen(r.item.removedAt)}</span>}
          </p>
          <p className="review-decided-note" data-decided-note="">
            {r.item.removedReason ? <>&ldquo;{r.item.removedReason}&rdquo;</> : "No reason recorded."}
          </p>
        </div>
      ) : (
        <p className="review-policy" data-decided={s}>
          {s === "PENDING" ? "A buyer has an open order: it cannot be taken off sale now." : "Sold: nothing to decide."}
        </p>
      )}

      <ConfirmDialog
        open={approving}
        onClose={() => setApproving(false)}
        title="Approve this listing?"
        confirmLabel="Approve and put on sale"
        onConfirm={async () => {
          await itemsApi.activate(r.item.id);
          setApproving(false);
          await onDecided();
        }}
        data-approve-dialog=""
      >
        <p>
          {r.item.title} goes on sale in locker {r.item.slotId ?? r.item.slot?.slotId ?? "(none)"}, at the seller&apos;s price plus the service fee.
        </p>
      </ConfirmDialog>

      <FormDialog
        open={rejecting}
        onClose={() => setRejecting(false)}
        title={s === "ACTIVE" ? "Take this listing off sale?" : "Reject this listing?"}
        description="The seller reads your reason. No money moves; a locker they rented with it stays theirs to list again."
        submitLabel={s === "ACTIVE" ? "Take off sale" : "Reject listing"}
        onSubmit={async (form) => {
          const reason = String(new FormData(form).get("reason") ?? "").trim();
          if (reason.length < 10) throw new FormError({ reason: "Tell the seller why in a sentence (at least 10 characters)." });
          try {
            await itemsApi.reject(r.item.id, reason);
          } catch (e) {
            throw new Error(modalErrorMessage(e));
          }
          setRejecting(false);
          await onDecided();
        }}
        data-reject-dialog=""
      >
        {({ fieldErrors, busy }) => (
          <TextArea
            label="Reason for the seller"
            name="reason"
            rows={3}
            maxChars={500}
            disabled={busy}
            error={fieldErrors.reason}
            hint="For example: the photos show a different model, or the item is not allowed."
            data-reject-reason=""
          />
        )}
      </FormDialog>
    </aside>
  );
}

function DropOff({ r }: { r: ListingReview }) {
  return (
    <section className="listing-review-dropoff" aria-labelledby="lr-drop-h" data-dropoff={r.dropOff ? "photo" : "none"}>
      <h2 id="lr-drop-h" className="review-h2">
        At drop-off
      </h2>
      {r.dropOff?.url ? (
        <figure className="open-print listing-review-print">
          <a href={mediaSrc(r.dropOff.url)} target="_blank" rel="noreferrer" aria-label="Open the drop-off photo full size">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="open-video" src={mediaSrc(r.dropOff.url)} alt={`${r.item.title} in its locker`} data-dropoff-photo="" />
          </a>
          <figcaption className="open-caption">
            <strong>Locker camera</strong>
            <span>{formatWhen(r.dropOff.createdAt)}</span>
          </figcaption>
        </figure>
      ) : (
        <p className="review-claim-none">Not photographed yet: the locker camera takes a photo when the seller drops it off.</p>
      )}
    </section>
  );
}

function Seller({ r }: { r: ListingReview }) {
  const s = r.seller;
  const counts = Object.entries(s.listings).filter(([, n]) => n > 0);
  return (
    <section className="listing-review-seller" aria-labelledby="lr-seller-h" data-seller={s.id}>
      <h2 id="lr-seller-h" className="review-h2">
        The seller
      </h2>
      <dl className="listing-review-facts">
        <div>
          <dt>Name</dt>
          <dd>
            {s.fullName}
            {s.isVerified ? " · verified" : ""}
            {s.deactivatedAt ? " · deactivated" : ""}
          </dd>
        </div>
        <div className="listing-review-wide">
          <dt>Email</dt>
          <dd className="listing-review-wrap">{s.email}</dd>
        </div>
        <div>
          <dt>Joined</dt>
          <dd>{formatWhen(s.createdAt)}</dd>
        </div>
        <div>
          <dt>Rating</dt>
          <dd data-seller-rating={s.rating ?? ""}>{s.rating ? `${s.rating.toFixed(1)} from ${s.reviewCount} review${s.reviewCount === 1 ? "" : "s"}` : "No reviews yet"}</dd>
        </div>
        <div>
          <dt>Listings</dt>
          <dd>{counts.length ? counts.map(([k, n]) => `${n} ${STATUS_WORD[k] ?? k.toLowerCase()}`).join(" · ") : "None"}</dd>
        </div>
        <div>
          <dt>Open penalties</dt>
          <dd data-seller-penalties={s.openPenalties}>{s.openPenalties}</dd>
        </div>
      </dl>
    </section>
  );
}

export function ListingReviewView({ review, onDecided }: { review: ListingReview; onDecided: () => Promise<void> }) {
  const r = review;
  const i = r.item;
  return (
    <article className="review listing-review" data-listing-review={i.status}>
      <Link href="/listings" className="review-back" data-back="">
        <Icon name="back" size="xs" /> Listings
      </Link>
      <header className="review-head">
        <div className="review-title-row">
          <h1 className="review-title">{i.title}</h1>
          <StatusPill kind="item" status={i.status} size="lg" />
        </div>
        <p className="review-meta">
          Listed {formatWhen(i.createdAt)} by {r.seller.fullName}
          {i.slotId || i.slot?.slotId ? ` · Locker ${i.slotId ?? i.slot?.slotId}` : ""} · {i.imageUrls.length} photo{i.imageUrls.length === 1 ? "" : "s"}
          {i.videoUrl ? " and a video" : ""}
        </p>
      </header>

      <div className="listing-review-grid">
        <div className="listing-review-media">
          <MediaGallery photos={i.imageUrls} videoUrl={i.videoUrl} title={i.title} category={i.category} autoAdvanceMs={0} />
        </div>
        <DecisionPanel r={r} onDecided={onDecided} />
        <section className="listing-review-about" aria-labelledby="lr-about-h">
          <h2 id="lr-about-h" className="review-h2">
            What the seller says
          </h2>
          <dl className="listing-review-facts">
            <div>
              <dt>Condition</dt>
              <dd>{CONDITION[i.condition] ?? i.condition}</dd>
            </div>
            <div>
              <dt>Category</dt>
              <dd>{i.category}</dd>
            </div>
            <div>
              <dt>Units</dt>
              <dd>{i.stock ? `${i.stock} in one locker` : "One"}</dd>
            </div>
            <div>
              <dt>Saved by</dt>
              <dd>{i.savedCount} student{i.savedCount === 1 ? "" : "s"}</dd>
            </div>
          </dl>
          <p className="listing-review-desc" data-listing-description="">
            {i.description}
          </p>
        </section>
        <DropOff r={r} />
        <Seller r={r} />
        <div className="review-history listing-review-history">
          <h2 className="review-h2">History</h2>
          <EventTimeline steps={listingSteps(r)} />
        </div>
      </div>
    </article>
  );
}

export function ListingReviewSkeleton() {
  return (
    <SkeletonGroup label="Loading the listing" className="review listing-review" data-listing-review="loading">
      <Bone w="5rem" h="1rem" />
      <Bone w="60%" h="2rem" className="mt-sp-3" />
      <Bone w="40%" h="1rem" className="mt-sp-2" />
      <div className="listing-review-grid mt-sp-6">
        <div className="listing-review-media">
          <Bone shape="block" w="100%" h="28rem" />
        </div>
        <div className="review-panel">
          <Bone shape="block" w="100%" h="14rem" />
        </div>
        <div className="listing-review-history">
          <EventTimelineSkeleton />
        </div>
      </div>
    </SkeletonGroup>
  );
}

/** Loads GET /api/items/admin/:id/review and draws the page, with its loading, not-found and failed states. */
export function ListingReviewPage({ id }: { id: string }) {
  const [review, setReview] = useState<ListingReview>();
  const [error, setError] = useState<unknown>();
  const [retrying, setRetrying] = useState(false);

  const load = useCallback(async () => {
    try {
      setReview(await itemsApi.review(id));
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
        <div className="review" data-listing-review="not-found">
          <StateBlock variant="not-found" title="No listing with this link" secondary={{ label: "Back to listings", href: "/listings" }}>
            It may have been typed wrong. Every listing is on the Listings page.
          </StateBlock>
        </div>
      );
    }
    return (
      <div className="review" data-listing-review="failed">
        <StateBlock
          variant={variantOf(error)}
          title="The listing did not load"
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
  if (!review) return <ListingReviewSkeleton />;
  return <ListingReviewView review={review} onDecided={load} />;
}
