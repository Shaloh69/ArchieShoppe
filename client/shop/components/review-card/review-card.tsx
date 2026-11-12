"use client";

// Reference: design/references/components/review-card/
//
// A seller's reviews. One review is avatar, a short name, how long ago, the score with its stars on the
// right, then the text (Review section UI, ref-01); the summary above them is the average large with
// stars, the count, and a bar per star level counted from the reviews the API returned. Writing one is
// stars first, then an optional text box, then one save (Service Rating & Review, ref-02), and the posted
// review is drawn as a card straight after. The API has no photos, no edit and no delete, so none are
// drawn; a public card shows the reviewer's first name and last initial only, and never says "Verified".
// Styles in review-card.css.

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";

import { Avatar } from "@/components/avatar/avatar";
import { Button } from "@/components/button/button";
import { ErrorSummary, FormActions, FormField, FormLayout, type FormErrorItem } from "@/components/form-layout/form-layout";
import { RatingInput, RatingSummary, RatingValue, Stars, formatRating } from "@/components/rating/rating";
import { StateBlock, isOffline, reasonOf, variantOf } from "@/components/state-block/state-block";
import { TextArea } from "@/components/text-field/text-field";
import { useAuth } from "@/contexts/auth-context";
import { reviewsApi, type ApiReview } from "@/lib/api-client";

import "./review-card.css";

export const COMMENT_MAX = 1000;

/** "Maria Santos Cruz" → "Maria C.", "Admin" → "Admin": first name and last initial, never the surname. */
export function publicName(fullName: string | undefined | null): string {
  const words = (fullName ?? "").trim().split(/\s+/).filter(Boolean);
  if (!words.length) return "A buyer";
  if (words.length === 1) return words[0];
  const last = Array.from(words[words.length - 1])[0]?.toLocaleUpperCase() ?? "";
  return `${words[0]} ${last}.`;
}

/** "just now", "5 minutes ago", "3 days ago", "2 months ago". */
export function timeAgo(iso: string, now: Date = new Date()): string {
  const s = Math.max(0, Math.round((now.getTime() - new Date(iso).getTime()) / 1000));
  const unit = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"} ago`;
  if (s < 60) return "just now";
  if (s < 3600) return unit(Math.floor(s / 60), "minute");
  if (s < 86400) return unit(Math.floor(s / 3600), "hour");
  if (s < 86400 * 30) return unit(Math.floor(s / 86400), "day");
  if (s < 86400 * 365) return unit(Math.floor(s / (86400 * 30)), "month");
  return unit(Math.floor(s / (86400 * 365)), "year");
}

// ── One review ────────────────────────────────────────────────────────────────

export interface ReviewCardProps {
  review: ApiReview;
  now?: Date;
  className?: string;
  /** Phase 5E E11.25: under the review, the seller's own "Reply" control (only the reviewed seller gets one). */
  footer?: ReactNode;
  [data: `data-${string}`]: string | undefined;
}

export function ReviewCard({ review, now, className = "", footer, ...data }: ReviewCardProps) {
  const name = publicName(review.reviewer?.fullName);
  const text = review.comment?.trim();
  const body = useRef<HTMLParagraphElement>(null);
  const [open, setOpen] = useState(false);
  const [clamped, setClamped] = useState(false);

  useLayoutEffect(() => {
    const el = body.current;
    if (el && !open) setClamped(el.scrollHeight > el.clientHeight + 1);
  }, [text, open]);

  return (
    <article className={`review-card ${className}`} data-review-card={review.id} data-rating={review.rating} {...data}>
      <header className="review-card-head">
        <Avatar name={review.reviewer?.fullName ?? ""} src={review.reviewer?.avatarUrl} size="md" />
        <div className="review-card-who">
          <strong className="type-body font-semibold" data-review-name="">
            {name}
          </strong>
          <time className="type-body-sm text-paper-11" dateTime={review.createdAt} data-review-ago="">
            {timeAgo(review.createdAt, now)}
          </time>
        </div>
        <RatingValue rating={review.rating} size="sm" className="review-card-score" />
      </header>
      {text ? (
        <>
          <p ref={body} className="review-card-text type-body" data-open={open ? "" : undefined} data-review-text="">
            {text}
          </p>
          {(clamped || open) && (
            <button type="button" className="review-card-more type-body-sm" aria-expanded={open} onClick={() => setOpen((o) => !o)} data-review-more="">
              {open ? "Show less" : "Show all"}
            </button>
          )}
        </>
      ) : (
        <p className="type-body-sm text-paper-11" data-review-text="none">
          Stars only, no comment.
        </p>
      )}
      {review.sellerReply && (
        <div className="review-card-reply" data-review-reply="">
          <strong className="type-body-sm font-semibold">Reply from the seller</strong>
          <p className="type-body-sm">{review.sellerReply}</p>
        </div>
      )}
      {footer}
    </article>
  );
}

// ── The summary ───────────────────────────────────────────────────────────────

export function levelCounts(reviews: Pick<ApiReview, "rating">[]): Record<1 | 2 | 3 | 4 | 5, number> {
  const out = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  for (const r of reviews) {
    const n = Math.min(5, Math.max(1, Math.round(r.rating))) as 1 | 2 | 3 | 4 | 5;
    out[n] += 1;
  }
  return out;
}

export interface ReviewSummaryProps {
  reviews: Pick<ApiReview, "rating">[];
  /** GET /api/reviews `avgRating` and `totalReviews`. */
  avg: number;
  count: number;
  className?: string;
}

export function ReviewSummary({ reviews, avg, count, className = "" }: ReviewSummaryProps) {
  if (count === 0) {
    return (
      <section className={`review-summary ${className}`} aria-label="Seller rating" data-review-summary="empty">
        <p className="type-body text-paper-11">No reviews yet</p>
      </section>
    );
  }
  const counts = levelCounts(reviews);
  return (
    <section className={`review-summary ${className}`} aria-label="Seller rating" data-review-summary="full" data-avg={formatRating(avg)} data-count={count}>
      <div className="review-summary-big">
        <span className="review-summary-number tabular-nums" data-summary-number="">
          {formatRating(avg)}
        </span>
        <Stars value={avg} size="md" />
        <RatingSummary avg={avg} count={count} variant="full" className="sr-only" />
        <span className="type-body-sm text-paper-11" aria-hidden>
          {count} {count === 1 ? "review" : "reviews"}
        </span>
      </div>
      <ul className="review-bars" aria-label="Reviews by stars">
        {([5, 4, 3, 2, 1] as const).map((n) => (
          <li key={n} className="review-bar" data-level={n} data-level-count={counts[n]}>
            <span className="type-body-sm tabular-nums">{n}</span>
            <span className="review-bar-track" aria-hidden>
              <span className="review-bar-fill" style={{ width: `${(counts[n] / count) * 100}%` }} />
            </span>
            <span className="type-body-sm tabular-nums text-paper-11">
              {counts[n]}
              <span className="sr-only">{` ${counts[n] === 1 ? "review" : "reviews"} with ${n} ${n === 1 ? "star" : "stars"}`}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

// ── The list ──────────────────────────────────────────────────────────────────

export interface ReviewListProps {
  reviews: ApiReview[];
  avg: number;
  count: number;
  now?: Date;
  className?: string;
  /** Phase 5E E11.25: a control under one review (the seller's Reply). */
  footerFor?: (review: ApiReview) => ReactNode;
}

export function ReviewList({ reviews, avg, count, now, className = "", footerFor }: ReviewListProps) {
  return (
    <div className={`review-list ${className}`} data-review-list={count}>
      <ReviewSummary reviews={reviews} avg={avg} count={count} />
      {reviews.length > 0 && (
        <ul className="review-cards" aria-label="Reviews">
          {reviews.map((r) => (
            <li key={r.id}>
              <ReviewCard review={r} now={now} footer={footerFor?.(r)} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function ReviewListSkeleton() {
  return (
    <div className="review-list" aria-busy="true" aria-label="Loading reviews" data-review-list="loading">
      <div className="review-summary">
        <span className="review-skeleton" style={{ width: 96, height: 56 }} />
        <span className="review-skeleton" style={{ width: "100%", height: 80 }} />
      </div>
      <ul className="review-cards">
        {[0, 1].map((i) => (
          <li key={i}>
            <div className="review-card" aria-hidden>
              <span className="review-skeleton" style={{ width: "40%", height: 20 }} />
              <span className="review-skeleton" style={{ width: "90%", height: 16 }} />
              <span className="review-skeleton" style={{ width: "70%", height: 16 }} />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Reads GET /api/reviews?sellerId= and draws the summary and the cards. */
/** Phase 5E E11.25: the reviewed seller answers once, in 2 to 500 characters; the buyer is told. */
function ReplyToReview({ review, onSent }: { review: ApiReview; onSent: () => void }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  if (!open) {
    return (
      <Button size="sm" variant="ghost" onClick={() => setOpen(true)} data-review-reply-open="">
        Reply
      </Button>
    );
  }
  return (
    <form
      className="review-card-reply-form"
      data-review-reply-form=""
      onSubmit={async (e) => {
        e.preventDefault();
        if (text.trim().length < 2) return setError("Write at least 2 characters.");
        setBusy(true);
        setError("");
        try {
          await reviewsApi.reply(review.id, text.trim());
          onSent();
        } catch (err) {
          setError((err as Error).message || "The reply was not sent.");
        } finally {
          setBusy(false);
        }
      }}
    >
      <TextArea label="Your reply" name="reply" rows={3} maxChars={500} value={text} onChange={(e) => setText(e.target.value)} disabled={busy} error={error || undefined} data-review-reply-text="" />
      <div className="review-card-reply-actions">
        <Button size="sm" variant="ghost" type="button" onClick={() => setOpen(false)} disabled={busy}>
          Cancel
        </Button>
        <Button size="sm" type="submit" loading={busy} data-review-reply-send="">
          Send reply
        </Button>
      </div>
    </form>
  );
}

export function LiveReviews({ sellerId }: { sellerId: string }) {
  const { user } = useAuth();
  const [data, setData] = useState<{ reviews: ApiReview[]; avgRating: number; totalReviews: number }>();
  const [error, setError] = useState<unknown>();
  const [retrying, setRetrying] = useState(false);

  const load = useCallback(async () => {
    try {
      setData(await reviewsApi.bySeller(sellerId));
      setError(undefined);
    } catch (e) {
      setError(e);
    }
  }, [sellerId]);
  useEffect(() => {
    void load();
  }, [load]);

  if (error) {
    return (
      <StateBlock
        variant={variantOf(error)}
        title="The reviews did not load"
        reason={reasonOf(error)}
        action={{
          label: "Try again",
          busy: retrying,
          onClick: () => {
            setRetrying(true);
            void load().finally(() => setRetrying(false));
          },
        }}
        data-reviews="failed"
      />
    );
  }
  if (!data) return <ReviewListSkeleton />;
  const mine = !!user && user.id === sellerId;
  return (
    <ReviewList
      reviews={data.reviews}
      avg={data.avgRating}
      count={data.totalReviews}
      footerFor={mine ? (r) => (r.sellerReply ? null : <ReplyToReview review={r} onSent={() => void load()} />) : undefined}
    />
  );
}

// ── Writing one ───────────────────────────────────────────────────────────────

export interface WriteReviewFormProps {
  /** Sends the review; resolves with the posted one, or throws what the API said. */
  onPost: (body: { orderId: string; rating: number; comment?: string }) => Promise<ApiReview>;
  orderId: string;
  /** Who is writing, for the card drawn after posting. */
  me?: { id: string; fullName: string; avatarUrl?: string };
  className?: string;
  [data: `data-${string}`]: string | undefined;
}

export function WriteReviewForm({ onPost, orderId, me, className = "", ...data }: WriteReviewFormProps) {
  const [rating, setRating] = useState<number | null>(null);
  const [comment, setComment] = useState("");
  const [ratingError, setRatingError] = useState("");
  const [refusal, setRefusal] = useState("");
  const [busy, setBusy] = useState(false);
  const [focusKey, setFocusKey] = useState(0);
  const [posted, setPosted] = useState<ApiReview>();

  const over = comment.length > COMMENT_MAX;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (rating === null || over) {
      setRatingError(rating === null ? "Choose a star rating" : "");
      setRefusal("");
      setFocusKey((k) => k + 1);
      return;
    }
    setRatingError("");
    setRefusal("");
    setBusy(true);
    try {
      const text = comment.trim();
      const review = await onPost({ orderId, rating, ...(text ? { comment: text } : {}) });
      setPosted({ ...review, reviewer: review.reviewer ?? me });
    } catch (err) {
      setRefusal(isOffline(err) ? "You are offline. Nothing was posted; check your connection and try again." : ((err as { message?: string }).message ?? "The review was not posted"));
      setFocusKey((k) => k + 1);
    } finally {
      setBusy(false);
    }
  };

  if (posted) {
    return (
      <section className={`review-write ${className}`} data-review-write="posted" {...data}>
        <h3 className="type-title-3">Thanks, your review is posted</h3>
        <ReviewCard review={posted} data-review-posted="" />
      </section>
    );
  }

  const errors: FormErrorItem[] = [
    ...(ratingError ? [{ name: "rating", message: ratingError }] : []),
    ...(over ? [{ name: "comment", message: `Shorten the comment to ${COMMENT_MAX} characters or fewer` }] : []),
  ];
  const showSummaryErrors = focusKey > 0 ? errors : [];

  return (
    <section className={`review-write ${className}`} data-review-write="form" {...data}>
      <FormLayout onSubmit={submit} aria-label="Write a review">
        <ErrorSummary errors={showSummaryErrors} message={refusal} focusKey={focusKey} />
        <FormField>
          <RatingInput
            legend="How was it?"
            hint="Choose 1 to 5 stars."
            name="rating"
            value={rating}
            error={ratingError || undefined}
            disabled={busy}
            onValueChange={(n) => {
              setRating(n);
              setRatingError("");
            }}
          />
        </FormField>
        <FormField>
          <TextArea
            name="comment"
            label="Tell others about it"
            optional
            rows={4}
            maxChars={COMMENT_MAX}
            value={comment}
            disabled={busy}
            onChange={(e) => setComment(e.target.value)}
          />
        </FormField>
        <FormActions>
          <Button type="submit" size="lg" loading={busy} data-review-submit="">
            Post review
          </Button>
        </FormActions>
      </FormLayout>
    </section>
  );
}

/** Writes a review on a completed order through POST /api/reviews as the signed-in buyer. */
export function LiveWriteReview({ orderId }: { orderId: string }) {
  const { user } = useAuth();
  return (
    <WriteReviewForm
      orderId={orderId}
      me={user ? { id: user.id, fullName: user.fullName, avatarUrl: (user as { avatarUrl?: string }).avatarUrl } : undefined}
      onPost={async (body) => (await reviewsApi.create(body)).review}
      data-live-write=""
    />
  );
}
