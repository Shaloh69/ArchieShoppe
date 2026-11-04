"use client";

// Reference: design/references/components/receipt-summary/
//
// Harness for the shop's receipts. Order (buyer): ready for pickup, pickup time over, complete, refund
// requested, refunded, part refunded, cancelled, an older order with no recorded split; order (seller);
// refund: requested in full, requested at 75%, approved, part approved, denied; loading; failed (403) and
// offline. Live: ?live=order&id=<orderId> or ?live=refund&id=<refundId> draws the real receipt for the
// signed-in account (GET /api/orders/:id, GET /api/refunds/:id).

import { useEffect, useState, type ReactNode } from "react";

import { LiveReceipt, OrderReceipt, ReceiptSkeleton, RefundReceipt } from "@/components/receipt-summary/receipt-summary";
import { StateBlock, reasonOf, variantOf } from "@/components/state-block/state-block";
import { useAuth } from "@/contexts/auth-context";
import type { ApiItem, ApiOrder, ApiRefund } from "@/lib/api-client";

const NOW = new Date("2026-11-04T10:00:00.000Z");

const ITEM = {
  id: "cmfrm0item0001receiptframe",
  title: "Casio fx-991ES Plus scientific calculator",
  price: "450.00",
  category: "Tech",
  imageUrl: null,
} as unknown as ApiItem;

const ORDER: ApiOrder = {
  id: "cmfrm0ord00001receiptframe",
  itemId: ITEM.id,
  item: ITEM,
  buyerId: "frame-buyer",
  buyer: { id: "frame-buyer", fullName: "Juan Dela Cruz", email: "juan@demo.uclm.edu.ph" },
  sellerId: "frame-seller",
  seller: { id: "frame-seller", fullName: "Maria Santos", email: "maria@demo.uclm.edu.ph" },
  amount: "472.50",
  status: "HELD",
  slotId: "A3",
  personalCode: "K7Q2MX",
  holdEndsAt: "2026-11-05T06:00:00.000Z",
  createdAt: "2026-11-04T06:00:00.000Z",
  events: [
    {
      id: "frame-ev-1",
      event: "ORDER_CREATED",
      actor: "frame-buyer",
      metadata: { basePrice: 450, serviceFee: 22.5, totalAmount: 472.5 },
      createdAt: "2026-11-04T06:00:00.000Z",
    },
  ],
};

const at = (status: string, extra: Partial<ApiOrder> = {}): ApiOrder => ({ ...ORDER, status, ...extra });

const REFUND: ApiRefund = {
  id: "cmfrm0ref00001receiptframe",
  orderId: ORDER.id,
  buyerId: ORDER.buyerId,
  sellerId: ORDER.sellerId,
  amount: "472.50",
  policy: "FULL",
  buyerRefundAmount: "472.50",
  sellerFeeAmount: "0.00",
  status: "REQUESTED",
  requestedAt: "2026-11-04T08:00:00.000Z",
  order: at("REFUND_REQUESTED"),
};

const PARTIAL: ApiRefund = { ...REFUND, policy: "PARTIAL", buyerRefundAmount: "354.38", sellerFeeAmount: "118.13", requestedAt: "2026-11-04T20:00:00.000Z" };

function Frame({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-sp-3" data-frame={id}>
      <span className="type-caption text-paper-11">{label}</span>
      {children}
    </div>
  );
}

function Failed({ error }: { error: unknown }) {
  return <StateBlock variant={variantOf(error)} title="This receipt did not load" reason={reasonOf(error)} action={{ label: "Try again", onClick: () => {} }} data-receipt="failed" />;
}

function LiveCell({ kind, id }: { kind: "order" | "refund"; id: string }) {
  const { user, loading } = useAuth();
  if (loading) return <p className="type-body-sm text-paper-11">Reading who is signed in…</p>;
  if (!user) return <p className="type-body-sm" data-live-receipt-cell="out">Nobody is signed in.</p>;
  return (
    <div data-live-receipt-cell="in">
      <LiveReceipt kind={kind} id={id} />
    </div>
  );
}

export default function ReceiptSummaryHarness() {
  const [live, setLive] = useState<{ kind: string | null; id: string }>({ kind: null, id: "" });
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    setLive({ kind: q.get("live"), id: q.get("id") ?? "" });
  }, []);

  return (
    <main data-harness-ready className="surface-default min-h-screen px-sp-4 py-sp-8 text-paper-12">
      <header className="mb-sp-7 max-w-3xl">
        <p className="type-body-sm mb-sp-2 font-semibold uppercase tracking-wide text-paper-11">Shop components</p>
        <h1 className="type-title-1 mb-sp-3">Receipts</h1>
        <p className="type-body text-paper-11">
          What an order cost and where it stands, and what a refund gives back. Every figure is read from the order and
          the refund as the API keeps them.
        </p>
      </header>

      {live.kind === "order" || live.kind === "refund" ? (
        <section aria-labelledby="live" className="mb-sp-8">
          <h2 id="live" className="type-title-2 mb-sp-4">
            Live: the real API
          </h2>
          <LiveCell kind={live.kind} id={live.id} />
        </section>
      ) : (
        <section aria-labelledby="states" className="mb-sp-8">
          <h2 id="states" className="type-title-2 mb-sp-4">
            States
          </h2>
          <div className="grid gap-sp-8">
            <Frame id="held" label="order, buyer: paid, ready for pickup">
              <OrderReceipt order={ORDER} now={NOW} />
            </Frame>
            <Frame id="late" label="order, buyer: the pickup time is over">
              <OrderReceipt order={at("HELD", { holdEndsAt: "2026-11-04T09:00:00.000Z" })} now={NOW} />
            </Frame>
            <Frame id="completed" label="order, buyer: complete">
              <OrderReceipt order={at("COMPLETED")} now={NOW} />
            </Frame>
            <Frame id="refund-requested" label="order, buyer: refund requested (the return code)">
              <OrderReceipt order={at("REFUND_REQUESTED")} now={NOW} />
            </Frame>
            <Frame id="refunded" label="order, buyer: refunded">
              <OrderReceipt order={at("REFUNDED")} now={NOW} />
            </Frame>
            <Frame id="partial" label="order, buyer: part refunded">
              <OrderReceipt order={at("PARTIAL_REFUND")} now={NOW} />
            </Frame>
            <Frame id="cancelled" label="order, buyer: cancelled">
              <OrderReceipt order={at("CANCELLED")} now={NOW} />
            </Frame>
            <Frame id="old" label="order, buyer: older order with no recorded split (the item price, as the server settles it)">
              <OrderReceipt order={at("HELD", { events: [] })} now={NOW} />
            </Frame>
            <Frame id="seller" label="order, seller: no pickup code, what the seller receives">
              <OrderReceipt order={{ ...ORDER, personalCode: undefined }} viewer="seller" now={NOW} />
            </Frame>
            <Frame id="refund-full" label="refund: requested within 12 hours (full)">
              <RefundReceipt refund={REFUND} now={NOW} />
            </Frame>
            <Frame id="refund-partial" label="refund: requested 12 to 24 hours after (75%)">
              <RefundReceipt refund={PARTIAL} now={NOW} />
            </Frame>
            <Frame id="refund-approved" label="refund: approved">
              <RefundReceipt refund={{ ...REFUND, status: "APPROVED", processedAt: "2026-11-04T09:30:00.000Z", order: at("REFUNDED") }} now={NOW} />
            </Frame>
            <Frame id="refund-part-approved" label="refund: part approved">
              <RefundReceipt refund={{ ...PARTIAL, status: "PARTIAL_APPROVED", processedAt: "2026-11-04T21:00:00.000Z", order: at("PARTIAL_REFUND") }} now={NOW} />
            </Frame>
            <Frame id="refund-denied" label="refund: denied, past 24 hours">
              <RefundReceipt
                refund={{ ...REFUND, policy: "DENY", buyerRefundAmount: "0.00", sellerFeeAmount: "472.50", status: "DENIED", processedAt: "2026-11-05T07:00:00.000Z", order: at("COMPLETED") }}
                now={NOW}
              />
            </Frame>
            <Frame id="loading" label="loading">
              <ReceiptSkeleton />
            </Frame>
            <Frame id="failed" label="failed: not your order (403)">
              <Failed error={Object.assign(new Error("Access denied"), { status: 403 })} />
            </Frame>
            <Frame id="offline" label="offline">
              <Failed error={Object.assign(new Error("Failed to fetch"), { status: 0 })} />
            </Frame>
          </div>
        </section>
      )}
    </main>
  );
}
