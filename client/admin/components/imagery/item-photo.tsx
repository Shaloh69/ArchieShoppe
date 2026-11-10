"use client";

// Admin port of the shop's template item (client/shop/components/imagery/item-photo.tsx): keep the two in step (CLAUDE.md §1 rule 2a, admin's new pages use the template).
// Reference: design/references/theming/imagery/
//
// An item's one photo in a fixed frame (M2 aspect ratios, ref-01): 3:4 for cards and the item
// page, 1:1 for thumbnails in rows. The frame is drawn on warm paper before the photo arrives and
// the photo fades in over it, so nothing shifts (Wolt BlurHash, ref-02). Most items have no photo
// at all (217 of 224 locally), so "none" is a first-class state: the category glyph and words, never
// a stock picture. A seller's photo is never filtered or graded; the hairline is an overlay.
import { useEffect, useRef, useState } from "react";

import { Icon } from "@/components/icon/icon";
import type { IconName } from "@/components/icon/map";

export type PhotoState = "loading" | "loaded" | "none" | "broken";
export type PhotoRatio = "item" | "thumb";
export type PhotoFit = "cover" | "contain";

const CATEGORY_ICON: Record<string, IconName> = {
  Clothing: "clothing",
  Shoes: "shoes",
  Tech: "gadgets",
  Accessories: "bags",
};

/** The glyph that stands in for an item's category; anything unknown is a price tag. */
export function categoryIcon(category?: string | null): IconName {
  return (category && CATEGORY_ICON[category]) || "sell";
}

/**
 * Photos always load same-origin: a relative /media/... goes through this app's own /media rewrite
 * (next.config.js), in dev as in production. Not assetUrl(): in dev that points at the API's origin,
 * and the API sends Cross-Origin-Resource-Policy: same-origin, so the browser blocks the image.
 * An absolute URL (the dormant Supabase driver) is used as given.
 */
export function photoUrl(src: string): string {
  return src;
}

const RATIO: Record<PhotoRatio, string> = { item: "aspect-item", thumb: "aspect-thumb" };
const RADIUS: Record<PhotoRatio, string> = { item: "rounded-card", thumb: "rounded-control" };
const CAPTION: Record<"none" | "broken", string> = { none: "No photo yet", broken: "Photo unavailable" };

export interface ItemPhotoProps {
  /** Item.imageUrl as the API returns it (relative /media/... or absolute); null when there is none. */
  src?: string | null;
  /** The item's title: the photo's alt text and the plate's name. */
  title: string;
  category?: string | null;
  ratio?: PhotoRatio;
  fit?: PhotoFit;
  /** The 1px inset edge; on by default. */
  hairline?: boolean;
  /** lazy in lists; eager for the photo above the fold. */
  loading?: "lazy" | "eager";
  className?: string;
}

export interface ItemPhotoFrameProps extends ItemPhotoProps {
  state: PhotoState;
  imgRef?: React.Ref<HTMLImageElement>;
  onLoad?: () => void;
  onError?: () => void;
}

/** The frame in a given state. ItemPhoto below drives the state from the real image. */
export function ItemPhotoFrame({
  state,
  src,
  title,
  category,
  ratio = "item",
  fit = "cover",
  hairline = true,
  loading = "lazy",
  className = "",
  imgRef,
  onLoad,
  onError,
}: ItemPhotoFrameProps) {
  const plate = state === "none" || state === "broken";
  const showImg = !!src && (state === "loading" || state === "loaded");
  return (
    <div
      className={`relative overflow-hidden bg-paper-3 ${RATIO[ratio]} ${RADIUS[ratio]} ${hairline && state === "loaded" ? "photo-hairline" : ""} ${className}`}
      data-photo-state={state}
      data-ratio={ratio}
      data-fit={fit}
      aria-busy={state === "loading" ? true : undefined}
      {...(plate ? { role: "img", "aria-label": `${title}, ${CAPTION[state].toLowerCase()}` } : {})}
    >
      {showImg && (
        // A plain <img>: photos come from /media through the app's own proxy, any size and shape.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          ref={imgRef}
          src={photoUrl(src!)}
          alt={title}
          loading={loading}
          decoding="async"
          onLoad={onLoad}
          onError={onError}
          data-loaded={state === "loaded"}
          className={`photo-img absolute inset-0 size-full ${fit === "cover" ? "object-cover" : "object-contain"}`}
        />
      )}
      {plate && (
        <div aria-hidden className="absolute inset-0 flex flex-col items-center justify-center gap-sp-2 p-sp-2 text-paper-11">
          {ratio === "thumb" ? (
            <Icon name={categoryIcon(category)} size="md" />
          ) : (
            <>
              <Icon name={categoryIcon(category)} size="xl" />
              <span className="type-caption text-center" data-photo-caption>
                {CAPTION[state]}
              </span>
            </>
          )}
        </div>
      )}
    </div>
  );
}

/** An item's photo: loading until the image loads or fails, "none" when the item has no photo. */
export function ItemPhoto(props: ItemPhotoProps) {
  const { src } = props;
  const [state, setState] = useState<PhotoState>(src ? "loading" : "none");
  const img = useRef<HTMLImageElement>(null);

  useEffect(() => {
    if (!src) return setState("none");
    setState("loading");
    // A cached image can finish before hydration attaches onLoad; read it directly.
    const el = img.current;
    if (el?.complete) setState(el.naturalWidth > 0 ? "loaded" : "broken");
  }, [src]);

  return (
    <ItemPhotoFrame
      {...props}
      state={state}
      imgRef={img}
      onLoad={() => setState("loaded")}
      onError={() => setState("broken")}
    />
  );
}
