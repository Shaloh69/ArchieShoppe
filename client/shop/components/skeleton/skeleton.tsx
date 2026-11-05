"use client";

// Reference: design/references/loading/skeletons/
//
// The shop's shared skeleton pieces. A skeleton is the layout the content will have (ref-01): the grid is drawn from the
// gated ItemCardSkeleton, rows at the row's own height, so the content lands where the eye already is. Only the data is
// skeletoned; the page's heading, filters and actions are real (ref-02, progressive loading). Bones are quiet bars of
// varied width on paper (ref-03). One shimmer per group, in sync across its bones; none under reduced motion.
// Styles in skeleton.css.

import type { CSSProperties, ReactNode } from "react";

import { ItemCardSkeleton, type CardLayout } from "@/components/item-card/item-card";

import "./skeleton.css";

export type BoneShape = "line" | "block" | "circle" | "photo-item" | "photo-thumb";

export interface BoneProps {
  shape?: BoneShape;
  /** CSS width, e.g. "60%" or "4rem". */
  w?: string;
  /** CSS height for line/block. */
  h?: string;
  className?: string;
}

export function Bone({ shape = "line", w, h, className = "" }: BoneProps) {
  const style: CSSProperties = {};
  if (w) style.width = w;
  if (h) style.height = h;
  return <span className={`bone ${className}`} data-bone={shape} style={style} aria-hidden />;
}

export interface SkeletonGroupProps {
  /** Said to screen readers: "Loading items". */
  label: string;
  children: ReactNode;
  className?: string;
  [data: `data-${string}`]: string | undefined;
}

/** The data region while it loads: status, busy, one shimmer for every bone inside. */
export function SkeletonGroup({ label, children, className = "", ...data }: SkeletonGroupProps) {
  return (
    <div {...data} className={`skeleton-group ${className}`} role="status" aria-busy="true" aria-label={label}>
      {children}
    </div>
  );
}

const WIDTHS = ["92%", "60%", "36%", "78%", "48%"];

/** The browse grid: the gated card's own skeleton, so each card lands in its box. */
export function GridSkeleton({ count = 8, layout = "tile" }: { count?: number; layout?: CardLayout }) {
  return (
    <div className={layout === "tile" ? "skeleton-grid" : "flex flex-col gap-sp-3"} data-skeleton-grid={count}>
      {Array.from({ length: count }, (_, i) => (
        <ItemCardSkeleton key={i} layout={layout} />
      ))}
    </div>
  );
}

/** Orders, history, wallet activity, listings: a thumb, two lines, an amount. */
export function ListSkeleton({ rows = 5, thumb = "photo-thumb" }: { rows?: number; thumb?: "photo-thumb" | "circle" | "none" }) {
  return (
    <ul className="skeleton-list" data-skeleton-list={rows}>
      {Array.from({ length: rows }, (_, i) => (
        <li key={i} className="skeleton-row">
          {thumb !== "none" && <Bone shape={thumb} />}
          <span className="skeleton-row-text">
            <Bone w={WIDTHS[i % WIDTHS.length]} />
            <Bone w="40%" h="0.75rem" />
          </span>
          <Bone w="4.5rem" />
        </li>
      ))}
    </ul>
  );
}

/** An item page: photo, title, price, actions. */
export function DetailSkeleton() {
  return (
    <div className="skeleton-detail" data-skeleton-detail="">
      <Bone shape="photo-item" />
      <div className="skeleton-detail-text">
        <Bone w="80%" h="1.5rem" />
        <Bone w="50%" h="1.5rem" />
        <Bone w="30%" h="2rem" className="mt-sp-3" />
        <Bone w="100%" h="0.75rem" className="mt-sp-4" />
        <Bone w="92%" h="0.75rem" />
        <Bone w="64%" h="0.75rem" />
        <span className="skeleton-detail-actions">
          <Bone shape="block" w="100%" h="3rem" />
          <Bone shape="block" w="3rem" h="3rem" />
        </span>
      </div>
    </div>
  );
}

/** A paragraph. */
export function TextSkeleton({ lines = 3 }: { lines?: number }) {
  return (
    <span className="skeleton-text" data-skeleton-text={lines}>
      {Array.from({ length: lines }, (_, i) => (
        <Bone key={i} w={i === lines - 1 ? "48%" : WIDTHS[i % 2 === 0 ? 0 : 3]} />
      ))}
    </span>
  );
}
