"use client";

// Reference: design/references/shop/elements/code-display/
//
// The shop's locker codes on their own (Phase 5D): the ticket in each role and state (pickup,
// late, return, drop-off, waiting, closed), its two sizes, the copy button's states, the code in a
// row, and loading. Live cells read the real API as the signed-in user: ?live=purchases (the
// buyer's orders as tickets), ?live=listings (the seller's own listings) and ?live=sales (the
// seller's sales, which carry no pickup code). "Check again" re-reads.
import { useCallback, useEffect, useState, type ReactNode } from "react";

import { Button } from "@/components/button/button";
import {
  CodeChars,
  CodeInline,
  CodeTicket,
  CodeTicketSkeleton,
  CopyCodeButton,
  listingTicket,
  orderTicket,
} from "@/components/code-display/code-display";
import { StatusPill } from "@/components/status-pill/status-pill";
import { itemsApi, ordersApi, type ApiItem, type ApiOrder } from "@/lib/api-client";

// Frozen, shaped like the API's: codes from the server's charset, the local DB's lockers.
const CODE = "K7Q2MX";
const SELLER_CODE = "HR4WNE";
const NOW = new Date("2026-11-01T09:00:00.000Z"); // 5:00 PM in Manila
const UNTIL = "2026-11-02T07:00:00.000Z"; // Sun 2 Nov, 3:00 PM in Manila
const ENDED = "2026-11-01T06:30:00.000Z";

const ticket = (o: Parameters<typeof orderTicket>[0]) => orderTicket(o, NOW)!;
const HELD = ticket({ personalCode: CODE, status: "HELD", slotId: "S-03", holdEndsAt: UNTIL });
const LATE = ticket({ personalCode: CODE, status: "HELD", slotId: "S-03", holdEndsAt: ENDED });
const RETURN = ticket({ personalCode: CODE, status: "REFUND_REQUESTED", slotId: "S-03", holdEndsAt: UNTIL });
const COMPLETED = ticket({ personalCode: CODE, status: "COMPLETED", slotId: "S-03", holdEndsAt: UNTIL });
const REFUNDED = ticket({ personalCode: CODE, status: "REFUNDED", slotId: "S-03", holdEndsAt: UNTIL });
const DROPOFF = listingTicket({ sellerCode: SELLER_CODE, status: "ACTIVE", slotId: "S-05" })!;
const WAITING = listingTicket({ sellerCode: SELLER_CODE, status: "DRAFT", slotId: "S-05" })!;
const SOLD = listingTicket({ sellerCode: SELLER_CODE, status: "PENDING", slotId: "S-05" })!;

// ── live cells ────────────────────────────────────────────────────────────────

function useReads<T>(load: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [reads, setReads] = useState(0);
  const [failed, setFailed] = useState(false);
  const read = useCallback(async () => {
    try {
      setData(await load());
      setFailed(false);
    } catch {
      setFailed(true);
    }
    setReads((n) => n + 1);
  }, [load]);
  useEffect(() => {
    read();
  }, [read]);
  return { data, reads, failed, read };
}

function LiveShell({ name, reads, ready, failed, onRead, children }: { name: string; reads: number; ready: boolean; failed: boolean; onRead: () => void; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-sp-4" {...{ [`data-live-${name}`]: failed ? "failed" : ready ? "ready" : "reading" }} data-live-reads={reads}>
      {children}
      <div>
        <Button size="sm" variant="outline" onClick={onRead} data-live-reread="">
          Check again
        </Button>
      </div>
    </section>
  );
}

const loadPurchases = () => ordersApi.myPurchases({ limit: "50" }).then((r) => r.orders);
const loadListings = () => itemsApi.myListings({ limit: "50" }).then((r) => r.items);
const loadSales = () => ordersApi.mySales({ limit: "50" }).then((r) => r.orders);

function LivePurchases() {
  const { data, reads, failed, read } = useReads<ApiOrder[]>(loadPurchases);
  return (
    <LiveShell name="purchases" reads={reads} ready={!!data} failed={failed} onRead={read}>
      {!data ? (
        <CodeTicketSkeleton />
      ) : data.length === 0 ? (
        <p className="type-body text-paper-11">No orders yet.</p>
      ) : (
        <ul className="grid gap-sp-4 lg:grid-cols-2">
          {data.map((order) => {
            const t = orderTicket(order);
            return (
              <li key={order.id} className="flex flex-col gap-sp-2" data-live-order={order.id}>
                <span className="type-body-sm text-paper-11">{order.item?.title}</span>
                {t ? <CodeTicket {...t} /> : <p className="type-body-sm">No code for this order.</p>}
              </li>
            );
          })}
        </ul>
      )}
    </LiveShell>
  );
}

function LiveListings() {
  const { data, reads, failed, read } = useReads<ApiItem[]>(loadListings);
  return (
    <LiveShell name="listings" reads={reads} ready={!!data} failed={failed} onRead={read}>
      {!data ? (
        <CodeTicketSkeleton />
      ) : (
        <ul className="grid gap-sp-4 lg:grid-cols-2">
          {data.map((item) => {
            const t = listingTicket(item);
            return (
              <li key={item.id} className="flex flex-col gap-sp-2" data-live-listing={item.id}>
                <span className="type-body-sm text-paper-11">{item.title}</span>
                {t ? <CodeTicket {...t} size="md" /> : <p className="type-body-sm">No code for this listing.</p>}
              </li>
            );
          })}
        </ul>
      )}
    </LiveShell>
  );
}

function LiveSales() {
  const { data, reads, failed, read } = useReads<ApiOrder[]>(loadSales);
  return (
    <LiveShell name="sales" reads={reads} ready={!!data} failed={failed} onRead={read}>
      <ul className="flex flex-col gap-sp-3">
        {data?.map((order) => {
          // Always null for a seller: the API never sends them the buyer's code.
          const t = orderTicket(order);
          return (
            <li key={order.id} className="surface-raised rounded-card flex flex-col gap-sp-2 p-sp-4" data-live-sale={order.id}>
              <span className="type-body-sm">{order.item?.title}</span>
              <StatusPill kind="order" status={order.status} viewer="seller" size="sm" />
              {t ? <CodeTicket {...t} size="md" /> : <p className="type-body-sm text-paper-11">The buyer has the pickup code.</p>}
            </li>
          );
        })}
      </ul>
    </LiveShell>
  );
}

// ── the harness ───────────────────────────────────────────────────────────────

function Section({ id, title, intro, children }: { id: string; title: string; intro?: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="mb-sp-8">
      <h2 id={id} className="type-title-2 mb-sp-2">
        {title}
      </h2>
      {intro && <p className="type-body-sm mb-sp-4 max-w-2xl text-paper-11">{intro}</p>}
      {children}
    </section>
  );
}

function Cell({ label, children, className = "", ...data }: { label: string; children: ReactNode; className?: string; [d: `data-${string}`]: string }) {
  return (
    <div className={`flex flex-col gap-sp-2 ${className}`} {...data}>
      <span className="type-caption text-paper-11">{label}</span>
      {children}
    </div>
  );
}

export default function CodeDisplayHarness() {
  const [live, setLive] = useState<string | null>(null);
  useEffect(() => {
    setLive(new URLSearchParams(window.location.search).get("live"));
  }, []);

  return (
    <main data-harness-ready className="surface-default min-h-screen px-sp-4 py-sp-8 text-paper-12">
      <header className="mb-sp-7 max-w-3xl">
        <p className="type-body-sm mb-sp-2 font-semibold uppercase tracking-wide text-paper-11">Shop elements</p>
        <h1 className="type-title-1 mb-sp-3">Locker codes</h1>
        <p className="type-body text-paper-11">
          Six characters you type at the kiosk to open your locker: the buyer&apos;s pickup code, the seller&apos;s
          drop-off code. Each one is only ever shown to its owner.
        </p>
      </header>

      {live && (
        <section aria-labelledby="live" className="mb-sp-8">
          <h2 id="live" className="type-title-2 mb-sp-4">Live: the real API</h2>
          {live === "purchases" && <LivePurchases />}
          {live === "listings" && <LiveListings />}
          {live === "sales" && <LiveSales />}
        </section>
      )}

      <Section id="buyer" title="The buyer's code" intro="Opens the order's locker for the pickup, and again for a return. Under it, what it does now and until when.">
        <div className="grid gap-sp-5 lg:grid-cols-2">
          <Cell label="pickup" data-cell="pickup">
            <CodeTicket {...HELD} />
          </Cell>
          <Cell label="pickup, the time has ended (not yet settled)" data-cell="late">
            <CodeTicket {...LATE} />
          </Cell>
          <Cell label="return" data-cell="return">
            <CodeTicket {...RETURN} />
          </Cell>
          <Cell label="closed: the sale is complete" data-cell="completed">
            <CodeTicket {...COMPLETED} />
          </Cell>
          <Cell label="closed: refunded" data-cell="refunded">
            <CodeTicket {...REFUNDED} />
          </Cell>
        </div>
      </Section>

      <Section id="seller" title="The seller's code" intro="Opens the listing's locker to drop the item off, while the listing is live.">
        <div className="grid gap-sp-5 lg:grid-cols-2">
          <Cell label="drop-off" data-cell="dropoff">
            <CodeTicket {...DROPOFF} />
          </Cell>
          <Cell label="waiting: a draft listing" data-cell="waiting">
            <CodeTicket {...WAITING} />
          </Cell>
          <Cell label="closed: sold" data-cell="sold">
            <CodeTicket {...SOLD} />
          </Cell>
          <Cell label="md: in a list" data-cell="md">
            <CodeTicket {...DROPOFF} size="md" />
          </Cell>
        </div>
      </Section>

      <Section id="copy" title="Copying" intro="The answer comes at the button: Copied, for two seconds. If the browser refuses, the code is selected.">
        <div className="flex flex-wrap items-center gap-sp-4">
          <Cell label="rest" data-cell="copy-rest">
            <span>
              <CopyCodeButton code={CODE} />
            </span>
          </Cell>
          <Cell label="copied" data-cell="copy-copied">
            <span>
              <CopyCodeButton code={CODE} show="copied" />
            </span>
          </Cell>
          <Cell label="refused" data-cell="copy-failed">
            <span>
              <CopyCodeButton code={CODE} show="failed" />
            </span>
          </Cell>
        </div>
      </Section>

      <Section id="small" title="In a row, and loading">
        <div className="grid gap-sp-5 lg:grid-cols-2">
          <Cell label="in a row" data-cell="inline">
            <span className="flex flex-wrap gap-sp-5">
              <CodeInline code={CODE} />
              <CodeInline code={CODE} tone="muted" />
            </span>
          </Cell>
          <Cell label="the characters alone, md and lg" data-cell="chars">
            <span className="flex flex-wrap items-baseline gap-sp-5">
              <CodeChars code={CODE} size="md" />
              <CodeChars code={CODE} size="lg" />
            </span>
          </Cell>
          <Cell label="loading" data-cell="skeleton">
            <CodeTicketSkeleton />
          </Cell>
          <Cell label="loading, md" data-cell="skeleton-md">
            <CodeTicketSkeleton size="md" />
          </Cell>
        </div>
      </Section>
    </main>
  );
}
