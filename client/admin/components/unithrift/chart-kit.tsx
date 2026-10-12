"use client";

/**
 * Shared chart primitives for the /analytics/* pages.
 *
 * Recharts is the one charting library in this project (CLAUDE.md §2). These wrappers
 * exist so three pages cannot drift apart on axis styling, grid weight, tooltip shape or
 * empty-state handling — the things that make a set of dashboards look like a set.
 *
 * Colour rules, validated with the dataviz checker rather than by eye (see the CHARTS
 * block in packages/design-system/theme.css):
 *
 *   - Nominal categories get ONE hue for every bar (`--color-viz-single`). The category is
 *     identified by its axis label; colouring each bar differently double-encodes bar
 *     length as hue and burns the only free channel on information already shown.
 *   - Magnitude gets one hue light->dark (`--color-viz-seq-*`). Never a rainbow.
 *   - Status colours are reserved for things that MEAN good/warning/bad, and always ship
 *     with a label rather than colour alone.
 *   - The categorical trio is only for 2-3 series that genuinely need identity.
 *
 * Chrome is deliberately recessive: hairline grid, no dashed rules, thin marks, ink-toned
 * text. The data should be the loudest thing on the page.
 */

import { ReactNode } from "react";
import { Spinner } from "@heroui/spinner";

export const CHART_INK = "var(--color-ink-muted)";
export const CHART_GRID = "var(--color-border-subtle)";
export const CHART_SINGLE = "var(--color-viz-single)";

/** Axis/grid props shared by every cartesian chart, so they cannot diverge. */
export const axisProps = {
  stroke: CHART_GRID,
  tick: { fill: CHART_INK, fontSize: 12 },
  tickLine: false,
  axisLine: { stroke: CHART_GRID },
} as const;

export const tooltipStyle = {
  background: "var(--color-surface)",
  border: "1px solid var(--color-border-subtle)",
  borderRadius: "var(--radius-md)",
  fontSize: 12,
  color: "var(--color-ink)",
  boxShadow: "var(--shadow-md)",
} as const;

export function ChartCard({
  title,
  hint,
  children,
  action,
}: {
  title: string;
  hint?: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <section className="min-w-0 rounded-xl border border-border-subtle bg-surface-bg-2 p-5">
      <div className="mb-4 flex items-start justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-text-1">{title}</h2>
          {hint && <p className="mt-0.5 text-xs leading-relaxed text-text-3">{hint}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

/**
 * A headline number. The dataviz guidance is explicit that when the story IS one number,
 * a stat tile beats a chart — a one-bar bar chart is an anti-pattern.
 *
 * `value` accepts null to mean "no data", which is distinct from zero. Every rate in the
 * analytics API is `number | null` for exactly this reason: "0% cancellations" on an empty
 * window is a lie, and this renders an em dash instead.
 */
export function StatTile({
  label,
  value,
  suffix = "",
  sub,
  tone = "normal",
}: {
  label: string;
  value: number | string | null;
  suffix?: string;
  sub?: string;
  tone?: "normal" | "good" | "warn" | "bad";
}) {
  const toneClass =
    tone === "good"
      ? "text-sage-800"
      : tone === "warn"
        ? "text-amber-800"
        : tone === "bad"
          ? "text-brick-800"
          : "text-text-1";

  return (
    <div className="min-w-0 rounded-xl border border-border-subtle bg-surface-bg-2 p-4">
      <p className="text-xs uppercase tracking-wide text-text-3">{label}</p>
      <p className={`font-display text-2xl font-semibold ${toneClass}`}>
        {value === null ? (
          <span className="text-text-3" title="No data in this window">
            —
          </span>
        ) : (
          <>
            {value}
            {suffix}
          </>
        )}
      </p>
      {sub && <p className="mt-0.5 text-[11px] text-text-3">{sub}</p>}
    </div>
  );
}

/** Shown in place of a chart when a window genuinely holds no rows. */
export function NoData({ children }: { children: ReactNode }) {
  return (
    <div className="flex h-48 items-center justify-center rounded-lg border border-dashed border-border-subtle text-sm text-text-3">
      {children}
    </div>
  );
}

export function AnalyticsHeader({
  title,
  description,
  days,
  onDaysChange,
  loading,
}: {
  title: string;
  description: string;
  days?: number;
  onDaysChange?: (d: number) => void;
  /** True while a BACKGROUND refetch (e.g. the day-range switching) is in flight — shows a small spinner next to the title rather than replacing the page, per the dataviz guidance that a refetch keeps the frame instead of flashing. */
  loading?: boolean;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <div className="flex items-center gap-2.5">
          <h1 className="font-display text-2xl font-semibold text-text-1">{title}</h1>
          {loading && <Spinner color="current" size="sm" />}
        </div>
        <p className="text-sm text-text-2">{description}</p>
      </div>

      {/* Filters live in one row above the charts, per the interaction guidance. */}
      {days !== undefined && onDaysChange && (
        <div className="flex items-center gap-1 rounded-full border border-border-subtle bg-surface-bg-2 p-1">
          {[7, 30, 90].map((d) => (
            <button
              key={d}
              className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                days === d
                  ? "bg-brand-primary-700 text-white"
                  : "text-text-2 hover:bg-surface-bg-3"
              }`}
              type="button"
              onClick={() => onDaysChange(d)}
            >
              {d}d
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * className for the content wrapper during a BACKGROUND refetch — dims and disables
 * interaction without unmounting (no skeleton, no layout jump, no flash), per the dataviz
 * interaction guidance: "while data reloads, charts hold their previous render at reduced
 * opacity." Only meaningful once there's a previous render to hold onto; the page's own
 * `loading && !data` branch still owns the TRUE first-load skeleton.
 */
export function refetchFrameClassName(isRefetching: boolean): string {
  return `space-y-5 transition-opacity duration-200 ${isRefetching ? "pointer-events-none opacity-60" : "opacity-100"}`;
}
