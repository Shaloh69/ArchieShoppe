// Ported from client/shop/components/skeleton/skeleton.tsx: the gated template item (loading/skeletons; CLAUDE.md §1 rule 2a).
// A subset: Bone, SkeletonGroup and TextSkeleton, unchanged; the grid and list skeletons need the shop's item card and are not
// used by admin's pages. Keep in step with the shop copy.
// Reference: design/references/loading/skeletons/
import type { CSSProperties, ReactNode } from "react";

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
