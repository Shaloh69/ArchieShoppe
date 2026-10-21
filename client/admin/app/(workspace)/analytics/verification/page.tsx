"use client";

/**
 * /analytics/verification — the CV pipeline dashboard. Phase 2 §2.1, ADMIN-METRICS.md §2.3.
 *
 * That document calls this one out as "worth building well — this is the page you'd
 * actually show someone evaluating the system", and it is the only page that reports on
 * UniThrift's actual differentiator: the hybrid verification pipeline decides refunds
 * automatically, and this is where you find out how well it does that.
 *
 * The score field is `confidence` (0-100), verified against the Python service's
 * VerificationResponse — not `overall_score`, which an earlier draft of the fixtures
 * invented. Reading the wrong key would have produced a page that worked perfectly against
 * dev data and showed nothing at all against the real service.
 */

import { useCallback, useEffect, useState } from "react";
import { Button } from "@heroui/button";
import { Skeleton } from "@heroui/skeleton";
import { LoadingStage } from "@unithrift/design-system/react";
import {
  Bar,
  BarChart,
  Cell,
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
import { reportsApi, type ApiVerificationReport } from "@/lib/api-client";

/**
 * The three decision bands from Analyzation.md §10. These are STATUS colours, not
 * categorical ones — the band literally means auto-deny / needs-a-human / auto-approve —
 * so using the reserved status palette here is correct rather than a misuse of it.
 * Every band is also labelled, so the colour is never the only signal.
 */
const BAND_COLOR: Record<string, string> = {
  "auto-deny": "var(--color-viz-bad)",
  "manual-review": "var(--color-viz-warn)",
  "auto-approve": "var(--color-viz-good)",
};

const BAND_LABEL: Record<string, string> = {
  "auto-deny": "Auto-denied (<60)",
  "manual-review": "Manual review (60–84)",
  "auto-approve": "Auto-approved (≥85)",
};

export default function VerificationAnalyticsPage() {
  const [days, setDays] = useState(30);
  const [data, setData] = useState<ApiVerificationReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await reportsApi.verification(days));
    } catch (err) {
      setData(null);
      setError(err instanceof Error ? err.message : "Could not load verification data.");
    } finally {
      setLoading(false);
    }
  }, [days]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  if (loading && !data) {
    return (
      <LoadingStage label="Loading verification analytics…">
        <div className="space-y-5">
          <Skeleton className="h-16 w-80 rounded-lg" />
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-24 rounded-xl" />
            ))}
          </div>
          <Skeleton className="h-80 rounded-xl" />
        </div>
      </LoadingStage>
    );
  }

  if (error || !data) {
    return (
      <div className="mx-auto max-w-md rounded-xl border border-border-subtle bg-surface-bg-2 px-6 py-10 text-center">
        <p className="font-semibold text-text-1">Couldn&apos;t load verification data</p>
        <p className="mt-1 text-sm text-text-2">{error}</p>
        <Button className="btn-cta mt-4" size="sm" onPress={() => fetchData()}>
          Retry
        </Button>
      </div>
    );
  }

  const { qualityGate, classification, adminOverride } = data;
  const scored = classification.scoredRefunds;

  const histogram = classification.histogram.map((b) => ({
    ...b,
    label: `${b.from}`,
  }));

  return (
    <div className={refetchFrameClassName(loading)}>
      <AnalyticsHeader
        days={days}
        description="How the hybrid CV pipeline is performing — quality gate, score distribution, and how often a human disagrees with it."
        loading={loading}
        title="Verification"
        onDaysChange={setDays}
      />

      {/* Headline numbers. The story of each is one figure, so it is a tile, not a chart. */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label="Decisions automated"
          sub={`${classification.bands.autoApprove + classification.bands.autoDeny} of ${scored} scored refunds`}
          suffix="%"
          tone="good"
          value={classification.automationRatePercent}
        />
        <StatTile
          label="Needed a human"
          sub="landed in the 60–84 band"
          value={classification.bands.manualReview}
          tone="warn"
        />
        <StatTile
          label="Quality-gate rejections"
          sub={`${qualityGate.failed} of ${qualityGate.placementCaptures} placement captures`}
          suffix="%"
          value={qualityGate.rejectionRatePercent}
        />
        <StatTile
          label="Approved on review"
          sub={`of ${adminOverride.approved + adminOverride.denied} resolved by an admin`}
          suffix="%"
          value={adminOverride.approvalRatePercent}
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.6fr_1fr] [&>*]:min-w-0">
        {/* ── Score distribution ─────────────────────────────────────────── */}
        <ChartCard
          hint="Each bar is a 5-point band of the pipeline's confidence score. Colour marks the decision the thresholds produce — it is not decoration."
          title="Confidence score distribution"
        >
          {scored === 0 ? (
            <NoData>No refunds were scored in this window.</NoData>
          ) : (
            <>
              <div className="h-64">
                <ResponsiveContainer height="100%" width="100%">
                  <BarChart data={histogram} margin={{ top: 4, right: 8, bottom: 4, left: -18 }}>
                    <CartesianGrid stroke={CHART_GRID} strokeOpacity={0.6} vertical={false} />
                    <XAxis dataKey="label" {...axisProps} interval={1} />
                    <YAxis allowDecimals={false} {...axisProps} />
                    <Tooltip
                      contentStyle={tooltipStyle}
                      cursor={{ fill: "var(--color-surface-sunk)", fillOpacity: 0.5 }}
                      formatter={(v: number) => [`${v} refund${v === 1 ? "" : "s"}`, "Count"]}
                      labelFormatter={(l) => `Score ${l}–${Number(l) + 5}`}
                    />
                    <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                      {histogram.map((b) => (
                        <Cell key={`${b.from}`} fill={BAND_COLOR[b.band]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* Legend is always present for >=2 series, and identity is never colour
                  alone — each swatch is labelled with its threshold. */}
              <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 border-t border-border-subtle pt-3">
                {(["auto-deny", "manual-review", "auto-approve"] as const).map((band) => (
                  <span key={band} className="flex items-center gap-2 text-xs text-text-2">
                    <span
                      aria-hidden="true"
                      className="h-2.5 w-2.5 rounded-sm"
                      style={{ background: BAND_COLOR[band] }}
                    />
                    {BAND_LABEL[band]}
                  </span>
                ))}
              </div>
            </>
          )}
        </ChartCard>

        {/* ── Admin override ─────────────────────────────────────────────── */}
        <ChartCard
          hint="Of the refunds the model was unsure about, how did a human actually decide? This is the calibration check on its uncertainty band."
          title="The manual-review band"
        >
          {adminOverride.pendingBandTotal === 0 ? (
            <NoData>Nothing landed in the review band.</NoData>
          ) : (
            <div className="space-y-3">
              {[
                { label: "Approved", n: adminOverride.approved, color: "var(--color-viz-good)" },
                { label: "Denied", n: adminOverride.denied, color: "var(--color-viz-bad)" },
                {
                  label: "Still open",
                  n: adminOverride.unresolved,
                  color: "var(--color-ink-soft)",
                },
              ].map((row) => {
                const pct = Math.round((row.n / adminOverride.pendingBandTotal) * 100);
                return (
                  <div key={row.label}>
                    <div className="flex items-baseline justify-between text-sm">
                      <span className="text-text-2">{row.label}</span>
                      <span className="font-semibold text-text-1">
                        {row.n}
                        <span className="ml-1 text-xs font-normal text-text-3">({pct}%)</span>
                      </span>
                    </div>
                    <div className="mt-1 h-2 overflow-hidden rounded-full bg-surface-bg-4">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${pct}%`, background: row.color }}
                      />
                    </div>
                  </div>
                );
              })}
              <p className="border-t border-border-subtle pt-3 text-xs leading-relaxed text-text-3">
                A band that resolves overwhelmingly one way is a sign the threshold is set
                too conservatively — those decisions could be automated.
              </p>
            </div>
          )}
        </ChartCard>
      </div>

      {/* ── Quality gate ─────────────────────────────────────────────────── */}
      <ChartCard
        hint="Captures rejected for blur or brightness before they ever reached scoring. A high rate points at the kiosk cameras or the lighting, not at the model."
        title="Why placements failed the quality gate"
      >
        {qualityGate.reasons.length === 0 ? (
          <NoData>No placement captures failed the quality gate in this window.</NoData>
        ) : (
          /*
           * Proportion rows, not a bar chart.
           *
           * There are only two quality-gate failure modes the pipeline can report, so this
           * chart would routinely have one or two bars — and "a one-bar bar chart" is an
           * explicit anti-pattern: the number IS the chart, and a plotting frame around it
           * adds axes, gridlines and whitespace without adding information. Rows carry the
           * same comparison in a fraction of the space and stay readable at any count.
           */
          <div className="space-y-3">
            {qualityGate.reasons.map((r) => {
              const share = qualityGate.failed > 0 ? Math.round((r.count / qualityGate.failed) * 100) : 0;
              return (
                <div key={r.reason}>
                  <div className="flex items-baseline justify-between text-sm">
                    <span className="capitalize text-text-2">{r.reason.replace(/_/g, " ")}</span>
                    <span className="font-semibold text-text-1">
                      {r.count}
                      <span className="ml-1 text-xs font-normal text-text-3">({share}%)</span>
                    </span>
                  </div>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-surface-bg-4">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${share}%`, background: "var(--color-viz-single)" }}
                    />
                  </div>
                </div>
              );
            })}
            <p className="border-t border-border-subtle pt-3 text-xs leading-relaxed text-text-3">
              {qualityGate.failed} of {qualityGate.placementCaptures} placement captures were
              rejected before scoring.
            </p>
          </div>
        )}
      </ChartCard>

    </div>
  );
}
