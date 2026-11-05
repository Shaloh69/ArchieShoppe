"use client";

// Reference: design/references/motion/list-entrance/
//
// Items come in one after another in reading order, each a short fade with a small rise (ref-01), quicker than a
// showcase: 220 ms each, 45 ms apart, the first 8 staggered and the rest with the 8th. Switching the layout (tile ↔
// row) re-enters every item from the first (ref-02); a filter or "show more" animates only the items that are new;
// an item already on screen never animates again. Nothing moves under reduced motion. Styles in stagger.css.

import { useRef, type CSSProperties, type ReactNode } from "react";

import "./stagger.css";

export const STAGGER_STEP_MS = 45;
export const STAGGER_CAP = 8;

export interface StaggerProps<T> {
  items: T[];
  getKey: (item: T) => string;
  render: (item: T, index: number) => ReactNode;
  /** Changing it (tile ↔ row) re-enters every item from the first. */
  layoutKey?: string;
  className?: string;
  /** "ul" for lists, "div" for grids. */
  as?: "div" | "ul";
  [data: `data-${string}`]: string | undefined;
}

export function Stagger<T>({ items, getKey, render, layoutKey = "", className = "", as = "div", ...data }: StaggerProps<T>) {
  // key → its position in the batch it arrived with, kept for good so a re-render never restarts it
  const order = useRef<{ layout: string; map: Map<string, number> }>({ layout: layoutKey, map: new Map() });
  if (order.current.layout !== layoutKey) order.current = { layout: layoutKey, map: new Map() };
  const map = order.current.map;
  let fresh = 0;
  for (const item of items) {
    const k = getKey(item);
    if (!map.has(k)) map.set(k, Math.min(fresh++, STAGGER_CAP - 1));
  }

  const Tag = as;
  const ItemTag = as === "ul" ? "li" : "div";
  return (
    <Tag key={layoutKey} {...data} className={`stagger ${className}`} data-stagger={layoutKey || "list"}>
      {items.map((item, i) => {
        const k = getKey(item);
        const slot = map.get(k) ?? 0;
        return (
          <ItemTag key={k} className="stagger-item" data-stagger-item={k} data-stagger-slot={slot} style={{ "--le-delay": `${slot * STAGGER_STEP_MS}ms` } as CSSProperties}>
            {render(item, i)}
          </ItemTag>
        );
      })}
    </Tag>
  );
}
