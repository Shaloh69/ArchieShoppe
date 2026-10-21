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
  type ApiFinancialHealthReport,
  type ApiUserGrowthReport,
} from "@/lib/api-client";
import { peso, shortDate } from "@/lib/unithrift-format";
import { notifyError } from "@/lib/unithrift-toast";

const DAY_OPTIONS = [7, 30, 90] as const;
type DayRange = (typeof DAY_OPTIONS)[number];

type MetricKey =
  | "sales"
  | "commission"
  | "refunds"
  | "payouts"
  | "financial-health"
  | "users-growth";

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
  const [days, setDays] = useState<DayRange>(30);
  const [metric, setMetric] = useState<MetricKey>("sales");
  const [rows, setRows] = useState<ApiDailyRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [financialHealth, setFinancialHealth] = useState<ApiFinancialHealthReport | null>(null);
  const [userGrowth, setUserGrowth] = useState<ApiUserGrowthReport | null>(null);

  const isDailyMetric =
    metric === "sales" || metric === "commission" || metric === "refunds" || metric === "payouts";

  const fetchData = useCallback(async (d: DayRange) => {
    setLoading(true);
    try {
      const [dailyRes, healthRes, growthRes] = await Promise.all([
        reportsApi.daily(d),
        reportsApi.financialHealth(d),
        reportsApi.userGrowth(d),
      ]);
      setRows(dailyRes.rows);
      setFinancialHealth(healthRes);
      setUserGrowth(growthRes);
    } catch (err) {
      notifyError({
        title: "Failed to load reports",
        description: (err as Error).message,
      });
      setRows([]);
      setFinancialHealth(null);
      setUserGrowth(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData(days);
  }, [fetchData, days]);

  const currentMetric = METRICS.find((m) => m.key === metric) ?? METRICS[0];

  const chartData = useMemo(
    () =>
      rows.map((row) => ({
        date: row.date.slice(5),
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
    downloadCsv(`reports-${metric}-${days}d.csv`, headers, csvRows);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-text-1">Reports</h1>
          <p className="text-sm text-text-2">
            Sales, commission, refunds, payouts, platform financial health, and user growth.
          </p>
        </div>
        {isDailyMetric && (
          <Button className="btn-brand" size="sm" isDisabled={loading} onPress={handleExport}>
            Export CSV
          </Button>
        )}
      </div>

      {/* Day range selector */}
      <div className="flex items-center gap-2">
        <span className="text-xs text-text-3">Period:</span>
        {DAY_OPTIONS.map((d) => (
          <button
            key={d}
            onClick={() => setDays(d)}
            className={`rounded-lg px-3 py-1 text-xs font-medium transition-colors ${days === d ? "bg-brand-primary-600 text-white" : "bg-surface-bg-3 text-text-2 border border-border-subtle hover:bg-surface-bg-2"}`}
          >
            {d}d
          </button>
        ))}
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
        <Tab key="financial-health" title="Financial Health" />
        <Tab key="users-growth" title="Users & Growth" />
      </Tabs>

      {metric === "financial-health" ? (
        <FinancialHealthTab loading={loading} data={financialHealth} days={days} />
      ) : metric === "users-growth" ? (
        <UserGrowthTab loading={loading} data={userGrowth} />
      ) : (
        <DailyMetricTabs
          loading={loading}
          days={days}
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
  days,
  currentMetric,
  chartData,
  totalCount,
  totalAmount,
  avgPerDay,
  rows,
}: {
  loading: boolean;
  days: DayRange;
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
            Daily {currentMetric.label} — Amount ({days}d)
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
            Daily {currentMetric.label} — Count ({days}d)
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
                <TableCell>{shortDate(`${row.date}T00:00:00Z`)}</TableCell>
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

function KpiCard({ label, value, tone = "primary" }: { label: string; value: string; tone?: "primary" | "cyan" | "indigo" | "danger" | "success" }) {
  const toneClass: Record<string, string> = {
    primary: "text-brand-primary-700",
    cyan: "text-brand-cyan-700",
    indigo: "text-brand-indigo-600",
    danger: "text-status-danger-600",
    success: "text-status-success-600",
  };
  return (
    <Card className="border border-border-subtle bg-surface-bg-2">
      <CardBody className="p-4">
        <p className="text-xs uppercase tracking-wide text-text-3">{label}</p>
        <p className={`text-2xl font-semibold ${toneClass[tone]}`}>{value}</p>
      </CardBody>
    </Card>
  );
}

function FinancialHealthTab({
  loading,
  data,
  days,
}: {
  loading: boolean;
  data: ApiFinancialHealthReport | null;
  days: DayRange;
}) {
  if (loading || !data) {
    return (
      <div className="grid gap-4 md:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Card key={i} className="border border-border-subtle bg-surface-bg-2">
            <CardBody className="gap-2 p-4">
              <Skeleton className="h-3 w-24 rounded" />
              <Skeleton className="h-8 w-20 rounded" />
            </CardBody>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Platform float is money the platform owes back to wallet holders — a liability,
          not revenue. Neither /commissions nor /payouts surfaces it (ADMIN-METRICS.md §2.5),
          and it's the number that matters most self-hosted with no provider dashboard. */}
      <div className="grid gap-4 md:grid-cols-4">
        <KpiCard label="Platform float (owed to users)" value={peso(data.liabilities.platformFloat)} tone="danger" />
        <KpiCard label="Wallet holders" value={data.liabilities.walletHolders.toLocaleString()} />
        <KpiCard
          label="Pending cashouts"
          value={`${data.liabilities.pendingCashouts.count} / ${peso(data.liabilities.pendingCashouts.total)}`}
          tone="indigo"
        />
        <KpiCard
          label="Payment success rate"
          value={data.payments.successRatePercent === null ? "—" : `${data.payments.successRatePercent}%`}
          tone="success"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="border border-border-subtle bg-surface-bg-2">
          <CardBody className="p-4">
            <p className="mb-3 text-xs uppercase tracking-wide text-text-3">
              Top-ups by day ({days}d) — {data.topUps.count} total, {peso(data.topUps.total)}
            </p>
            <ResponsiveTable>
              <Table
                aria-label="Top-ups by day"
                classNames={{
                  base: "border border-border-subtle rounded-xl min-w-[360px]",
                  th: "bg-surface-bg-3 text-text-2",
                  tr: "border-b border-border-subtle",
                  td: "text-text-2",
                }}
              >
                <TableHeader>
                  <TableColumn>DATE</TableColumn>
                  <TableColumn>COUNT</TableColumn>
                  <TableColumn>TOTAL</TableColumn>
                </TableHeader>
                <TableBody items={[...data.topUps.rows].reverse()} emptyContent="No top-ups in this period.">
                  {(row) => (
                    <TableRow key={row.date}>
                      <TableCell>{shortDate(`${row.date}T00:00:00Z`)}</TableCell>
                      <TableCell>{row.count}</TableCell>
                      <TableCell>{peso(row.total)}</TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </ResponsiveTable>
          </CardBody>
        </Card>

        <Card className="border border-border-subtle bg-surface-bg-2">
          <CardBody className="p-4">
            <p className="mb-3 text-xs uppercase tracking-wide text-text-3">
              Payments by method — {data.payments.attempted} attempted, {data.payments.succeeded} succeeded
            </p>
            <ResponsiveTable>
              <Table
                aria-label="Payments by method"
                classNames={{
                  base: "border border-border-subtle rounded-xl min-w-[360px]",
                  th: "bg-surface-bg-3 text-text-2",
                  tr: "border-b border-border-subtle",
                  td: "text-text-2",
                }}
              >
                <TableHeader>
                  <TableColumn>METHOD</TableColumn>
                  <TableColumn>TOTAL</TableColumn>
                  <TableColumn>PAID</TableColumn>
                  <TableColumn>SUCCESS %</TableColumn>
                </TableHeader>
                <TableBody items={data.payments.byMethod} emptyContent="No payment attempts in this period.">
                  {(row) => (
                    <TableRow key={row.method}>
                      <TableCell className="capitalize">{row.method}</TableCell>
                      <TableCell>{row.total}</TableCell>
                      <TableCell>{row.paid}</TableCell>
                      <TableCell>
                        {row.successRatePercent === null ? "—" : `${row.successRatePercent}%`}
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </ResponsiveTable>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}

function UserGrowthTab({ loading, data }: { loading: boolean; data: ApiUserGrowthReport | null }) {
  if (loading || !data) {
    return (
      <div className="grid gap-4 md:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Card key={i} className="border border-border-subtle bg-surface-bg-2">
            <CardBody className="gap-2 p-4">
              <Skeleton className="h-3 w-24 rounded" />
              <Skeleton className="h-8 w-20 rounded" />
            </CardBody>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-4">
        <KpiCard label="Total users" value={data.totals.users.toLocaleString()} />
        <KpiCard
          label="Verified"
          value={data.totals.verifiedPercent === null ? "—" : `${data.totals.verifiedPercent}%`}
          tone="success"
        />
        <KpiCard
          label="Repeat buyer rate"
          value={data.engagement.repeatBuyerRatePercent === null ? "—" : `${data.engagement.repeatBuyerRatePercent}%`}
          tone="cyan"
        />
        <KpiCard
          label="Repeat seller rate"
          value={data.engagement.repeatSellerRatePercent === null ? "—" : `${data.engagement.repeatSellerRatePercent}%`}
          tone="indigo"
        />
      </div>

      <Card className="border border-border-subtle bg-surface-bg-2">
        <CardBody className="flex flex-row flex-wrap gap-6 p-4">
          {data.totals.byRole.map((r) => (
            <div key={r.role}>
              <p className="text-xs uppercase tracking-wide text-text-3">{r.role}</p>
              <p className="text-lg font-semibold text-text-1">{r.count.toLocaleString()}</p>
            </div>
          ))}
          <div className="ml-auto text-xs text-text-3">
            {data.totals.verified} verified / {data.totals.unverified} unverified
          </div>
        </CardBody>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="border border-border-subtle bg-surface-bg-2">
          <CardBody className="p-4">
            <p className="mb-3 text-xs uppercase tracking-wide text-text-3">Top sellers</p>
            <ResponsiveTable>
              <Table
                aria-label="Top sellers"
                classNames={{
                  base: "border border-border-subtle rounded-xl min-w-[320px]",
                  th: "bg-surface-bg-3 text-text-2",
                  tr: "border-b border-border-subtle",
                  td: "text-text-2",
                }}
              >
                <TableHeader>
                  <TableColumn>NAME</TableColumn>
                  <TableColumn>SALES</TableColumn>
                  <TableColumn>EARNED</TableColumn>
                </TableHeader>
                <TableBody items={data.topSellers} emptyContent="No sales in this period.">
                  {(row) => (
                    <TableRow key={row.userId}>
                      <TableCell>{row.name}</TableCell>
                      <TableCell>{row.sales}</TableCell>
                      <TableCell>{peso(row.earned)}</TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </ResponsiveTable>
          </CardBody>
        </Card>

        <Card className="border border-border-subtle bg-surface-bg-2">
          <CardBody className="p-4">
            <p className="mb-3 text-xs uppercase tracking-wide text-text-3">Top buyers</p>
            <ResponsiveTable>
              <Table
                aria-label="Top buyers"
                classNames={{
                  base: "border border-border-subtle rounded-xl min-w-[320px]",
                  th: "bg-surface-bg-3 text-text-2",
                  tr: "border-b border-border-subtle",
                  td: "text-text-2",
                }}
              >
                <TableHeader>
                  <TableColumn>NAME</TableColumn>
                  <TableColumn>PURCHASES</TableColumn>
                  <TableColumn>SPEND</TableColumn>
                </TableHeader>
                <TableBody items={data.topBuyers} emptyContent="No purchases in this period.">
                  {(row) => (
                    <TableRow key={row.userId}>
                      <TableCell>{row.name}</TableCell>
                      <TableCell>{row.purchases}</TableCell>
                      <TableCell>{peso(row.spend)}</TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </ResponsiveTable>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
