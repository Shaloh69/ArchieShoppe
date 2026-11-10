"use client";

// Reference: design/references/components/media-gallery/ (the kiosk copy at touch scale; the shop's is the template,
// client/shop/components/media-gallery/: keep the two in step).
//
// A listing's photos (at least 3 since Phase 5E E11.3) and its optional video as one gallery (owner 2026-11-07: "They will shuffle
// through the images. Images should be mandatory, at least 3. Video is only optional"). One slide at a time on the imagery frame
// (theming/imagery), a counter between previous and next under it (Dawn, ref-01), a thumbnail rail with the current one outlined
// (Ride, ref-02), and the video as the last slide behind a round play button (Sense, ref-03). It moves on its own every few
// seconds until the buyer takes over (a press, a swipe, the pointer over it, focus inside it, the video playing), and never in
// reduced motion or QA mode. Each slide is the gated ItemPhoto, so loading / no photo / broken stay the template's states.

import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";

import { Icon } from "@/components/icon/icon";
import { ItemPhoto, categoryIcon, photoUrl } from "@/components/imagery/item-photo";

import "./media-gallery.css";

export interface MediaGalleryProps {
  /** The listing's photos in order (ApiItem.imageUrls; older listings: [imageUrl] or []). */
  photos: string[];
  /** The optional video (ApiItem.videoUrl): the last slide. */
  videoUrl?: string | null;
  /** The item's title: alt text and the gallery's label. */
  title: string;
  category?: string | null;
  /** Milliseconds between automatic moves; 0 turns it off. */
  autoAdvanceMs?: number;
  /** The slide to start on (harness states). */
  initial?: number;
  /** The frame: "thumb" (1:1) on the kiosk item screen, where the photo sits beside the price; "item" (3:4) elsewhere. */
  ratio?: "item" | "thumb";
  className?: string;
}

type Slide = { kind: "photo"; src: string } | { kind: "video"; src: string };

/** Every photo, then the video; at most one video. */
export function slidesOf(photos: string[], videoUrl?: string | null): Slide[] {
  const list: Slide[] = photos.filter(Boolean).map((src) => ({ kind: "photo", src }));
  if (videoUrl) list.push({ kind: "video", src: videoUrl });
  return list;
}

/** The item's photos for the gallery, from any item the API returns (imageUrls since E11.3, else the one imageUrl). */
export function photosOfItem(item: { imageUrl?: string | null; imageUrls?: string[] | null }): string[] {
  if (Array.isArray(item.imageUrls) && item.imageUrls.length) return item.imageUrls;
  return item.imageUrl ? [item.imageUrl] : [];
}

function stillMotion(): boolean {
  if (typeof window === "undefined") return true;
  return document.documentElement.getAttribute("data-qa-mode") === "1" || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function MediaGallery({ photos, videoUrl, title, category, autoAdvanceMs = 5000, initial = 0, ratio = "thumb", className = "" }: MediaGalleryProps) {
  const slides = slidesOf(photos, videoUrl);
  const count = slides.length;
  const [current, setCurrent] = useState(() => Math.min(Math.max(initial, 0), Math.max(count - 1, 0)));
  const [still, setStill] = useState(true);
  const [hover, setHover] = useState(false);
  const [focusIn, setFocusIn] = useState(false);
  const [tookOver, setTookOver] = useState(false);
  const [video, setVideo] = useState<"idle" | "playing" | "paused" | "ended">("idle");
  const videoRef = useRef<HTMLVideoElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const swipe = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => setStill(stillMotion()), []);
  useEffect(() => {
    if (current > count - 1) setCurrent(Math.max(count - 1, 0));
  }, [count, current]);

  const go = useCallback(
    (to: number, byUser: boolean) => {
      if (count < 2) return;
      const next = Math.min(Math.max(to, 0), count - 1);
      if (byUser) setTookOver(true);
      setCurrent(next);
    },
    [count],
  );

  // Leaving the video slide stops the clip.
  const currentKind = slides[current]?.kind;
  useEffect(() => {
    if (currentKind !== "video" && videoRef.current && !videoRef.current.paused) videoRef.current.pause();
  }, [currentKind]);

  // Keep the current thumbnail in view in a rail that scrolls sideways (8 photos on a phone).
  useEffect(() => {
    const thumb = railRef.current?.querySelector<HTMLElement>(`[data-gallery-thumb="${current}"]`);
    const rail = railRef.current;
    if (!thumb || !rail) return;
    const left = thumb.offsetLeft - rail.offsetLeft;
    if (left < rail.scrollLeft || left + thumb.offsetWidth > rail.scrollLeft + rail.clientWidth) {
      rail.scrollTo({ left: left - 8, behavior: still ? "auto" : "smooth" });
    }
  }, [current, still]);

  const auto = count > 1 && autoAdvanceMs > 0 && !still && !hover && !focusIn && !tookOver && video !== "playing";
  useEffect(() => {
    if (!auto) return;
    const t = window.setInterval(() => setCurrent((c) => (c + 1) % count), autoAdvanceMs);
    return () => window.clearInterval(t);
  }, [auto, autoAdvanceMs, count]);

  const onKey = (e: KeyboardEvent) => {
    if (e.key === "ArrowRight") go(current + 1, true);
    else if (e.key === "ArrowLeft") go(current - 1, true);
    else if (e.key === "Home") go(0, true);
    else if (e.key === "End") go(count - 1, true);
    else return;
    e.preventDefault();
  };

  const onPointerDown = (e: PointerEvent) => {
    swipe.current = { x: e.clientX, y: e.clientY };
  };
  const onPointerUp = (e: PointerEvent) => {
    const from = swipe.current;
    swipe.current = null;
    if (!from) return;
    const dx = e.clientX - from.x;
    const dy = e.clientY - from.y;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) go(current + (dx < 0 ? 1 : -1), true);
  };

  const play = () => {
    const el = videoRef.current;
    if (!el) return;
    setTookOver(true);
    el.controls = true;
    void el.play().catch(() => setVideo("paused"));
  };

  if (count === 0) {
    return (
      <div className={`media-gallery ${className}`} data-gallery-slides={0}>
        <ItemPhoto src={null} title={title} category={category} ratio={ratio} />
      </div>
    );
  }

  return (
    <section
      className={`media-gallery ${className}`}
      aria-roledescription="carousel"
      aria-label={`Photos of ${title}`}
      data-gallery-slides={count}
      data-gallery-current={current}
      data-gallery-auto={auto ? "on" : "off"}
      data-gallery-video={videoUrl ? video : undefined}
      onKeyDown={onKey}
      onPointerEnter={(e) => e.pointerType === "mouse" && setHover(true)}
      onPointerLeave={() => setHover(false)}
      onFocus={() => setFocusIn(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocusIn(false);
      }}
    >
      <div className={`media-gallery-stage ${ratio === "thumb" ? "aspect-thumb" : "aspect-item"}`} onPointerDown={onPointerDown} onPointerUp={onPointerUp} onPointerCancel={() => (swipe.current = null)}
        // A mouse drag on a photo would start the browser's image drag and cancel the swipe.
        onDragStart={(e) => e.preventDefault()}
      >
        {slides.map((s, i) => (
          <div
            key={`${s.kind}-${i}`}
            className="media-gallery-slide"
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${count}${s.kind === "video" ? ", video" : ""}`}
            aria-hidden={i !== current}
            // React 18.3 knows `inert` as a boolean attribute but its types do not list it yet.
            {...((i !== current ? { inert: true } : {}) as object)}
            data-gallery-slide={i}
            data-kind={s.kind}
            data-current={i === current ? "" : undefined}
          >
            {s.kind === "photo" ? (
              // Eager, not lazy: the gallery shuffles to the next slide on its own, so it must already be there (and a lazy slide
              // stacked out of view never loads at all).
              <ItemPhoto src={s.src} title={count > 1 ? `${title}, photo ${i + 1}` : title} category={category} ratio={ratio} loading="eager" className="size-full" />
            ) : (
              <div className="media-gallery-video rounded-card bg-paper-3" data-video-state={video}>
                <video
                  ref={videoRef}
                  src={`${photoUrl(s.src)}#t=0.1`}
                  preload="metadata"
                  muted
                  playsInline
                  aria-label={`Video of ${title}`}
                  onPlay={() => setVideo("playing")}
                  onPause={() => setVideo((v) => (v === "ended" ? v : "paused"))}
                  onEnded={() => setVideo("ended")}
                  data-gallery-video-el=""
                />
                {video === "idle" && (
                  <button type="button" className="media-gallery-play" onClick={play} aria-label={`Play the video of ${title}`} data-gallery-play="">
                    <span aria-hidden className="media-gallery-play-glyph" />
                  </button>
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      {count > 1 && (
        <>
          <div className="media-gallery-controls">
            <button type="button" className="media-gallery-arrow" onClick={() => go(current - 1, true)} disabled={current === 0} aria-label="Previous photo" data-gallery-prev="">
              <Icon name="back" size="md" />
            </button>
            <span className="media-gallery-count type-body-lg tnum" aria-live={auto ? "off" : "polite"} data-gallery-count="">
              {current + 1} / {count}
            </span>
            <button type="button" className="media-gallery-arrow" onClick={() => go(current + 1, true)} disabled={current === count - 1} aria-label="Next photo" data-gallery-next="">
              <Icon name="next" size="md" />
            </button>
          </div>

          <div className="media-gallery-rail" ref={railRef} role="group" aria-label="Choose a photo" data-gallery-rail="">
            {slides.map((s, i) => (
              <button
                key={`t-${s.kind}-${i}`}
                type="button"
                className="media-gallery-thumb"
                onClick={() => go(i, true)}
                aria-label={s.kind === "video" ? "Show the video" : `Show photo ${i + 1}`}
                aria-current={i === current ? "true" : undefined}
                data-gallery-thumb={i}
                data-kind={s.kind}
              >
                {s.kind === "photo" ? (
                  <ItemPhoto src={s.src} title={`${title}, photo ${i + 1}`} category={category} ratio="thumb" hairline={false} loading="eager" />
                ) : (
                  <span className="media-gallery-thumb-video" aria-hidden>
                    <Icon name={categoryIcon(category)} size="sm" />
                    <span className="media-gallery-play-glyph media-gallery-play-glyph--small" />
                  </span>
                )}
              </button>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
