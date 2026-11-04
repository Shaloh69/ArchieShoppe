"use client";

// Reference: design/references/components/order-timeline/
//
// Harness for the shop's order timeline. Buyer: paid and waiting for pickup, the pickup time over,
// completed by an admin, completed when the hold ran out, refund asked, refunded, part refunded, refund
// denied automatically (past 24 h), refund denied by an admin, cancelled. Seller: waiting for pickup,
// complete. Loading and failed. Live: ?live=order&id=<orderId> draws the real history for the signed-in
// account (GET /api/orders/:id).

import { useEffect, useState, type ReactNode } from "react";

import { LiveOrderTimeline, OrderTimeline, OrderTimelineSkeleton } from "@/components/order-timeline/order-timeline";
import { StateBlock } from "@/components/state-block/state-block";
import { useAuth } from "@/contexts/auth-context";
import type { ApiItem, ApiOrder, ApiOrderEvent, ApiRefund } from "@/lib/api-client";

const NOW = new Date("2026-11-04T10:00:00.000Z");

const ITEM = { id: "cmfrm0item0001timelineframe", title: "Casio fx-991ES Plus scientific calculator", price: "450.00", category: "Tech", imageUrl: null } as unknown as ApiItem;

const CREATED: ApiOrderEvent = {
  id: "ev-created",
  event: "ORDER_CREATED",
  actor: "frame-buyer",
  metadata: { basePrice: 450, serviceFee: 22.5, totalAmount: 472.5 },
  createdAt: "2026-11-04T06:00:00.000Z",
};
const done = (event: string, actor: string, createdAt: string): ApiOrderEvent => ({ id: `ev-${event}-${createdAt}`, event, actor, createdAt });

const ORDER: ApiOrder = {
  id: "cmfrm0ord00001timelineframe",
  itemId: ITEM.id,
  item: ITEM,
  buyerId: "frame-buyer",
  sellerId: "frame-seller",
  amount: "472.50",
  status: "HELD",
  slotId: "A3",
  personalCode: "K7Q2MX",
  holdEndsAt: "2026-11-05T06:00:00.000Z",
  createdAt: "2026-11-04T06:00:00.000Z",
  events: [CREATED],
};

const REFUND: ApiRefund = {
  id: "cmfrm0ref00001timelineframe",
  orderId: ORDER.id,
  buyerId: ORDER.buyerId,
  sellerId: ORDER.sellerId,
  amount: "472.50",
  policy: "FULL",
  buyerRefundAmount: "472.50",
  sellerFeeAmount: "0.00",
  status: "REQUESTED",
  requestedAt: "2026-11-04T08:00:00.000Z",
};

const at = (status: string, extra: Partial<ApiOrder> = {}): ApiOrder => ({ ...ORDER, status, ...extra });

function Frame({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-sp-3" data-frame={id}>
      <span className="type-caption text-paper-11">{label}</span>
      {children}
    </div>
  );
}

function LiveCell({ id }: { id: string }) {
  const { user, loading } = useAuth();
  if (loading) return <p className="type-body-sm text-paper-11">Reading who is signed in…</p>;
  if (!user) return <p className="type-body-sm" data-live-timeline-cell="out">Nobody is signed in.</p>;
  return (
    <div data-live-timeline-cell="in">
      <LiveOrderTimeline id={id} />
    </div>
  );
}

export default function OrderTimelineHarness() {
  const [live, setLive] = useState<{ kind: string | null; id: string }>({ kind: null, id: "" });
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    setLive({ kind: q.get("live"), id: q.get("id") ?? "" });
  }, []);

  return (
    <main data-harness-ready className="surface-default min-h-screen px-sp-4 py-sp-8 text-paper-12">
      <header className="mb-sp-7 max-w-3xl">
        <p className="type-body-sm mb-sp-2 font-semibold uppercase tracking-wide text-paper-11">Shop components</p>
        <h1 className="type-title-1 mb-sp-3">Order timeline</h1>
        <p className="type-body text-paper-11">
          What happened to an order, in order: each step the API recorded, and the one still to come.
        </p>
      </header>

      {live.kind === "order" ? (
        <section aria-labelledby="live" className="mb-sp-8">
          <h2 id="live" className="type-title-2 mb-sp-4">
            Live: the real API
          </h2>
          <LiveCell id={live.id} />
        </section>
      ) : (
        <section aria-labelledby="states" className="mb-sp-8">
          <h2 id="states" className="type-title-2 mb-sp-4">
            States
          </h2>
          <div className="grid gap-sp-8 md:grid-cols-2">
            <Frame id="held" label="buyer: paid, waiting for pickup">
              <OrderTimeline order={ORDER} now={NOW} />
            </Frame>
            <Frame id="late" label="buyer: the pickup time is over">
              <OrderTimeline order={at("HELD", { holdEndsAt: "2026-11-04T09:00:00.000Z" })} now={NOW} />
            </Frame>
            <Frame id="completed-admin" label="buyer: completed by an admin">
              <OrderTimeline order={at("COMPLETED", { events: [CREATED, done("ORDER_COMPLETED", "frame-admin", "2026-11-04T09:00:00.000Z")] })} now={NOW} />
            </Frame>
            <Frame id="completed-auto" label="buyer: completed when the hold ran out">
              <OrderTimeline order={at("COMPLETED", { events: [CREATED, done("HOLD_EXPIRED_AUTO_COMPLETE", "SYSTEM", "2026-11-05T06:04:00.000Z")] })} now={NOW} />
            </Frame>
            <Frame id="refund-asked" label="buyer: refund asked, waiting for an admin">
              <OrderTimeline order={at("REFUND_REQUESTED", { refund: REFUND })} now={NOW} />
            </Frame>
            <Frame id="refunded" label="buyer: refunded">
              <OrderTimeline order={at("REFUNDED", { refund: { ...REFUND, status: "APPROVED", processedAt: "2026-11-04T09:30:00.000Z" } })} now={NOW} />
            </Frame>
            <Frame id="partial" label="buyer: part refunded (75%)">
              <OrderTimeline
                order={at("PARTIAL_REFUND", {
                  refund: { ...REFUND, policy: "PARTIAL", buyerRefundAmount: "354.38", sellerFeeAmount: "118.13", status: "PARTIAL_APPROVED", requestedAt: "2026-11-04T20:00:00.000Z", processedAt: "2026-11-04T21:00:00.000Z" },
                })}
                now={NOW}
              />
            </Frame>
            <Frame id="denied-auto" label="buyer: refund asked past 24 hours, denied automatically">
              <OrderTimeline
                order={at("COMPLETED", {
                  refund: { ...REFUND, policy: "DENY", buyerRefundAmount: "0.00", sellerFeeAmount: "472.50", status: "DENIED", requestedAt: "2026-11-05T07:00:00.000Z" },
                  events: [CREATED, done("ORDER_COMPLETED", "SYSTEM", "2026-11-05T07:00:01.000Z")],
                })}
                now={NOW}
              />
            </Frame>
            <Frame id="denied-admin" label="buyer: refund denied by an admin">
              <OrderTimeline
                order={at("COMPLETED", {
                  refund: { ...REFUND, status: "DENIED", processedAt: "2026-11-04T09:30:00.000Z" },
                  events: [CREATED, done("ORDER_COMPLETED", "frame-admin", "2026-11-04T09:30:01.000Z")],
                })}
                now={NOW}
              />
            </Frame>
            <Frame id="cancelled" label="buyer: cancelled">
              <OrderTimeline order={at("CANCELLED")} now={NOW} />
            </Frame>
            <Frame id="seller-held" label="seller: waiting for the buyer">
              <OrderTimeline order={{ ...ORDER, personalCode: undefined }} viewer="seller" now={NOW} />
            </Frame>
            <Frame id="seller-completed" label="seller: complete">
              <OrderTimeline order={at("COMPLETED", { personalCode: undefined, events: [CREATED, done("ORDER_COMPLETED", "frame-admin", "2026-11-04T09:00:00.000Z")] })} viewer="seller" now={NOW} />
            </Frame>
            <Frame id="loading" label="loading">
              <OrderTimelineSkeleton />
            </Frame>
            <Frame id="failed" label="failed: not your order (403)">
              <StateBlock variant="error" title="The order history did not load" reason="Access denied" action={{ label: "Try again", onClick: () => {} }} data-timeline="failed" />
            </Frame>
          </div>
        </section>
      )}
    </main>
  );
}
