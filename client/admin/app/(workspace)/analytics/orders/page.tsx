"use client";

/**
 * /analytics/orders — funnel, hold timing, time-to-sale and the hour/day heatmap.
 * Phase 2 §2.1, ADMIN-METRICS.md §2.2.
 *
 * OrderStatus has SIX values, not the three §2.2 assumed (HELD, COMPLETED,
 * REFUND_REQUESTED, REFUNDED, PARTIAL_REFUND, CANCELLED) — corrected in the Phase 0 audit.
 *
 * The heatmap matters more here than it would on a software product: this is a physical
 * business with one kiosk, so "when do people actually turn up" decides when maintenance
 * can safely happen and whether the fleet is sized right for the peak rather than the mean.
 */

import { useCallback, useEffect, useState } from "react";
import { Button } from "@heroui/button";
import { Skeleton } from "@heroui/skeleton";
import { LoadingStage } from "@unithrift/design-system/react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import {
  AnalyticsHeader,
  ChartCard,
  NoData,
  StatTile,
  axisProps,
  tooltipStyle,
  CHART_GRID,
  refetchFrameClassName,
} from "@/components/unithrift/chart-kit";
import { reportsApi, type ApiOrdersFunnelReport } from "@/lib/api-client";

const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** Sequential ramp — one hue, light to dark. Never a rainbow for magnitude. */
const SEQ_STEPS = [
  "var(--color-viz-seq-1)",
  "var(--color-viz-seq-2)",
  "var(--color-viz-seq-3)",
  "var(--color-viz-seq-4)",
  "var(--color-viz-seq-5)",
];

function heatColor(value: number, max: number): string {
  if (value === 0) return "var(--color-surface-sunk)";
  // Five bins. Past about seven classes adjacent steps blur together.
  const idx = Math.min(Math.ceil((value / max) * SEQ_STEPS.length) - 1, SEQ_STEPS.length - 1);
  return SEQ_STEPS[Math.max(idx, 0)];
}

export default function OrdersAnalyticsPage() {
  const [days, setDays] = useState(30);
  const [data, setData] = useState<ApiOrdersFunnelReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await reportsApi.ordersFunnel(days));
    } catch (err) {
      setData(null);
      setError(err instanceof Error ? err.message : "Could not load order data.");
    } finally {
      setLoading(false);
    }
  }, [days]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  if (loading && !data) {
    return (
      <LoadingStage label="Loading order analytics…">
        <div className="space-y-5">
          <Skeleton className="h-16 w-80 rounded-lg" />
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-24 rounded-xl" />
            ))}
          </div>
          <Skeleton className="h-72 rounded-xl" />
        </div>
      </LoadingStage>
    );
  }

  if (error || !data) {
    return (
      <div className="mx-auto max-w-md rounded-xl border border-border-subtle bg-surface-bg-2 px-6 py-10 text-center">
        <p className="font-semibold text-text-1">Couldn&apos;t load order data</p>
        <p className="mt-1 text-sm text-text-2">{error}</p>
        <Button className="btn-cta mt-4" size="sm" onPress={() => fetchData()}>
          Retry
        </Button>
      </div>
    );
  }

  const { totals, byStatus, holdTiming, timeToSaleByCategory, heatmap } = data;
  const heatMax = Math.max(1, ...heatmap.flat());
  const heatTotal = heatmap.flat().reduce((a, b) => a + b, 0);

  return (
    <div className={refetchFrameClassName(loading)}>
      <AnalyticsHeader
        days={days}
        description="Where orders end up, how long holds actually run, and when people turn up at the kiosk."
        loading={loading}
        title="Orders"
        onDaysChange={setDays}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label="Orders" sub={`in the last ${days} days`} value={totals.orders} />
        <StatTile
          label="Completed"
          sub={`${totals.completed} of ${totals.orders}`}
          suffix="%"
          tone="good"
          value={totals.completionRate}
        />
        <StatTile
          label="Cancelled"
          sub="a health signal the older reports never surfaced"
          suffix="%"
          tone={totals.cancellationRate !== null && totals.cancellationRate > 15 ? "warn" : "normal"}
          value={totals.cancellationRate}
        />
        <StatTile
          label="Refunded"
          sub="includes partial refunds"
          suffix="%"
          value={totals.refundRate}
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-2 [&>*]:min-w-0">
        {/* ── Status distribution ────────────────────────────────────────── */}
        <ChartCard
          hint="All six OrderStatus values. One hue: each status is named on its own axis, so colouring them differently would add nothing."
          title="Where orders end up"
        >
          {byStatus.length === 0 ? (
            <NoData>No orders in this window.</NoData>
          ) : (
            <div className="h-64">
              <ResponsiveContainer height="100%" width="100%">
                <BarChart
                  data={byStatus.map((r) => ({ ...r, status: r.status.replace(/_/g, " ") }))}
                  layout="vertical"
                  margin={{ top: 4, right: 24, bottom: 4, left: 8 }}
                >
                  <CartesianGrid horizontal={false} stroke={CHART_GRID} strokeOpacity={0.6} />
                  <XAxis allowDecimals={false} type="number" {...axisProps} />
                  <YAxis dataKey="status" type="category" width={130} {...axisProps} />
                  <Tooltip
                    contentStyle={tooltipStyle}
                    cursor={{ fill: "var(--color-surface-sunk)", fillOpacity: 0.5 }}
                    formatter={(v: number) => [`${v}`, "Orders"]}
                  />
                  <Bar
                    barSize={16}
                    dataKey="count"
                    fill="var(--color-viz-single)"
                    radius={[0, 4, 4, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </ChartCard>

        {/* ── Hold timing ────────────────────────────────────────────────── */}
        <ChartCard
          hint="Measured from the order_events completion row, not order.updatedAt — any later write would move that and quietly corrupt the number."
          title="Is the auto-release cron keeping up?"
        >
          {holdTiming.sampleSize === 0 ? (
            <NoData>No holds completed in this window.</NoData>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs uppercase tracking-wide text-text-3">Policy</p>
                  <p className="font-display text-2xl font-semibold text-text-1">
                    {holdTiming.policyHours}h
                  </p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wide text-text-3">Median observed</p>
                  <p className="font-display text-2xl font-semibold text-text-1">
                    {holdTiming.medianObservedHours}h
                  </p>
                </div>
              </div>

              <div
                className={`rounded-lg border px-4 py-3 text-sm ${
                  holdTiming.overPolicyCount === 0
                    ? "border-sage-200 bg-sage-100 text-sage-800"
                    : "border-amber-200 bg-amber-100 text-amber-800"
                }`}
              >
                {holdTiming.overPolicyCount === 0 ? (
                  <>
                    All {holdTiming.sampleSize} holds released within an hour of policy. The
                    cron is firing on schedule.
                  </>
                ) : (
                  <>
                    {holdTiming.overPolicyCount} of {holdTiming.sampleSize} holds ran more than
                    an hour past the {holdTiming.policyHours}h policy — the release cron may be
                    lagging.
                  </>
                )}
              </div>

              <p className="text-xs leading-relaxed text-text-3">
                The cron runs every five minutes, so a healthy release lands minutes late, not
                hours. Anything past 25h is worth investigating.
              </p>
            </div>
          )}
        </ChartCard>
      </div>

      {/* ── Hour/day heatmap ─────────────────────────────────────────────── */}
      <ChartCard
        hint="When orders are actually placed, UTC. One hue, light to dark — intensity is magnitude, not identity."
        title="When orders happen"
      >
        {heatTotal === 0 ? (
          <NoData>No orders to plot in this window.</NoData>
        ) : (
          <div className="overflow-x-auto">
            <div className="min-w-[640px]">
              {/* Hour ruler. Every third hour is labelled; labelling all 24 collides. */}
              <div className="mb-1 flex gap-[2px] pl-10">
                {Array.from({ length: 24 }).map((_, h) => (
                  <div
                    key={h}
                    className="flex-1 text-center text-[9px] text-text-3"
                    style={{ visibility: h % 3 === 0 ? "visible" : "hidden" }}
                  >
                    {h}
                  </div>
                ))}
              </div>

              {heatmap.map((row, d) => (
                <div key={d} className="mb-[2px] flex items-center gap-[2px]">
                  <div className="w-10 pr-2 text-right text-[10px] text-text-3">
                    {DAY_LABELS[d]}
                  </div>
                  {row.map((count, h) => (
                    <div
                      key={h}
                      className="h-5 flex-1 rounded-[3px] transition-colors"
                      style={{ background: heatColor(count, heatMax) }}
                      title={`${DAY_LABELS[d]} ${String(h).padStart(2, "0")}:00 — ${count} order${count === 1 ? "" : "s"}`}
                    />
                  ))}
                </div>
              ))}

              {/* Scale legend. A sequential encoding is unreadable without one. */}
              <div className="mt-3 flex items-center justify-end gap-2 text-[10px] text-text-3">
                <span>0</span>
                <div className="h-3 w-4 rounded-[3px] bg-surface-bg-4" />
                {/* Only as many steps as the data can actually distinguish. A five-step
                    scale over a 0-1 range advertises granularity that is not there. */}
                {SEQ_STEPS.slice(0, Math.max(1, Math.min(SEQ_STEPS.length, heatMax))).map((c) => (
                  <div key={c} className="h-3 w-4 rounded-[3px]" style={{ background: c }} />
                ))}
                <span>{heatMax}</span>
              </div>
            </div>
          </div>
        )}
      </ChartCard>

      {/* ── Time to sale ─────────────────────────────────────────────────── */}
      <ChartCard
        hint="Median hours from listing to sale. Tells a seller which categories actually move — and tells you which ones tie up a locker."
        title="How fast each category sells"
      >
        {timeToSaleByCategory.length === 0 ? (
          <NoData>No completed sales in this window.</NoData>
        ) : (
          <div className="h-56">
            <ResponsiveContainer height="100%" width="100%">
              <BarChart
                data={timeToSaleByCategory.map((c) => ({ ...c, hours: c.medianHours ?? 0 }))}
                layout="vertical"
                margin={{ top: 4, right: 40, bottom: 4, left: 8 }}
              >
                <CartesianGrid horizontal={false} stroke={CHART_GRID} strokeOpacity={0.6} />
                <XAxis type="number" unit="h" {...axisProps} />
                <YAxis dataKey="category" type="category" width={110} {...axisProps} />
                <Tooltip
                  contentStyle={tooltipStyle}
                  cursor={{ fill: "var(--color-surface-sunk)", fillOpacity: 0.5 }}
                  formatter={(v: number, _n, p) => [
                    `${v}h median · ${p.payload.sales} sale${p.payload.sales === 1 ? "" : "s"}`,
                    "Time to sale",
                  ]}
                />
                <Bar
                  barSize={16}
                  dataKey="hours"
                  fill="var(--color-viz-single)"
                  radius={[0, 4, 4, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </ChartCard>
    </div>
  );
}
