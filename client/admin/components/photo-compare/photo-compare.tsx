"use client";

// Reference: design/references/components/photo-compare/
//
// The drop-off photo beside the return photo, for the admin deciding a refund. Two frames side by side on a quiet ground,
// the earlier one on the left, a caption under each and a switch between views (GitHub's image diff 2-up, ref-02); or one
// frame with a draggable divider over the two photos, moved by keyboard too (img-comparison-slider, ref-01). Drawn in the
// template's style (CLAUDE.md §1 rule 2a): each frame is theming/imagery's capture print (4:3 on a paper mat), the switch is
// components/tabs-segmented's SegmentedControl, the verdict uses the palette's tones and the gated icon set. The vision score
// is advice, never "Verified" (G5). Styles in photo-compare.css.

import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";

import { Icon } from "@/components/icon/icon";
import type { IconName } from "@/components/icon/map";
import { SegmentedControl } from "@/components/tabs/tabs";
import { mediaSrc, type PhotoComparison, type ReviewPhoto } from "@/lib/api-client";

import "./photo-compare.css";

export type CompareMode = "side" | "slider";

const WHEN = new Intl.DateTimeFormat("en-PH", {
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
  timeZone: "Asia/Manila",
});

const VERDICT: Record<string, { tone: "positive" | "caution" | "critical"; icon: IconName; title: string }> = {
  APPROVED: { tone: "positive", icon: "success", title: "Looks like the same item" },
  PENDING: { tone: "caution", icon: "warning", title: "Unsure: check by eye" },
  RETRY: { tone: "caution", icon: "warning", title: "The photo was not usable" },
  REJECTED: { tone: "critical", icon: "error", title: "Looks different" },
};

/** The verdict line for a comparison, or the reason there is none. */
export function verdictOf(comparison: PhotoComparison | null | undefined, hasBoth: boolean) {
  if (!comparison || !comparison.decision) {
    return {
      tone: "neutral" as const,
      icon: "info" as IconName,
      title: hasBoth ? "No automatic comparison: check by eye" : "Nothing to compare yet",
      detail: undefined as string | undefined,
    };
  }
  const v = VERDICT[comparison.decision] ?? { tone: "caution" as const, icon: "unknown" as IconName, title: `Comparison: ${comparison.decision}` };
  // A RETRY never reached scoring: its 0 is not a score.
  const pct = typeof comparison.confidence === "number" && comparison.decision !== "RETRY" ? `${Math.round(comparison.confidence)}% match` : undefined;
  return { ...v, detail: [pct, comparison.message].filter(Boolean).join(" · ") || undefined };
}

function Print({ photo, label, empty, alt, onBroken }: { photo: ReviewPhoto | null | undefined; label: string; empty: string; alt: string; onBroken?: (id: string) => void }) {
  const [broken, setBroken] = useState(false);
  const img = useRef<HTMLImageElement>(null);
  const src = mediaSrc(photo?.url);
  // An image that failed before hydration never fires onError for React: check it once mounted.
  useEffect(() => {
    const el = img.current;
    if (el && el.complete && el.naturalWidth === 0) setBroken(true);
  }, [src]);
  useEffect(() => {
    if (broken && photo) onBroken?.(photo.id);
  }, [broken, photo, onBroken]);
  const state = !photo || !src ? "none" : broken ? "broken" : "photo";
  return (
    <figure className="compare-print" data-print={label} data-print-state={state}>
      <div className="photo-hairline compare-plate">
        {state === "photo" ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img ref={img} src={src} alt={alt} className="size-full object-cover" decoding="async" onError={() => setBroken(true)} data-print-img="" />
        ) : (
          <span className="compare-empty">
            <Icon name={state === "broken" ? "warning" : "photographed"} size="md" />
            <span>{state === "broken" ? "Photo unavailable" : empty}</span>
          </span>
        )}
      </div>
      <figcaption className="compare-caption">
        <strong>{label}</strong>
        {photo && (
          <time className="tnum" dateTime={photo.createdAt}>
            {WHEN.format(new Date(photo.createdAt))}
          </time>
        )}
      </figcaption>
    </figure>
  );
}

function Slider({ before, after, title }: { before: string; after: string; title: string }) {
  const [pos, setPos] = useState(50);
  const box = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);

  const fromPointer = useCallback((clientX: number) => {
    const r = box.current?.getBoundingClientRect();
    if (!r || r.width === 0) return;
    setPos(Math.max(0, Math.min(100, Math.round(((clientX - r.left) / r.width) * 100))));
  }, []);

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = { ArrowLeft: -5, ArrowDown: -5, ArrowRight: 5, ArrowUp: 5 }[e.key];
    if (step !== undefined) setPos((p) => Math.max(0, Math.min(100, p + step)));
    else if (e.key === "Home") setPos(0);
    else if (e.key === "End") setPos(100);
    else return;
    e.preventDefault();
  };

  return (
    <div
      ref={box}
      className="photo-hairline compare-plate compare-slider"
      data-slider=""
      onPointerDown={(e: PointerEvent<HTMLDivElement>) => {
        dragging.current = true;
        e.currentTarget.setPointerCapture?.(e.pointerId);
        fromPointer(e.clientX);
      }}
      onPointerMove={(e) => dragging.current && fromPointer(e.clientX)}
      onPointerUp={() => (dragging.current = false)}
      onPointerCancel={() => (dragging.current = false)}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={after} alt={`${title}, returned`} className="compare-layer" draggable={false} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={before} alt={`${title}, dropped off`} className="compare-layer" draggable={false} style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }} data-slider-before="" />
      <span className="compare-tag compare-tag-start">Dropped off</span>
      <span className="compare-tag compare-tag-end">Returned</span>
      <div
        className="compare-divider"
        style={{ left: `${pos}%` }}
        role="slider"
        tabIndex={0}
        aria-label="Reveal the drop-off photo over the return photo"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pos}
        aria-valuetext={`${pos}% drop-off photo`}
        onKeyDown={onKey}
        data-slider-handle=""
      >
        <span className="compare-handle" aria-hidden>
          <Icon name="back" size="xs" weight="bold" />
          <Icon name="next" size="xs" weight="bold" />
        </span>
      </div>
    </div>
  );
}

export interface PhotoCompareProps {
  title: string;
  dropOff: ReviewPhoto | null;
  returns: (ReviewPhoto & { comparison?: PhotoComparison | null })[];
  /** The refund's stored comparison (the first return photo's), used when a return photo carries none. */
  comparison?: PhotoComparison | null;
  /** The return was marked (ITEM_RETURNED) without any photo. */
  returnedWithoutPhoto?: boolean;
  initialMode?: CompareMode;
  className?: string;
  [data: `data-${string}`]: string | undefined;
}

export function PhotoCompare({ title, dropOff, returns, comparison, returnedWithoutPhoto, initialMode = "side", className = "", ...data }: PhotoCompareProps) {
  const id = useId();
  const [mode, setMode] = useState<CompareMode>(initialMode);
  const [pick, setPick] = useState(0);
  const [broken, setBroken] = useState<string[]>([]);
  const markBroken = useCallback((pid: string) => setBroken((b) => (b.includes(pid) ? b : [...b, pid])), []);
  const current = returns[Math.min(pick, returns.length - 1)];
  const hasBoth = Boolean(dropOff?.url && current?.url && !broken.includes(dropOff.id) && !broken.includes(current.id));
  const verdict = verdictOf(current?.comparison ?? (pick === 0 ? comparison : null), hasBoth);
  const emptyReturn = returnedWithoutPhoto ? "Returned without a photo" : "Not returned yet";

  return (
    <section className={`compare ${className}`} aria-label={`Photos of ${title}`} data-photo-compare={mode} {...data}>
      <div className="compare-verdict" data-tone={verdict.tone} data-verdict={current?.comparison?.decision ?? comparison?.decision ?? "none"}>
        <Icon name={verdict.icon} size="sm" />
        <div>
          <p className="compare-verdict-title">{verdict.title}</p>
          {verdict.detail && <p className="compare-verdict-detail">{verdict.detail}</p>}
        </div>
      </div>

      {mode === "slider" && hasBoth ? (
        <Slider before={mediaSrc(dropOff!.url)!} after={mediaSrc(current!.url)!} title={title} />
      ) : (
        <div className="compare-pair" data-compare-pair="">
          <Print photo={dropOff} label="Dropped off" empty="No drop-off photo" alt={`${title}, dropped off`} onBroken={markBroken} />
          <Print photo={current} label="Returned" empty={emptyReturn} alt={`${title}, returned`} onBroken={markBroken} />
        </div>
      )}

      {returns.length > 1 && (
        <div className="compare-thumbs" role="group" aria-label="Return photos">
          {returns.map((r, i) => (
            <button
              key={r.id}
              type="button"
              className="compare-thumb photo-hairline"
              aria-pressed={i === pick}
              aria-label={`Return photo ${i + 1}, ${WHEN.format(new Date(r.createdAt))}`}
              onClick={() => setPick(i)}
              data-thumb={i}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {r.url ? <img src={mediaSrc(r.url)} alt="" className="size-full object-cover" /> : <Icon name="photographed" size="sm" />}
            </button>
          ))}
        </div>
      )}

      <SegmentedControl
        legend="View"
        legendHidden
        name={`${id}-mode`}
        value={hasBoth ? mode : "side"}
        onChange={(v) => setMode(v as CompareMode)}
        options={[
          { value: "side", label: "Side by side" },
          { value: "slider", label: "Slider", disabled: !hasBoth },
        ]}
        className="compare-switch"
        data-compare-switch=""
      />
    </section>
  );
}
