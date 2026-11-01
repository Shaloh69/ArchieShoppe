"use client";

// Reference: design/references/shop/elements/rating-stars/
//
// A seller's rating, shown and given (Phase 5D). Shown: the stars, then the number and the count
// read together, "4.8 · 5 reviews", and a compact form with one star for tight rows (Fluent rating
// displays, ref-02). The value is always written out, so the marigold stars carry nothing alone;
// the display's empties are pale fills while the input's are outlined (ref-02 against ref-01/03).
// Given: five empty outlined stars, nothing chosen until the person chooses (Fluent rest, ref-01),
// the value said beside them once chosen (Fluent with value, ref-03), each star its own focus ring
// (Fluent focus, ref-04), on a real radio group: one Tab stop, the arrows choose. Whole stars only:
// POST /api/reviews takes an integer 1 to 5. GET /api/reviews sends avgRating 0 when nobody has
// reviewed, so no reviews is said in words, never drawn as five empty stars.
import { useId, useState, type ReactNode } from "react";

import { ChoiceFieldset } from "@/components/choice/choice";

import "./rating.css";

export const RATING_WORDS = ["Poor", "Fair", "Okay", "Good", "Great"] as const;

export const ratingWord = (n: number) => RATING_WORDS[Math.min(5, Math.max(1, Math.round(n))) - 1];

/** The API's raw average (4.8, 4.333...) to one decimal, half up: "4.8", "4.3", "5.0". */
export function formatRating(avg: number) {
  // Through thousandths first, so 4.35 stored as 4.34999... still rounds up.
  return (Math.round(Math.round(avg * 1000) / 100) / 10).toFixed(1);
}

/** The stars' fill: the average to the nearest half, 0 to 5. */
export const starSteps = (avg: number) => Math.min(5, Math.max(0, Math.round(Math.round(avg * 1000) / 500) / 2));

const COUNT = new Intl.NumberFormat("en-PH");
const reviewsNoun = (n: number) => (n === 1 ? "review" : "reviews");

// Phosphor's Star (shop/theming/iconography): the fill weight is the body, the regular weight's
// ring is the edge, so a star here is the same star as anywhere else in the shop.
const BODY =
  "M234.29,114.85l-45,38.83L203,211.75a16.4,16.4,0,0,1-24.5,17.82L128,198.49,77.47,229.57A16.4,16.4,0,0,1,53,211.75l13.76-58.07-45-38.83A16.46,16.46,0,0,1,31.08,86l59-4.76,22.76-55.08a16.36,16.36,0,0,1,30.27,0l22.75,55.08,59,4.76a16.46,16.46,0,0,1,9.37,28.86Z";
const EDGE =
  "M239.18,97.26A16.38,16.38,0,0,0,224.92,86l-59-4.76L143.14,26.15a16.36,16.36,0,0,0-30.27,0L90.11,81.23,31.08,86a16.46,16.46,0,0,0-9.37,28.86l45,38.83L53,211.75a16.38,16.38,0,0,0,24.5,17.82L128,198.49l50.53,31.08A16.4,16.4,0,0,0,203,211.75l-13.76-58.07,45-38.83A16.43,16.43,0,0,0,239.18,97.26Zm-15.34,5.47-48.7,42a8,8,0,0,0-2.56,7.91l14.88,62.8a.37.37,0,0,1-.17.48c-.18.14-.23.11-.38,0l-54.72-33.65a8,8,0,0,0-8.38,0L69.09,215.94c-.15.09-.19.12-.38,0a.37.37,0,0,1-.17-.48l14.88-62.8a8,8,0,0,0-2.56-7.91l-48.7-42c-.12-.1-.23-.19-.13-.5s.18-.27.33-.29l63.92-5.16A8,8,0,0,0,103,91.86l24.62-59.61c.08-.17.11-.25.35-.25s.27.08.35.25L153,91.86a8,8,0,0,0,6.75,4.92l63.92,5.16c.15,0,.24,0,.33.29S224,102.63,223.84,102.73Z";

type StarFill = 0 | 0.5 | 1;
type StarTone = "display" | "input" | "preview";

/** One star: `fill` of it marigold (a half is the left half), the rest the tone's empty. */
function Star({ fill, tone, px }: { fill: StarFill; tone: StarTone; px: number }) {
  const clip = `rating-half-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const full = fill === 1 ? undefined : `url(#${clip})`;
  return (
    <svg className="rating-star" data-tone={tone} data-fill={fill} viewBox="0 0 256 256" width={px} height={px} aria-hidden focusable="false">
      {fill === 0.5 && (
        <clipPath id={clip}>
          <rect x="0" y="0" width="128" height="256" />
        </clipPath>
      )}
      <path className="rating-star-body" d={BODY} />
      <path className="rating-star-edge" d={EDGE} />
      {fill > 0 && (
        <g clipPath={full}>
          <path className="rating-star-body rating-star-on" d={BODY} />
          <path className="rating-star-edge rating-star-on" d={EDGE} />
        </g>
      )}
    </svg>
  );
}

export type RatingSize = "sm" | "md" | "lg";
const STAR_PX: Record<RatingSize, number> = { sm: 16, md: 20, lg: 28 };
const TEXT: Record<RatingSize, string> = { sm: "type-body-sm", md: "type-body-sm", lg: "type-body" };

const fillOf = (steps: number, i: number): StarFill => (steps >= i ? 1 : steps >= i - 0.5 ? 0.5 : 0);

/** Five display stars at `value` to the nearest half. Decoration: the text beside them says the value. */
export function Stars({ value, size = "md", className = "" }: { value: number; size?: RatingSize; className?: string }) {
  const steps = starSteps(value);
  return (
    <span className={`rating-stars ${className}`} data-size={size} data-stars={steps} aria-hidden>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} fill={fillOf(steps, i)} tone="display" px={STAR_PX[size]} />
      ))}
    </span>
  );
}

export interface RatingSummaryProps {
  /** GET /api/reviews `avgRating` (0 when there are none). */
  avg: number;
  /** GET /api/reviews `totalReviews`. */
  count: number;
  /** full: five stars, "4.8 · 5 reviews"; compact: one star, "4.8 · 5" (cards). */
  variant?: "full" | "compact";
  size?: RatingSize;
  className?: string;
}

/** A seller's rating as the API serves it. Heard as "4.8 out of 5 · 5 reviews". */
export function RatingSummary({ avg, count, variant = "full", size = "md", className = "" }: RatingSummaryProps) {
  const data = { "data-rating-summary": variant, "data-avg": formatRating(avg), "data-count": count };
  if (count === 0) {
    return (
      <span className={`rating-summary ${TEXT[size]} text-paper-11 ${className}`} {...data} data-empty="">
        No reviews yet
      </span>
    );
  }
  return (
    <span className={`rating-summary ${TEXT[size]} ${className}`} {...data}>
      {variant === "full" ? (
        <Stars value={avg} size={size} />
      ) : (
        <span className="rating-stars" data-size={size} aria-hidden>
          <Star fill={1} tone="display" px={STAR_PX[size]} />
        </span>
      )}
      <span className="tabular-nums">
        <span className="font-semibold text-paper-12" data-rating-number="">
          {formatRating(avg)}
        </span>
        <span className="sr-only"> out of 5</span>
        <span className="text-paper-11" data-rating-count="">
          {" · "}
          {COUNT.format(count)}
          {variant === "full" ? ` ${reviewsNoun(count)}` : <span className="sr-only"> {reviewsNoun(count)}</span>}
        </span>
      </span>
    </span>
  );
}

/** One review's rating: its whole stars and its word. Heard as "4 out of 5 stars, Good". */
export function RatingValue({ rating, size = "sm", className = "" }: { rating: number; size?: RatingSize; className?: string }) {
  const n = Math.min(5, Math.max(1, Math.round(rating)));
  return (
    <span className={`rating-summary ${TEXT[size]} ${className}`} data-rating-value={n}>
      <Stars value={n} size={size} />
      <span className="font-semibold text-paper-12">
        <span className="sr-only">
          {n} out of 5 stars,{" "}
        </span>
        {ratingWord(n)}
      </span>
    </span>
  );
}

export interface RatingInputProps {
  legend: ReactNode;
  hint?: ReactNode;
  /** Why the rating was refused: "Choose a star rating". */
  error?: ReactNode;
  name?: string;
  value?: number | null;
  defaultValue?: number | null;
  onValueChange?: (rating: number) => void;
  disabled?: boolean;
  required?: boolean;
  /** Harness only: draw a pointer resting on this star. */
  preview?: number;
  className?: string;
  [d: `data-${string}`]: string | undefined;
}

/** Five stars as a radio group: one Tab stop, the arrows choose, a tap or a click chooses. */
export function RatingInput({
  legend,
  hint,
  error,
  name,
  value,
  defaultValue = null,
  onValueChange,
  disabled,
  required,
  preview,
  className = "",
  ...data
}: RatingInputProps) {
  const fallbackName = `rating-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const [own, setOwn] = useState<number | null>(defaultValue);
  const chosen = value !== undefined ? value : own;
  const [hover, setHover] = useState(0);
  const pointing = disabled ? 0 : preview ?? hover;
  const [popped, setPopped] = useState(0);

  const choose = (n: number) => {
    if (value === undefined) setOwn(n);
    setPopped(n);
    onValueChange?.(n);
  };

  return (
    <ChoiceFieldset legend={legend} hint={hint} error={error} className={className} {...data} data-rating-input={chosen ?? ""}>
      <div className="flex flex-wrap items-center gap-x-sp-3 gap-y-sp-1">
        <div className="rating-options" onPointerLeave={() => setHover(0)} data-invalid={error ? "" : undefined} data-disabled={disabled ? "" : undefined}>
          {[1, 2, 3, 4, 5].map((n) => {
            const lit = pointing ? n <= pointing : chosen !== null && n <= chosen;
            const tone: StarTone = pointing && pointing !== chosen ? "preview" : "input";
            return (
              <label key={n} className="rating-option" onPointerEnter={() => setHover(n)} data-star={n}>
                <input
                  type="radio"
                  className="rating-radio"
                  name={name ?? fallbackName}
                  value={n}
                  checked={chosen === n}
                  onChange={() => choose(n)}
                  disabled={disabled}
                  required={required}
                  aria-label={`${n} ${n === 1 ? "star" : "stars"}, ${ratingWord(n)}`}
                />
                <span className="rating-star-box" data-pop={popped === n ? "" : undefined} onAnimationEnd={() => setPopped(0)}>
                  <Star fill={lit ? 1 : 0} tone={lit ? tone : "input"} px={32} />
                </span>
              </label>
            );
          })}
        </div>
        <span className={`type-body-sm tabular-nums ${disabled ? "text-paper-9" : "text-paper-11"}`} aria-hidden data-rating-said="">
          {chosen ? (
            <>
              <span className={`font-semibold ${disabled ? "" : "text-paper-12"}`}>{ratingWord(chosen)}</span> · {chosen} of 5
            </>
          ) : (
            "Choose a star"
          )}
        </span>
      </div>
    </ChoiceFieldset>
  );
}

/** Loading: still bars the size of a summary. */
export function RatingSkeleton({ size = "md", variant = "full" }: { size?: RatingSize; variant?: "full" | "compact" }) {
  const star = STAR_PX[size];
  return (
    <span className="rating-summary" role="status" aria-busy="true" aria-label="Loading rating" data-rating-skeleton={variant}>
      <span className="rating-skeleton" style={{ width: variant === "full" ? star * 5 + 8 : star, height: star * 0.8 }} />
      <span className="rating-skeleton" style={{ width: variant === "full" ? 96 : 48, height: 12 }} />
    </span>
  );
}
