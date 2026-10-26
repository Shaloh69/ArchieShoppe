"use client";

/**
 * /money — what UniThrift holds and what it owes (owner request 2026-10-26: "show current
 * money on hand, current balance, returnee money, money people owe").
 *
 * Money moves only by admin action now (docs/decisions/manual-money-only.md): cash comes in
 * when an admin approves a GCash top-up and goes out when an admin sends a cashout. Every
 * figure here comes from GET /api/reports/money, which reads it straight from the ledger
 * tables; nothing is estimated on this page.
 *
 * Template: design/templates/admin-money.png (finance admin dashboards: headline balances
 * first, then the breakdown, then recent movements) and
 * design/templates/components/money-summary-ref-dribbble-cash-flow.png.
 */

import { useCallback, useEffect, useState } from "react";
import NextLink from "next/link";
import { motion } from "framer-motion";
import { Button } from "@heroui/button";
import { Card, CardBody } from "@heroui/card";
import { Skeleton } from "@heroui/skeleton";
import { Table, TableBody, TableCell, TableColumn, TableHeader, TableRow } from "@heroui/table";

import { LoadingStage, ResponsiveTable } from "@unithrift/design-system/react";
import { reportsApi, type ApiMoney } from "@/lib/api-client";
import { peso, shortDateTime } from "@/lib/unithrift-format";

const containerVariants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.07, delayChildren: 0.05 } },
};

const cardVariants = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.28, ease: [0.25, 0.1, 0.25, 1] } },
};

const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

function Line({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-1.5">
      <div className="min-w-0">
        <p className="text-sm text-text-2">{label}</p>
        {sub && <p className="text-xs text-text-3">{sub}</p>}
      </div>
      <p className="shrink-0 font-semibold tabular-nums text-text-1">{value}</p>
    </div>
  );
}

function Section({
  title,
  hint,
  href,
  action,
  children,
}: {
  title: string;
  hint: string;
  href?: string;
  action?: string;
  children: React.ReactNode;
}) {
  return (
    <motion.div variants={cardVariants}>
      <Card className="h-full border border-border-subtle bg-surface-bg-2 shadow-sm">
        <CardBody className="gap-1 p-5">
          <div className="mb-1 flex items-start justify-between gap-3">
            <div>
              <p className="font-semibold text-text-1">{title}</p>
              <p className="text-xs text-text-3">{hint}</p>
            </div>
            {href && action && (
              <NextLink className="shrink-0 text-xs font-medium text-brand-primary-600 hover:underline" href={href}>
                {action} →
              </NextLink>
            )}
          </div>
          <div className="divide-y divide-border-subtle">{children}</div>
        </CardBody>
      </Card>
    </motion.div>
  );
}

export default function AdminMoneyPage() {
  const [money, setMoney] = useState<ApiMoney | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(false);

  const fetchMoney = useCallback(async (silent = false) => {
    if (silent) setRefreshing(true);
    else {
      setLoading(true);
      setError(false);
    }
    try {
      setMoney(await reportsApi.money());
      if (!silent) setError(false);
    } catch {
      if (!silent) setError(true);
    } finally {
      if (silent) setRefreshing(false);
      else setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMoney();
    const id = setInterval(() => fetchMoney(true), 30_000);
    return () => clearInterval(id);
  }, [fetchMoney]);

  if (loading) {
    return (
      <LoadingStage label="Counting the money…">
        <div className="space-y-5">
          <div className="space-y-1">
            <Skeleton className="h-7 w-40 rounded-lg" />
            <Skeleton className="h-4 w-72 rounded-lg" />
          </div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Card key={i} className="border border-border-subtle bg-surface-bg-2">
                <CardBody className="gap-2 p-4">
                  <Skeleton className="h-3 w-24 rounded" />
                  <Skeleton className="h-8 w-28 rounded" />
                </CardBody>
              </Card>
            ))}
          </div>
        </div>
      </LoadingStage>
    );
  }

  if (error || !money) {
    return (
      <div className="flex flex-col items-center gap-4 py-20 text-center">
        <p className="text-text-2">Failed to load the money summary.</p>
        <Button className="btn-brand" size="sm" onPress={() => fetchMoney()}>
          Retry
        </Button>
      </div>
    );
  }

  const balanced = Math.abs(money.books.difference) < 0.005;
  const headline = [
    {
      label: "Cash on hand",
      value: peso(money.cash.onHand),
      sub: "approved top-ups minus cashouts sent",
      tone: "text-brand-primary-700",
    },
    {
      label: "Owed to users",
      value: peso(money.owedToUsers.total),
      sub: `wallets + ${count(money.owedToUsers.cashoutsToSendCount, "cashout")} to send`,
      tone: "text-status-warning-600",
    },
    {
      label: "Platform earned",
      value: peso(money.earned.total),
      sub: "commission + locker fees",
      tone: "text-status-success-700",
    },
    {
      label: "Books check",
      value: balanced ? "Balanced" : peso(money.books.difference),
      sub: balanced ? "every peso is accounted for" : "cash on hand minus what it should cover",
      tone: balanced ? "text-status-success-700" : "text-status-danger-700",
    },
  ];

  return (
    <div className="space-y-5">
      <motion.div animate={{ opacity: 1, y: 0 }} initial={{ opacity: 0, y: 8 }} transition={{ duration: 0.22 }}>
        <div className="flex items-center gap-2">
          <h1 className="text-2xl font-semibold text-text-1">Money</h1>
          {refreshing && <span className="animate-pulse text-xs text-text-3">Refreshing…</span>}
        </div>
        <p className="text-sm text-text-3">
          What UniThrift holds and owes. Money only moves when an admin approves a top-up or sends a
          cashout. Auto-refreshes every 30s.
        </p>
      </motion.div>

      <motion.div
        animate="visible"
        className="grid gap-4 md:grid-cols-2 xl:grid-cols-4"
        data-testid="money-headline"
        initial="hidden"
        variants={containerVariants}
      >
        {headline.map((k) => (
          <motion.div key={k.label} variants={cardVariants}>
            <Card className="h-full border border-border-subtle bg-surface-bg-2 shadow-sm">
              <CardBody className="gap-1 p-4">
                <p className="text-xs uppercase tracking-wide text-text-3">{k.label}</p>
                <p className={`text-2xl font-semibold tabular-nums ${k.tone}`}>{k.value}</p>
                <p className="text-xs text-text-3">{k.sub}</p>
              </CardBody>
            </Card>
          </motion.div>
        ))}
      </motion.div>

      <motion.div
        animate="visible"
        className="grid gap-4 md:grid-cols-2 xl:grid-cols-3"
        initial="hidden"
        variants={containerVariants}
      >
        <Section hint="Real money that crossed into or out of the GCash account" title="Money in and out">
          <Line label="Received (approved top-ups)" sub={count(money.cash.receivedCount, "top-up")} value={peso(money.cash.receivedTotal)} />
          <Line label="Sent (cashouts paid)" sub={count(money.cash.sentCount, "cashout")} value={peso(money.cash.sentTotal)} />
          <Line label="Cash on hand" value={peso(money.cash.onHand)} />
        </Section>

        <Section action="Send cashouts" hint="What users could withdraw, and withdrawals waiting on you" href="/cashouts" title="Owed to users">
          <Line label="In user wallets" sub={count(money.owedToUsers.walletHolders, "user", "users")} value={peso(money.owedToUsers.walletBalances)} />
          <Line label="Cashouts to send" sub={`${count(money.owedToUsers.cashoutsToSendCount, "request")}, already taken from wallets`} value={peso(money.owedToUsers.cashoutsToSend)} />
          <Line label="Total owed" value={peso(money.owedToUsers.total)} />
        </Section>

        <Section action="Check top-ups" hint="People say they sent GCash; not counted until you approve" href="/top-ups" title="Expected in">
          <Line label="Top-ups awaiting your check" sub={count(money.expectedIn.count, "request")} value={peso(money.expectedIn.topUpsAwaiting)} />
        </Section>

        <Section hint="Buyers paid; the money waits until pickup or a refund decision" title="Held in escrow">
          <Line label="Orders on hold" sub={count(money.escrow.orders, "order")} value={peso(money.escrow.held)} />
        </Section>

        <Section action="Review refunds" hint="Money returned to buyers' wallets, and requests to decide" href="/refunds" title="Refunds (returned money)">
          <Line label="Returned to buyers" sub={count(money.refunds.returnedCount, "refund")} value={peso(money.refunds.returnedToBuyers)} />
          <Line label="Waiting for a decision" sub={count(money.refunds.pendingCount, "request")} value={peso(money.refunds.pending)} />
        </Section>

        <Section hint="UniThrift's own money inside the cash on hand" title="Platform earned">
          <Line label="Sale commission" value={peso(money.earned.commission)} />
          <Line label="Locker slot fees" value={peso(money.earned.slotFees)} />
          <Line label="Total earned" value={peso(money.earned.total)} />
        </Section>
      </motion.div>

      {!balanced && (
        <div className="rounded-xl border border-amber-200 bg-amber-100 px-4 py-3 text-sm text-amber-800" role="note">
          <p className="font-semibold">The books don&apos;t balance by {peso(Math.abs(money.books.difference))}.</p>
          <p className="mt-0.5">
            Cash on hand is {peso(money.cash.onHand)}, but wallets, cashouts to send, escrow and earnings add up to{" "}
            {peso(money.books.accountedFor)}.{" "}
            {money.books.difference < 0
              ? "Some wallet balances were created without an approved top-up behind them (seeded or demo accounts do this)."
              : "There is cash with no matching wallet, escrow or earning: check for a top-up approved twice or a cashout sent but not marked paid."}
          </p>
        </div>
      )}

      <div>
        <p className="mb-3 text-base font-semibold text-text-1">Recent cash movements</p>
        {money.recentMovements.length === 0 ? (
          <p className="text-sm text-text-3">No money has moved yet.</p>
        ) : (
          <ResponsiveTable>
            <Table removeWrapper aria-label="Recent cash movements">
              <TableHeader>
                <TableColumn>When</TableColumn>
                <TableColumn>Who</TableColumn>
                <TableColumn>What</TableColumn>
                <TableColumn>Amount</TableColumn>
              </TableHeader>
              <TableBody>
                {money.recentMovements.map((m) => (
                  <TableRow key={`${m.kind}-${m.id}`}>
                    <TableCell className="text-text-2">{m.at ? shortDateTime(m.at) : "—"}</TableCell>
                    <TableCell className="text-text-1">{m.who}</TableCell>
                    <TableCell className="text-text-2">{m.detail}</TableCell>
                    <TableCell className={`font-semibold tabular-nums ${m.kind === "in" ? "text-status-success-700" : "text-status-danger-700"}`}>
                      {m.kind === "in" ? "+" : "−"}
                      {peso(m.amount)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </ResponsiveTable>
        )}
      </div>
    </div>
  );
}
