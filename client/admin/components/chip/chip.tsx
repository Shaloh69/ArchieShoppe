// Ported unchanged from client/shop/components/chip/chip.tsx: the gated template item (owner 2026-11-04, one overall template;
// CLAUDE.md §1 rule 2a). Admin's NEW pages build on it; keep in step with the shop copy.
"use client";

// Reference: design/references/elements/chip-badge/
//
// Filter chips and count badges. A chip is a real button with aria-pressed: a short label in a
// pill outline, in a row named by a plain label above it (M3, ref-01); pressed is ink with a
// check in place of its icon, so the change is a shape too, not colour alone (ref-01, ref-02);
// several can be pressed at once (ref-02). A row can scroll sideways with the last chip cut by
// the edge, and an applied filter is a chip with a × that removes it (ref-03). A count sits
// after a label, never over it (ref-05), or on an icon's corner, capped at 99+ (ref-04); badges
// are full pills in tabular figures, ink by default (shadcn, ref-06), never red (critical means
// errors in this palette). Styles in chip.css.
import { forwardRef, useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from "react";

import { Icon } from "@/components/icon/icon";
import type { IconName } from "@/components/icon/map";

import "./chip.css";

// ── Group ─────────────────────────────────────────────────────────────────────

export interface ChipGroupProps {
  /** The row's visible label: "Category", "Condition". It names the group. */
  label: ReactNode;
  /** wrap: as many rows as it takes. scroll: one row that scrolls sideways (a phone's filters). */
  layout?: "wrap" | "scroll";
  className?: string;
  children: ReactNode;
  [data: `data-${string}`]: string | undefined;
}

export function ChipGroup({ label, layout = "wrap", className = "", children, ...data }: ChipGroupProps) {
  const id = useId();
  return (
    <div {...data} role="group" aria-labelledby={id} className={`min-w-0 ${className}`}>
      <p id={id} className="type-body-sm mb-sp-2 font-semibold text-paper-12">
        {label}
      </p>
      <div className="chip-row" data-layout={layout}>
        {children}
      </div>
    </div>
  );
}

// ── Chip ──────────────────────────────────────────────────────────────────────

export interface ChipProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "type" | "aria-pressed"> {
  pressed?: boolean;
  /** How many results it would show; drawn after the label (0 is shown: it is the answer). */
  count?: number;
  /** A leading icon from the meaning map; the check takes its place when pressed. */
  icon?: IconName;
  [data: `data-${string}`]: string | undefined;
}

export const Chip = forwardRef<HTMLButtonElement, ChipProps>(function Chip(
  { pressed = false, count, icon, className = "", children, ...rest },
  ref,
) {
  return (
    <button {...rest} ref={ref} type="button" aria-pressed={pressed} className={`chip ${className}`}>
      {pressed ? (
        <span aria-hidden className="chip-lead">
          <span className="chip-check" data-chip-check="" />
        </span>
      ) : (
        icon && (
          <span aria-hidden className="chip-lead">
            <Icon name={icon} size="xs" />
          </span>
        )
      )}
      <span>{children}</span>
      {count !== undefined && <span className="chip-count">{count}</span>}
    </button>
  );
});

export interface RemoveChipProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "type" | "children"> {
  /** The applied filter's label: "Shoes". The button is named "Remove filter: Shoes". */
  label: string;
  [data: `data-${string}`]: string | undefined;
}

/** An applied filter: the whole chip is one button that removes it (ref-03). */
export const RemoveChip = forwardRef<HTMLButtonElement, RemoveChipProps>(function RemoveChip({ label, className = "", ...rest }, ref) {
  return (
    <button {...rest} ref={ref} type="button" data-applied="" className={`chip ${className}`}>
      <span className="sr-only">Remove filter: </span>
      <span>{label}</span>
      <span aria-hidden className="chip-end">
        <Icon name="close" size="xs" />
      </span>
    </button>
  );
});

// ── Count badge ───────────────────────────────────────────────────────────────

export interface CountBadgeProps {
  count: number;
  /** Above it, the badge shows "<max>+" (screen readers still hear the real count). */
  max?: number;
  /** ink: a count. tag: how many are new (the palette's job for marigold). outline: quiet. */
  tone?: "ink" | "tag" | "outline";
  /** What a screen reader hears instead of the number: "3 saved items". */
  srLabel?: string;
  /** Draw "0" rather than nothing. */
  showZero?: boolean;
  className?: string;
  [data: `data-${string}`]: string | undefined;
}

export function CountBadge({ count, max = 99, tone = "ink", srLabel, showZero, className = "", ...data }: CountBadgeProps) {
  // Pop only when the number changes after it first appeared, never on load.
  const previous = useRef(count);
  const [pops, setPops] = useState(0);
  useEffect(() => {
    if (previous.current !== count) setPops((p) => p + 1);
    previous.current = count;
  }, [count]);

  if (count <= 0 && !showZero) return null;
  const shown = count > max ? `${max}+` : String(count);

  return (
    // A new key replays the pop: the span is remounted only when the count changed.
    <span key={pops} {...data} data-tone={tone} data-pop={pops > 0 ? "" : undefined} data-count={count} className={`count-badge ${className}`}>
      <span aria-hidden>{shown}</span>
      <span className="sr-only">{srLabel ?? String(count)}</span>
    </span>
  );
}

export interface IconCountProps extends Omit<CountBadgeProps, "className"> {
  icon: IconName;
  className?: string;
}

/** An icon with its count on the corner (ref-04). The icon itself is decorative. */
export function IconCount({ icon, className = "", ...badge }: IconCountProps) {
  return (
    <span className={`icon-count ${className}`}>
      <Icon name={icon} size="md" />
      <CountBadge {...badge} />
    </span>
  );
}
