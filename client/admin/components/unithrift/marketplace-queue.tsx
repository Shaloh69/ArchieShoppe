"use client";

// Phase 5E E8.1: the overview's "Waiting on you" row, one count per marketplace page, each a link to it. Drawn like the overview's
// own KPI cards (the page it sits on keeps its look; CLAUDE.md §1 rule 2a: no new visual language). GET /api/reports/queue.

import NextLink from "next/link";
import { useEffect, useState } from "react";
import { Card, CardBody } from "@heroui/card";

import { reportsApi } from "@/lib/api-client";
import { peso } from "@/lib/unithrift-format";

type Queue = Awaited<ReturnType<typeof reportsApi.queue>>["queue"];

export function MarketplaceQueue() {
  const [q, setQ] = useState<Queue | null>(null);
  useEffect(() => {
    let live = true;
    reportsApi.queue().then(
      (r) => live && setQ(r.queue),
      () => {},
    );
    return () => {
      live = false;
    };
  }, []);
  if (!q) return null;

  const tiles = [
    { label: "Returns to decide", value: q.returns, href: "/refunds", sub: "Requested or brought back" },
    { label: "Penalties owed", value: q.penaltiesOwed, href: "/penalties", sub: q.penaltiesOwed ? `${peso(q.penaltiesOwedAmount)} in all` : "Nothing owed" },
    { label: "GCash proofs", value: q.proofs, href: "/payment-proofs", sub: "Waiting to be checked" },
    { label: "Stock reports", value: q.stockReports, href: "/stock", sub: "Shortfalls to resolve" },
    { label: "Chat reports", value: q.chatReports, href: "/chat-moderation", sub: "Messages to review" },
    { label: "Student IDs", value: q.verifications, href: "/verification", sub: "Waiting to be checked" },
  ];

  return (
    <section aria-labelledby="queue-title" className="space-y-3" data-marketplace-queue="">
      <h2 id="queue-title" className="text-sm font-semibold uppercase tracking-wide text-text-3">
        Waiting on you
      </h2>
      <div className="grid gap-4 md:grid-cols-3 xl:grid-cols-6">
        {tiles.map((t) => (
          <NextLink key={t.href} href={t.href} className="block rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2" data-queue={t.href.slice(1)}>
            <Card className="h-full border border-border-subtle bg-surface-bg-2 shadow-sm transition-shadow hover:shadow-md">
              <CardBody className="gap-1 p-4">
                <p className="text-xs uppercase tracking-wide text-text-3">{t.label}</p>
                <p className={`text-2xl font-semibold ${t.value ? "text-brand-primary-800" : "text-text-3"}`} data-queue-count={t.value}>
                  {t.value}
                </p>
                <p className="text-xs text-text-3">{t.sub}</p>
              </CardBody>
            </Card>
          </NextLink>
        ))}
      </div>
    </section>
  );
}
