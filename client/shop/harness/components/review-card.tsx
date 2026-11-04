"use client";

// Reference: design/references/components/review-card/
//
// Harness for the shop's reviews. Cards: with a comment, stars only, a long comment (clamped, "Show all"),
// no name, 1 star. Summary: with reviews, none yet. Write: empty, refused before sending, refused by the
// API, posted. List: loading, failed. Live: ?live=reviews&seller=<id> reads the real reviews
// (GET /api/reviews); ?live=write&order=<id> writes one as the signed-in buyer (POST /api/reviews).

import { useEffect, useRef, useState, type ReactNode } from "react";

import { LiveReviews, LiveWriteReview, ReviewCard, ReviewList, ReviewListSkeleton, ReviewSummary, WriteReviewForm } from "@/components/review-card/review-card";
import { StateBlock } from "@/components/state-block/state-block";
import { useAuth } from "@/contexts/auth-context";
import type { ApiReview } from "@/lib/api-client";

const NOW = new Date("2026-11-05T10:00:00.000Z");

const LONG =
  "Bought this for my statistics class and it has worked perfectly all semester. The seller left it in the locker exactly on time, the keys are crisp, the case is intact and the solar panel still works in a dim room. I would happily buy from this seller again, and the locker pickup took less than a minute at the kiosk. Highly recommended to anyone who needs one before exams. I also asked about the battery, and the seller replied the same evening with a photo of the back of the unit, which settled it. Five stars from me.";

const make = (id: string, rating: number, name: string, comment: string | undefined, createdAt: string): ApiReview => ({
  id,
  orderId: `ord-${id}`,
  reviewerId: `u-${id}`,
  sellerId: "frame-seller",
  reviewer: { id: `u-${id}`, fullName: name },
  rating,
  comment,
  createdAt,
});

const R5 = make("r5", 5, "Maria Santos Cruz", "Smooth pickup, item exactly as described.", "2026-11-02T10:00:00.000Z");
const R4 = make("r4", 4, "Karl Dela Peña", undefined, "2026-10-20T10:00:00.000Z");
const R1 = make("r1", 1, "Joshua Rey", "The strap was torn.", "2026-09-01T10:00:00.000Z");
const RLONG = make("rl", 5, "Ana Lim", LONG, "2026-11-05T09:00:00.000Z");
const RNONAME = make("rn", 3, "", "Fine.", "2026-11-05T09:58:00.000Z");
const ALL = [R5, RLONG, R4, R1, RNONAME];
const AVG = ALL.reduce((a, r) => a + r.rating, 0) / ALL.length;

function Frame({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-sp-3" data-frame={id}>
      <span className="type-caption text-paper-11">{label}</span>
      {children}
    </div>
  );
}

/** Presses "Post review" once on mount, to show the form's own refusal. */
function Pressed({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.querySelector<HTMLButtonElement>("[data-review-submit]")?.click();
  }, []);
  return <div ref={ref}>{children}</div>;
}

function LiveCell({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <p className="type-body-sm text-paper-11">Reading who is signed in…</p>;
  if (!user) return <p className="type-body-sm" data-live-review-cell="out">Nobody is signed in.</p>;
  return <div data-live-review-cell="in">{children}</div>;
}

export default function ReviewCardHarness() {
  const [live, setLive] = useState<{ kind: string | null; seller: string; order: string } | null>(null);
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    setLive({ kind: q.get("live"), seller: q.get("seller") ?? "", order: q.get("order") ?? "" });
  }, []);

  const never = () => new Promise<ApiReview>(() => {});

  return (
    <main data-harness-ready className="surface-default min-h-screen px-sp-4 py-sp-8 text-paper-12">
      <header className="mb-sp-7 max-w-3xl">
        <p className="type-body-sm mb-sp-2 font-semibold uppercase tracking-wide text-paper-11">Shop components</p>
        <h1 className="type-title-1 mb-sp-3">Seller reviews</h1>
        <p className="type-body text-paper-11">A seller&apos;s reviews and the form to write one on a completed order.</p>
      </header>

      {!live ? null : live.kind === "reviews" ? (
        <section aria-labelledby="live" className="mb-sp-8">
          <h2 id="live" className="type-title-2 mb-sp-4">Live: the real API</h2>
          <div data-live-reviews="">
            <LiveReviews sellerId={live.seller} />
          </div>
        </section>
      ) : live.kind === "write" ? (
        <section aria-labelledby="live" className="mb-sp-8">
          <h2 id="live" className="type-title-2 mb-sp-4">Live: the real API</h2>
          <LiveCell>
            <LiveWriteReview orderId={live.order} />
          </LiveCell>
        </section>
      ) : (
        <div className="grid gap-sp-8">
          <section aria-labelledby="cards">
            <h2 id="cards" className="type-title-2 mb-sp-4">Cards</h2>
            <div className="grid gap-sp-6 md:grid-cols-2">
              <Frame id="comment" label="with a comment"><ReviewCard review={R5} now={NOW} /></Frame>
              <Frame id="stars-only" label="stars only"><ReviewCard review={R4} now={NOW} /></Frame>
              <Frame id="long" label="a long comment, clamped"><ReviewCard review={RLONG} now={NOW} /></Frame>
              <Frame id="one-star" label="1 star"><ReviewCard review={R1} now={NOW} /></Frame>
              <Frame id="nameless" label="no name, just now"><ReviewCard review={RNONAME} now={NOW} /></Frame>
            </div>
          </section>
          <section aria-labelledby="summary">
            <h2 id="summary" className="type-title-2 mb-sp-4">Summary and list</h2>
            <div className="grid gap-sp-8">
              <Frame id="list" label="five reviews"><ReviewList reviews={ALL} avg={AVG} count={ALL.length} now={NOW} /></Frame>
              <Frame id="summary-none" label="no reviews yet"><ReviewSummary reviews={[]} avg={0} count={0} /></Frame>
              <Frame id="list-loading" label="loading"><ReviewListSkeleton /></Frame>
              <Frame id="list-failed" label="failed">
                <StateBlock variant="error" title="The reviews did not load" reason="Server error" action={{ label: "Try again", onClick: () => {} }} data-reviews="failed" />
              </Frame>
            </div>
          </section>
          <section aria-labelledby="write">
            <h2 id="write" className="type-title-2 mb-sp-4">Write a review</h2>
            <div className="grid gap-sp-6 md:grid-cols-2">
              <Frame id="write-empty" label="empty">
                <WriteReviewForm orderId="o1" onPost={never} />
              </Frame>
              <Frame id="write-refused" label="refused before sending: no stars">
                <Pressed><WriteReviewForm orderId="o1" onPost={never} /></Pressed>
              </Frame>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
