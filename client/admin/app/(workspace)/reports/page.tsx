"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Button } from "@heroui/button";
import { Card, CardBody } from "@heroui/card";
import { Skeleton } from "@heroui/skeleton";
import { Spinner } from "@heroui/spinner";
import { Tab, Tabs } from "@heroui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableColumn,
  TableHeader,
  TableRow,
} from "@heroui/table";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as ReTooltip,
  ResponsiveContainer,
} from "recharts";

import { LoadingStage, ResponsiveTable } from "@unithrift/design-system/react";
import {
  reportsApi,
  type ApiDailyRow,
} from "@/lib/api-client";
import { peso, shortDate, shortDateTime } from "@/lib/unithrift-format";
import { notifyError } from "@/lib/unithrift-toast";

const DAY_OPTIONS = [7, 30, 90] as const;
type DayRange = (typeof DAY_OPTIONS)[number];
// Owner 2026-12-01: the Period filter also takes an exact date and time range (GET /api/reports/daily?from=&to=; hourly rows for
// two days or less). `from`/`to` are the datetime-local values the admin typed, in their own time zone.
type Period = { kind: "days"; days: DayRange } | { kind: "custom"; from: string; to: string };
const localValue = (d: Date) => {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
const RANGE_FMT = new Intl.DateTimeFormat("en-PH", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

type MetricKey = "sales" | "commission" | "refunds" | "payouts";

const METRICS: {
  key: MetricKey;
  label: string;
  countField: keyof ApiDailyRow;
  amountField: keyof ApiDailyRow;
  color: string;
}[] = [
  {
    key: "sales",
    label: "Sales",
    countField: "sales_count",
    amountField: "sales_total",
    color: "#ee4d2d",
  },
  {
    key: "commission",
    label: "Commission",
    countField: "commission_count",
    amountField: "commission_total",
    color: "#0ea5e9",
  },
  {
    key: "refunds",
    label: "Refunds",
    countField: "refund_count",
    amountField: "refund_total",
    color: "#f59e0b",
  },
  {
    key: "payouts",
    label: "Seller Payouts",
    countField: "payout_count",
    amountField: "payout_total",
    color: "#10b981",
  },
];

function downloadCsv(filename: string, headers: string[], rows: string[][]) {
  const lines = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
  const blob = new Blob([lines], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function AdminReportsPage() {
  const [period, setPeriod] = useState<Period>({ kind: "days", days: 30 });
  const [metric, setMetric] = useState<MetricKey>("sales");
  const [rows, setRows] = useState<ApiDailyRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [hourly, setHourly] = useState(false);
  // The custom range being typed (applied with "Apply"), defaulting to the last 24 hours.
  const [customOpen, setCustomOpen] = useState(false);
  const [draftFrom, setDraftFrom] = useState(() => localValue(new Date(Date.now() - 24 * 3_600_000)));
  const [draftTo, setDraftTo] = useState(() => localValue(new Date()));
  const [rangeError, setRangeError] = useState<string | null>(null);

  const fetchData = useCallback(async (p: Period) => {
    setLoading(true);
    try {
      const res =
        p.kind === "days"
          ? await reportsApi.daily(p.days)
          : await reportsApi.dailyRange(new Date(p.from).toISOString(), new Date(p.to).toISOString());
      setRows(res.rows);
      setHourly(res.bucket === "hour");
    } catch (err) {
      notifyError({
        title: "Failed to load reports",
        description: (err as Error).message,
      });
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData(period);
  }, [fetchData, period]);

  const periodLabel =
    period.kind === "days" ? `${period.days}d` : `${RANGE_FMT.format(new Date(period.from))} – ${RANGE_FMT.format(new Date(period.to))}`;

  const applyRange = () => {
    const from = new Date(draftFrom);
    const to = new Date(draftTo);
    if (!draftFrom || !draftTo || Number.isNaN(from.getTime()) || Number.isNaN(to.getTime())) {
      setRangeError("Pick a start and an end date and time.");
      return;
    }
    if (from >= to) {
      setRangeError("The start must be before the end.");
      return;
    }
    if (to.getTime() - from.getTime() > 366 * 86_400_000) {
      setRangeError("The period can be at most 366 days.");
      return;
    }
    setRangeError(null);
    setPeriod({ kind: "custom", from: draftFrom, to: draftTo });
  };

  const currentMetric = METRICS.find((m) => m.key === metric) ?? METRICS[0];

  const chartData = useMemo(
    () =>
      rows.map((row) => ({
        date: row.date.slice(5).replace("T", " "),
        count: row[currentMetric.countField] as number,
        amount: row[currentMetric.amountField] as number,
      })),
    [rows, currentMetric],
  );

  const totalCount = useMemo(
    () => rows.reduce((s, r) => s + (r[currentMetric.countField] as number), 0),
    [rows, currentMetric],
  );
  const totalAmount = useMemo(
    () =>
      rows.reduce((s, r) => s + (r[currentMetric.amountField] as number), 0),
    [rows, currentMetric],
  );
  const avgPerDay = rows.length > 0 ? totalAmount / rows.length : 0;

  const handleExport = () => {
    const headers = ["Date", "Count", "Amount (₱)"];
    const csvRows = rows.map((r) => [
      r.date,
      String(r[currentMetric.countField]),
      String((r[currentMetric.amountField] as number).toFixed(2)),
    ]);
    downloadCsv(`reports-${metric}-${period.kind === "days" ? `${period.days}d` : `${period.from}_${period.to}`.replace(/:/g, "")}.csv`, headers, csvRows);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-text-1">Reports</h1>
          <p className="text-sm text-text-2">
            Sales, commission, refunds and payouts, for a period or an exact date and time range.
          </p>
        </div>
        {(
          <Button className="btn-brand" size="sm" isDisabled={loading} onPress={handleExport}>
            Export CSV
          </Button>
        )}
      </div>

      {/* Day range selector */}
      <div className="space-y-2" data-reports-period={period.kind}>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-text-3">Period:</span>
          {DAY_OPTIONS.map((d) => (
            <button
              key={d}
              onClick={() => {
                setCustomOpen(false);
                setPeriod({ kind: "days", days: d });
              }}
              className={`rounded-lg px-3 py-1 text-xs font-medium transition-colors ${period.kind === "days" && period.days === d ? "bg-brand-primary-600 text-white" : "bg-surface-bg-3 text-text-2 border border-border-subtle hover:bg-surface-bg-2"}`}
            >
              {d}d
            </button>
          ))}
          <button
            onClick={() => setCustomOpen((o) => !o)}
            aria-expanded={customOpen}
            className={`rounded-lg px-3 py-1 text-xs font-medium transition-colors ${period.kind === "custom" ? "bg-brand-primary-600 text-white" : "bg-surface-bg-3 text-text-2 border border-border-subtle hover:bg-surface-bg-2"}`}
            data-reports-custom=""
          >
            {period.kind === "custom" ? periodLabel : "Custom date & time"}
          </button>
        </div>
        {customOpen && (
          <div className="flex flex-wrap items-end gap-3 rounded-xl border border-border-subtle bg-surface-bg-2 p-3" data-reports-range="">
            <label className="flex flex-col gap-1 text-xs text-text-3">
              From
              <input
                type="datetime-local"
                name="from"
                value={draftFrom}
                onChange={(e) => setDraftFrom(e.target.value)}
                className="rounded-lg border border-border-subtle bg-surface-bg-1 px-2 py-1 text-sm text-text-1"
              />
            </label>
            <label className="flex flex-col gap-1 text-xs text-text-3">
              To
              <input
                type="datetime-local"
                name="to"
                value={draftTo}
                onChange={(e) => setDraftTo(e.target.value)}
                className="rounded-lg border border-border-subtle bg-surface-bg-1 px-2 py-1 text-sm text-text-1"
              />
            </label>
            <Button className="btn-brand" size="sm" onPress={applyRange} data-reports-apply="">
              Apply
            </Button>
            <p className="w-full text-xs text-text-3">Two days or less is shown by the hour; longer ranges by the day.</p>
            {rangeError && (
              <p className="w-full text-xs text-status-danger-600" role="alert" data-reports-range-error="">
                {rangeError}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Metric tabs */}
      <Tabs
        classNames={{
          /*
           * HeroUI's Tabs root is `inline-flex` (shrink-to-fit), so it never respects a
           * block ancestor's width — with 6 tabs (2 added this session) the row's natural
           * content width (632px) exceeded 390px and the whole PAGE scrolled sideways
           * (measured: documentElement.scrollWidth 644 vs clientWidth 390), not just the
           * tabList's own `overflow-x-scroll`, which can only clip content within a box
           * that is itself width-constrained. `base: w-full` gives it that constraint so
           * the existing horizontal tab-scroll actually activates instead.
           */
          base: "w-full",
          tabList: "bg-surface-bg-2 border border-border-subtle max-w-full",
          cursor: "bg-brand-primary-600",
        }}
        selectedKey={metric}
        onSelectionChange={(key) => setMetric(String(key) as MetricKey)}
      >
        {METRICS.map((m) => (
          <Tab key={m.key} title={m.label} />
        ))}
        {/* Owner 2026-12-01: the Financial Health and Users & Growth tabs are removed to streamline the reports. */}
      </Tabs>

      {(
        <DailyMetricTabs
          loading={loading}
          periodLabel={periodLabel}
          hourly={hourly}
          currentMetric={currentMetric}
          chartData={chartData}
          totalCount={totalCount}
          totalAmount={totalAmount}
          avgPerDay={avgPerDay}
          rows={rows}
        />
      )}
    </div>
  );
}

function DailyMetricTabs({
  loading,
  periodLabel,
  hourly,
  currentMetric,
  chartData,
  totalCount,
  totalAmount,
  avgPerDay,
  rows,
}: {
  loading: boolean;
  periodLabel: string;
  hourly: boolean;
  currentMetric: (typeof METRICS)[number];
  chartData: { date: string; count: number; amount: number }[];
  totalCount: number;
  totalAmount: number;
  avgPerDay: number;
  rows: ApiDailyRow[];
}) {
  return (
    <>
      {/* KPI cards */}
      {loading ? (
        <div className="grid gap-4 md:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <Card
              key={i}
              className="border border-border-subtle bg-surface-bg-2"
            >
              <CardBody className="gap-2 p-4">
                <Skeleton className="h-3 w-24 rounded" />
                <Skeleton className="h-8 w-20 rounded" />
              </CardBody>
            </Card>
          ))}
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-3">
          <Card className="border border-border-subtle bg-surface-bg-2">
            <CardBody className="p-4">
              <p className="text-xs uppercase tracking-wide text-text-3">
                Total transactions
              </p>
              <p className="text-2xl font-semibold text-brand-primary-700">
                {totalCount.toLocaleString()}
              </p>
            </CardBody>
          </Card>
          <Card className="border border-border-subtle bg-surface-bg-2">
            <CardBody className="p-4">
              <p className="text-xs uppercase tracking-wide text-text-3">
                Total amount
              </p>
              <p className="text-2xl font-semibold text-brand-cyan-700">
                {peso(totalAmount)}
              </p>
            </CardBody>
          </Card>
          <Card className="border border-border-subtle bg-surface-bg-2">
            <CardBody className="p-4">
              <p className="text-xs uppercase tracking-wide text-text-3">
                Avg / day
              </p>
              <p className="text-2xl font-semibold text-brand-indigo-600">
                {peso(avgPerDay)}
              </p>
            </CardBody>
          </Card>
        </div>
      )}

      {/* Bar chart */}
      <Card className="border border-border-subtle bg-surface-bg-2">
        <CardBody className="p-4">
          <p className="mb-3 text-xs uppercase tracking-wide text-text-3">
            {hourly ? "Hourly" : "Daily"} {currentMetric.label} — Amount ({periodLabel})
          </p>
          {loading ? (
            <LoadingStage label="Loading reports…">
              <Skeleton className="h-52 w-full rounded-lg" />
            </LoadingStage>
          ) : chartData.length === 0 ? (
            <div className="flex h-52 items-center justify-center text-sm text-text-3">
              No data for this period.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={208}>
              <BarChart
                data={chartData}
                margin={{ top: 4, right: 8, left: 0, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="var(--color-border-subtle, #e5e7eb)"
                />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 10, fill: "var(--color-text-3, #9ca3af)" }}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  tick={{ fontSize: 10, fill: "var(--color-text-3, #9ca3af)" }}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v) =>
                    `₱${v >= 1000 ? `${(v / 1000).toFixed(1)}k` : v}`
                  }
                />
                <ReTooltip
                  contentStyle={{
                    background: "var(--color-surface-bg-2, #fff)",
                    border: "1px solid var(--color-border-subtle, #e5e7eb)",
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                  formatter={(value, name) => [
                    name === "amount" ? peso(Number(value ?? 0)) : (value ?? 0),
                    name === "amount" ? "Amount" : "Count",
                  ]}
                />
                <Bar
                  dataKey="amount"
                  fill={currentMetric.color}
                  radius={[4, 4, 0, 0]}
                  maxBarSize={32}
                />
              </BarChart>
            </ResponsiveContainer>
          )}
        </CardBody>
      </Card>

      {/* Count chart */}
      <Card className="border border-border-subtle bg-surface-bg-2">
        <CardBody className="p-4">
          <p className="mb-3 text-xs uppercase tracking-wide text-text-3">
            {hourly ? "Hourly" : "Daily"} {currentMetric.label} — Count ({periodLabel})
          </p>
          {loading ? (
            <Skeleton className="h-40 w-full rounded-lg" />
          ) : chartData.length === 0 ? null : (
            <ResponsiveContainer width="100%" height={160}>
              <BarChart
                data={chartData}
                margin={{ top: 4, right: 8, left: 0, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="var(--color-border-subtle, #e5e7eb)"
                />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 10, fill: "var(--color-text-3, #9ca3af)" }}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  tick={{ fontSize: 10, fill: "var(--color-text-3, #9ca3af)" }}
                  tickLine={false}
                  axisLine={false}
                  allowDecimals={false}
                />
                <ReTooltip
                  contentStyle={{
                    background: "var(--color-surface-bg-2, #fff)",
                    border: "1px solid var(--color-border-subtle, #e5e7eb)",
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                  formatter={(value) => [value ?? 0, "Count"]}
                />
                <Bar
                  dataKey="count"
                  fill={`${currentMetric.color}99`}
                  radius={[4, 4, 0, 0]}
                  maxBarSize={32}
                />
              </BarChart>
            </ResponsiveContainer>
          )}
        </CardBody>
      </Card>

      {/* Daily breakdown table */}
      <ResponsiveTable>
        <Table
          aria-label="Daily breakdown"
          classNames={{
            base: "border border-border-subtle rounded-xl bg-surface-bg-2 min-w-[500px]",
            th: "bg-surface-bg-3 text-text-2",
            tr: "border-b border-border-subtle hover:bg-brand-primary-50",
            td: "text-text-2",
          }}
        >
          <TableHeader>
            <TableColumn>DATE</TableColumn>
            <TableColumn>COUNT</TableColumn>
            <TableColumn>AMOUNT</TableColumn>
          </TableHeader>
          <TableBody
            items={[...rows].reverse()}
            isLoading={loading}
            loadingContent={<Spinner size="lg" />}
            emptyContent="No data for this period."
          >
            {(row) => (
              <TableRow key={row.date}>
                <TableCell>{hourly ? shortDateTime(`${row.date}:00Z`) : shortDate(`${row.date}T00:00:00Z`)}</TableCell>
                <TableCell>
                  {(row[currentMetric.countField] as number).toLocaleString()}
                </TableCell>
                <TableCell>
                  {peso(row[currentMetric.amountField] as number)}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </ResponsiveTable>
    </>
  );
}
