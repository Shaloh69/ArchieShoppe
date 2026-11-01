"use client";

// Reference: design/references/shop/elements/rating-stars/
//
// A seller's rating on its own (Phase 5D): the summary at every size and the averages the local DB
// really has (and none), the compact form, one review's value, the input empty, chosen, pointed at,
// refused and disabled, and loading. Live cells read the real API: ?live=seller&seller=<id> (the
// seller's rating as GET /api/reviews serves it) and ?live=review&order=<id>&seller=<id> (the
// signed-in buyer reviews that order: POST /api/reviews, then the summary re-read). The works spec
// drives both.
import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from "react";

import { Button } from "@/components/button/button";
import { Icon } from "@/components/icon/icon";
import { RatingInput, RatingSkeleton, RatingSummary, RatingValue, Stars } from "@/components/rating/rating";
import { TextArea } from "@/components/text-field/text-field";
import { reviewsApi } from "@/lib/api-client";

// ── live cells ────────────────────────────────────────────────────────────────

type Summary = { avgRating: number; totalReviews: number };

function useSummary(sellerId: string) {
  const [data, setData] = useState<Summary | null>(null);
  const [reads, setReads] = useState(0);
  const [failed, setFailed] = useState(false);
  const read = useCallback(async () => {
    try {
      const r = await reviewsApi.bySeller(sellerId);
      setData({ avgRating: r.avgRating, totalReviews: r.totalReviews });
      setFailed(false);
    } catch {
      setFailed(true);
    }
    setReads((n) => n + 1);
  }, [sellerId]);
  useEffect(() => {
    read();
  }, [read]);
  return { data, reads, failed, read };
}

function LiveSummary({ summary }: { summary: ReturnType<typeof useSummary> }) {
  const { data, reads, failed, read } = summary;
  return (
    <section className="surface-raised rounded-card flex flex-col gap-sp-3 p-sp-5" data-live-seller={failed ? "failed" : data ? "ready" : "reading"} data-live-reads={reads}>
      <span className="type-caption text-paper-11">The seller, as GET /api/reviews serves them</span>
      {failed ? (
        <p className="type-body-sm text-critical-11">The rating could not be read.</p>
      ) : !data ? (
        <RatingSkeleton />
      ) : (
        <div className="flex flex-col gap-sp-2">
          <RatingSummary avg={data.avgRating} count={data.totalReviews} />
          <RatingSummary avg={data.avgRating} count={data.totalReviews} variant="compact" size="sm" />
        </div>
      )}
      <div>
        <Button size="sm" variant="outline" onClick={read} data-live-reread="">
          Check again
        </Button>
      </div>
    </section>
  );
}

function LiveSeller({ sellerId }: { sellerId: string }) {
  return <LiveSummary summary={useSummary(sellerId)} />;
}

function refusal(err: unknown) {
  const status = (err as { status?: number }).status;
  if (status === 409) return "You have already reviewed this order.";
  if (status === 403) return "Only the buyer of this order can review it.";
  if (status === 404) return "This order was not found.";
  if (status === 400 && /completed/i.test((err as Error).message)) return "You can review this order once it is complete.";
  if (status === 401) return "Sign in to review this order.";
  return "Your review was not posted. Try again.";
}

function LiveReview({ orderId, sellerId }: { orderId: string; sellerId: string }) {
  const summary = useSummary(sellerId);
  const [rating, setRating] = useState<number | null>(null);
  const [comment, setComment] = useState("");
  const [missing, setMissing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [posts, setPosts] = useState(0);
  const [result, setResult] = useState<{ tone: "done" | "error"; text: string; rating?: number } | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!rating) {
      setMissing(true);
      return;
    }
    setBusy(true);
    setResult(null);
    try {
      const { review } = await reviewsApi.create({ orderId, rating, comment: comment.trim() || undefined });
      setResult({ tone: "done", text: "Your review is posted.", rating: review.rating });
      await summary.read();
    } catch (err) {
      setResult({ tone: "error", text: refusal(err) });
    }
    setPosts((n) => n + 1);
    setBusy(false);
  };

  return (
    <div className="grid gap-sp-5 lg:grid-cols-2">
      <form onSubmit={submit} noValidate className="surface-raised rounded-card flex flex-col gap-sp-4 p-sp-5" data-live-review={orderId} data-live-posts={posts}>
        <RatingInput
          legend="How was this seller?"
          hint="Your rating and comment show on the seller's profile."
          error={missing ? "Choose a star rating" : undefined}
          value={rating}
          onValueChange={(n) => {
            setRating(n);
            setMissing(false);
          }}
          disabled={busy}
        />
        <TextArea label="Comment" optional maxChars={1000} rows={2} value={comment} onChange={(e) => setComment(e.target.value)} disabled={busy} />
        <div>
          <Button type="submit" loading={busy}>
            Post review
          </Button>
        </div>
        <p role="status" className="type-body-sm flex min-h-6 items-center gap-sp-2" data-live-message={result?.tone}>
          {result && <Icon name={result.tone === "done" ? "success" : "error"} size="sm" className={result.tone === "done" ? "text-positive-11" : "text-critical-11"} />}
          {result && <span className={result.tone === "done" ? "text-paper-12" : "font-semibold text-critical-11"}>{result.text}</span>}
          {result?.rating && <RatingValue rating={result.rating} />}
        </p>
      </form>
      <LiveSummary summary={summary} />
    </div>
  );
}

// ── the harness ───────────────────────────────────────────────────────────────

function Section({ id, title, intro, children }: { id: string; title: string; intro?: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="mb-sp-8">
      <h2 id={id} className="type-title-2 mb-sp-2">
        {title}
      </h2>
      {intro && <p className="type-body-sm mb-sp-4 max-w-2xl text-paper-11">{intro}</p>}
      {children}
    </section>
  );
}

function Cell({ label, children, className = "", ...data }: { label: string; children: ReactNode; className?: string; [d: `data-${string}`]: string }) {
  return (
    <div className={`flex flex-col gap-sp-2 ${className}`} {...data}>
      <span className="type-caption text-paper-11">{label}</span>
      {children}
    </div>
  );
}

// The local DB's real averages (2026-11-01): 4.8, 3.8, 3.5, 3.0, 4.5, 2.0; and Prisma's raw 4.333...
const AVERAGES = [
  { avg: 4.8, count: 5, note: "4.8: five stars drawn (nearest half)" },
  { avg: 13 / 3, count: 3, note: "4.333… from the API: 4.3, four and a half stars" },
  { avg: 3.5, count: 4, note: "3.5" },
  { avg: 2.5, count: 2, note: "2.5" },
  { avg: 5, count: 1, note: "one review" },
  { avg: 0, count: 0, note: "nobody has reviewed: avgRating 0" },
];

export default function RatingStarsHarness() {
  const [live, setLive] = useState<{ kind: string | null; seller: string | null; order: string | null }>({ kind: null, seller: null, order: null });
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    setLive({ kind: q.get("live"), seller: q.get("seller"), order: q.get("order") });
  }, []);

  return (
    <main data-harness-ready className="surface-default min-h-screen px-sp-4 py-sp-8 text-paper-12">
      <header className="mb-sp-7 max-w-3xl">
        <p className="type-body-sm mb-sp-2 font-semibold uppercase tracking-wide text-paper-11">Shop elements</p>
        <h1 className="type-title-1 mb-sp-3">Seller ratings</h1>
        <p className="type-body text-paper-11">
          How buyers rated a seller, always with the number and the count beside the stars, and the five stars a buyer
          chooses from once an order is complete.
        </p>
      </header>

      {live.kind && live.seller && (
        <section aria-labelledby="live" className="mb-sp-8">
          <h2 id="live" className="type-title-2 mb-sp-4">Live: the real API</h2>
          {live.kind === "seller" && <LiveSeller sellerId={live.seller} />}
          {live.kind === "review" && live.order && <LiveReview orderId={live.order} sellerId={live.seller} />}
        </section>
      )}

      <Section id="summary" title="A seller's rating" intro="The stars to the nearest half, the number to one decimal, then how many reviews.">
        <div className="grid gap-sp-5 md:grid-cols-2 lg:grid-cols-3">
          {AVERAGES.map(({ avg, count, note }) => (
            <Cell key={note} label={note} data-cell={`avg-${count}`}>
              <RatingSummary avg={avg} count={count} />
              <RatingSummary avg={avg} count={count} variant="compact" size="sm" />
            </Cell>
          ))}
        </div>
      </Section>

      <Section id="sizes" title="Sizes">
        <div className="flex flex-col gap-sp-4">
          <Cell label="sm: in a card" data-cell="size-sm">
            <RatingSummary avg={3.8} count={5} size="sm" />
          </Cell>
          <Cell label="md: the seller's line" data-cell="size-md">
            <RatingSummary avg={3.8} count={5} />
          </Cell>
          <Cell label="lg: the seller's page" data-cell="size-lg">
            <RatingSummary avg={3.8} count={1160} size="lg" />
          </Cell>
          <Cell label="the stars alone, every half step" data-cell="steps">
            <span className="flex flex-wrap gap-sp-4">
              {[0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5].map((v) => (
                <Stars key={v} value={v} size="sm" />
              ))}
            </span>
          </Cell>
        </div>
      </Section>

      <Section id="value" title="One review" intro="A review is a whole number of stars, said in a word too.">
        <div className="flex flex-col gap-sp-3" data-cell="values">
          {[5, 4, 3, 2, 1].map((n) => (
            <RatingValue key={n} rating={n} />
          ))}
        </div>
      </Section>

      <Section id="input" title="Giving a rating" intro="Five stars, one choice. Nothing is chosen until the buyer chooses; the value is said beside the stars.">
        <div className="grid gap-sp-6 md:grid-cols-2">
          <Cell label="empty" data-cell="input-empty">
            <RatingInput legend="How was this seller?" hint="Your rating shows on the seller's profile." name="r-empty" data-state-cell="empty" />
          </Cell>
          <Cell label="chosen: 4" data-cell="input-chosen">
            <RatingInput legend="How was this seller?" name="r-chosen" defaultValue={4} data-state-cell="chosen" />
          </Cell>
          <Cell label="chosen 4, the pointer on 2" data-cell="input-preview">
            <RatingInput legend="How was this seller?" name="r-preview" defaultValue={4} preview={2} />
          </Cell>
          <Cell label="refused: nothing chosen" data-cell="input-error">
            <RatingInput legend="How was this seller?" name="r-error" error="Choose a star rating" />
          </Cell>
          <Cell label="disabled: posting" data-cell="input-disabled">
            <RatingInput legend="How was this seller?" name="r-disabled" defaultValue={3} disabled />
          </Cell>
          <Cell label="disabled, empty" data-cell="input-disabled-empty">
            <RatingInput legend="How was this seller?" name="r-disabled-empty" disabled />
          </Cell>
        </div>
      </Section>

      <Section id="loading" title="Loading">
        <div className="flex flex-wrap gap-sp-6">
          <Cell label="full" data-cell="skeleton">
            <RatingSkeleton />
          </Cell>
          <Cell label="compact" data-cell="skeleton-compact">
            <RatingSkeleton size="sm" variant="compact" />
          </Cell>
        </div>
      </Section>
    </main>
  );
}
