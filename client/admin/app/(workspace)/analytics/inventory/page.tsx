"use client";

/**
 * /analytics/inventory — catalogue health, aging stock, plan mix. Phase 2 §2.1,
 * ADMIN-METRICS.md §2.4.
 *
 * The framing that matters here: with only six physical slots, a stale listing is not
 * merely clutter the way it would be on a normal marketplace — it is a locker that cannot
 * be rented to anyone else. Aging inventory and expiring subscriptions are therefore
 * OPERATIONAL WORKLISTS, not statistics, and they are presented as things to act on rather
 * than as charts to admire.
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
} from "@/components/unithrift/chart-kit";
import { peso } from "@/lib/unithrift-format";
import { reportsApi, type ApiInventoryReport } from "@/lib/api-client";

export default function InventoryAnalyticsPage() {
  const [data, setData] = useState<ApiInventoryReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await reportsApi.inventory());
    } catch (err) {
      setData(null);
      setError(err instanceof Error ? err.message : "Could not load inventory data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  if (loading) {
    return (
      <LoadingStage label="Loading inventory analytics…">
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
        <p className="font-semibold text-text-1">Couldn&apos;t load inventory data</p>
        <p className="mt-1 text-sm text-text-2">{error}</p>
        <Button className="btn-cta mt-4" size="sm" onPress={() => fetchData()}>
          Retry
        </Button>
      </div>
    );
  }

  const { totals, byCategory, byCondition, planMix, aging, expiringSoon } = data;
  const catalogueValue = byCategory.reduce((s, c) => s + c.totalValue, 0);

  return (
    <div className="space-y-5">
      <AnalyticsHeader
        description="What is in the catalogue, what is going stale, and which locker rentals are about to lapse."
        title="Inventory"
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label="Listings, all time" value={totals.items} />
        <StatTile
          label="Active now"
          sub="capped at six by the physical fleet"
          value={totals.active}
        />
        <StatTile
          label="Aging"
          sub={`unsold past ${aging.thresholdDays} days`}
          tone={aging.count > 0 ? "warn" : "normal"}
          value={aging.count}
        />
        <StatTile
          label="Rentals expiring"
          sub={`within ${expiringSoon.withinDays} days`}
          tone={expiringSoon.count > 0 ? "warn" : "normal"}
          value={expiringSoon.count}
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-2 [&>*]:min-w-0">
        {/* ── Category breakdown ─────────────────────────────────────────── */}
        <ChartCard
          hint={`One hue: the category is named on its own axis. ${peso(catalogueValue)} of listings across the catalogue.`}
          title="Listings by category"
        >
          {byCategory.length === 0 ? (
            <NoData>Nothing listed yet.</NoData>
          ) : (
            <div className="h-60">
              <ResponsiveContainer height="100%" width="100%">
                <BarChart
                  data={byCategory}
                  layout="vertical"
                  margin={{ top: 4, right: 32, bottom: 4, left: 8 }}
                >
                  <CartesianGrid horizontal={false} stroke={CHART_GRID} strokeOpacity={0.6} />
                  <XAxis allowDecimals={false} type="number" {...axisProps} />
                  <YAxis dataKey="category" type="category" width={110} {...axisProps} />
                  <Tooltip
                    contentStyle={tooltipStyle}
                    cursor={{ fill: "var(--color-surface-sunk)", fillOpacity: 0.5 }}
                    formatter={(v: number, _n, p) => [
                      `${v} listings · ${peso(p.payload.averagePrice)} average`,
                      "Category",
                    ]}
                  />
                  <Bar
                    barSize={18}
                    dataKey="count"
                    fill="var(--color-viz-single)"
                    radius={[0, 4, 4, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </ChartCard>

        {/* ── Condition + plan mix ───────────────────────────────────────── */}
        <ChartCard
          hint="All five plans appear even at zero — an unused plan should read as unused, not vanish."
          title="Condition and plan mix"
        >
          <div className="space-y-5">
            <div>
              <p className="mb-2 text-xs uppercase tracking-wide text-text-3">Condition</p>
              <div className="space-y-2">
                {byCondition.map((c) => {
                  const share = totals.items > 0 ? Math.round((c.count / totals.items) * 100) : 0;
                  return (
                    <div key={c.condition}>
                      <div className="flex items-baseline justify-between text-sm">
                        <span className="text-text-2">{c.condition}</span>
                        <span className="font-semibold text-text-1">
                          {c.count}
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
              </div>
            </div>

            <div className="border-t border-border-subtle pt-4">
              <p className="mb-2 text-xs uppercase tracking-wide text-text-3">
                Subscription plans chosen
              </p>
              <div className="space-y-1.5">
                {planMix.map((p) => (
                  <div key={p.planKey} className="flex items-baseline justify-between text-sm">
                    <span className={p.count === 0 ? "text-text-3" : "text-text-2"}>{p.name}</span>
                    <span className="tabular-nums">
                      <span
                        className={
                          p.count === 0 ? "text-text-3" : "font-semibold text-text-1"
                        }
                      >
                        {p.count}
                      </span>
                      <span className="ml-2 text-xs text-text-3">{peso(p.revenue)}</span>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </ChartCard>
      </div>

      {/* ── Worklists ────────────────────────────────────────────────────── */}
      <div className="grid gap-4 xl:grid-cols-2 [&>*]:min-w-0">
        <ChartCard
          hint="With six slots, a stale listing is a locker nobody else can rent — this is a worklist, not a statistic."
          title={`Aging listings (${aging.count})`}
        >
          {aging.items.length === 0 ? (
            <NoData>Nothing has been sitting longer than {aging.thresholdDays} days.</NoData>
          ) : (
            <ul className="divide-y divide-border-subtle">
              {aging.items.slice(0, 8).map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-4 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-text-1">{item.title}</p>
                    <p className="text-xs text-text-3">
                      {item.category}
                      {item.slotId && ` · ${item.slotId}`}
                      {item.seller && ` · ${item.seller}`}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                    {item.ageDays}d
                  </span>
                </li>
              ))}
            </ul>
          )}
        </ChartCard>

        <ChartCard
          hint="Reclaim the slot or nudge the seller before the rental lapses."
          title={`Rentals expiring soon (${expiringSoon.count})`}
        >
          {expiringSoon.items.length === 0 ? (
            <NoData>No rentals lapse in the next {expiringSoon.withinDays} days.</NoData>
          ) : (
            <ul className="divide-y divide-border-subtle">
              {expiringSoon.items.slice(0, 8).map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-4 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-text-1">{item.title}</p>
                    <p className="text-xs text-text-3">
                      {item.slotId ?? "no slot"}
                      {item.seller && ` · ${item.seller}`}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      item.daysLeft <= 1
                        ? "bg-brick-100 text-brick-800"
                        : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {item.daysLeft <= 0 ? "today" : `${item.daysLeft}d`}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </ChartCard>
      </div>
    </div>
  );
}
