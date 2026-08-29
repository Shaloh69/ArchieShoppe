"use client";

import { ReactNode } from "react";
import clsx from "clsx";

/**
 * Horizontal scroll container for wide tables.
 *
 * Previously wrapped HeroUI's <ScrollShadow>. That component applies the className it is
 * given to an inner element, so `overflow-x-auto` never landed on the box that needed to
 * scroll — the tables (which carry their own `min-w-[620px]`) simply overflowed their grid
 * track and ran off the right edge of the page instead. Measured with
 * `npm run find-overflow`: only <table> descendants overflowed, with no overflowing
 * container above them, which is the signature of a scroll container that is not scrolling.
 *
 * A plain div does the job predictably:
 *   - `min-w-0` so it can shrink below its content width inside a grid or flex parent,
 *     where `min-width` otherwise defaults to `auto` and refuses to.
 *   - `overflow-x-auto` on that same box, so the table scrolls inside it.
 *
 * This is also what FOLDER-STRUCTURE.md requires of every artifact-style wide element:
 * wide content scrolls in its own container, and the page body never scrolls sideways.
 */
export function ResponsiveTable({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={clsx("w-full min-w-0 max-w-full overflow-x-auto pb-1", className)}>
      {children}
    </div>
  );
}
