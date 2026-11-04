"use client";

// Reference: design/references/components/receipt-summary/
//
// The receipt for an order and for a refund. The result first: a status, the outcome in words and the
// figure large, then label/value rows in two groups split by a dashed rule, one help line and one action
// (Transaction Details, ref-01). The item with its photo tile and a tinted money block whose total is the
// largest line (Order Summary, ref-02). Every figure is read from the API: the split from the order's
// ORDER_CREATED event, as charged (orderService.createOrder); for an older order without it, the item
// price, exactly as the server settles it (orderService.saleSplit). Styles in receipt-summary.css.

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

import { Button } from "@/components/button/button";
import { CodeTicket, formatDeadline, orderTicket } from "@/components/code-display/code-display";
import { ItemPhoto } from "@/components/imagery/item-photo";
import { formatPeso } from "@/components/price/price";
import { StateBlock, reasonOf, variantOf } from "@/components/state-block/state-block";
import { StatusPill } from "@/components/status-pill/status-pill";
import { useAuth } from "@/contexts/auth-context";
import { ordersApi, refundsApi, type ApiOrder, type ApiRefund } from "@/lib/api-client";

import "./receipt-summary.css";

export type ReceiptViewer = "buyer" | "seller";

const num = (v: unknown) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : undefined;
};
const cents = (n: number) => Math.round(n * 100) / 100;

/** What the buyer paid, split: item price + service fee = total. */
export function orderSplit(order: ApiOrder): { base: number; fee: number; total: number } {
  const total = Number(order.amount);
  const meta = order.events?.find((e) => e.event === "ORDER_CREATED")?.metadata ?? null;
  const recorded = num(meta?.basePrice);
  const base = recorded !== undefined && recorded > 0 ? recorded : (num(order.item?.price) ?? total);
  const payout = Math.min(base, total);
  const fee = recorded !== undefined && num(meta?.serviceFee) !== undefined ? num(meta?.serviceFee)! : cents(total - payout);
  return { base: payout, fee, total };
}

const ORDER_TITLE: Record<ReceiptViewer, Record<string, string>> = {
  buyer: {
    HELD: "Paid from your wallet",
    COMPLETED: "Sale complete",
    REFUND_REQUESTED: "Refund requested",
    REFUNDED: "Refunded to your wallet",
    PARTIAL_REFUND: "Part refunded to your wallet",
    CANCELLED: "Cancelled",
  },
  seller: {
    HELD: "Sold: waiting for the buyer",
    COMPLETED: "Sale complete",
    REFUND_REQUESTED: "The buyer asked for a refund",
    REFUNDED: "Refunded to the buyer",
    PARTIAL_REFUND: "Part refunded to the buyer",
    CANCELLED: "Cancelled",
  },
};

const REFUND_TITLE: Record<string, string> = {
  REQUESTED: "Refund requested",
  PROCESSING: "Refund being checked",
  APPROVED: "Refund approved",
  PARTIAL_APPROVED: "Part refund approved",
  DENIED: "Refund denied",
};

const POLICY: Record<string, string> = {
  FULL: "Full refund: asked within 12 hours of buying",
  PARTIAL: "75% back: asked 12 to 24 hours after buying",
  DENY: "No refund: asked more than 24 hours after buying, so the sale stands",
};

// ── pieces ────────────────────────────────────────────────────────────────────

interface Row {
  key: string;
  label: string;
  value: ReactNode;
  mono?: boolean;
}

function Rows({ rows, ...data }: { rows: Row[]; [data: `data-${string}`]: string | undefined }) {
  return (
    <dl className="receipt-rows" {...data}>
      {rows.map((r) => (
        <div key={r.key} data-row={r.key}>
          <dt>{r.label}</dt>
          <dd className={r.mono ? "receipt-mono" : undefined}>{r.value}</dd>
        </div>
      ))}
    </dl>
  );
}

function Money({ lines, total, ...data }: { lines: { key: string; label: string; amount: number }[]; total: { key: string; label: string; amount: number }; [data: `data-${string}`]: string | undefined }) {
  return (
    <div className="receipt-money" {...data}>
      <dl>
        {lines.map((l) => (
          <div key={l.key} data-money={l.key} data-amount={l.amount.toFixed(2)}>
            <dt>{l.label}</dt>
            <dd>{formatPeso(l.amount)}</dd>
          </div>
        ))}
        <div className="receipt-money-total" data-money={total.key} data-amount={total.amount.toFixed(2)}>
          <dt>{total.label}</dt>
          <dd>{formatPeso(total.amount)}</dd>
        </div>
      </dl>
    </div>
  );
}

function ItemLine({ order }: { order: ApiOrder }) {
  const item = order.item;
  return (
    <div className="receipt-item" data-receipt-item="">
      <div className="receipt-item-photo">
        <ItemPhoto src={item?.imageUrl ?? null} title={item?.title ?? "Item"} category={item?.category} ratio="thumb" loading="eager" />
      </div>
      <div className="receipt-item-text">
        <p className="receipt-item-title" data-item-title="">
          {item?.title ?? "Item"}
        </p>
        {item?.category && <p className="type-body-sm receipt-muted">{item.category}</p>}
      </div>
    </div>
  );
}

/** Prints only this receipt: the attribute stays until the browser says printing is over. */
function usePrint() {
  const root = useRef<HTMLElement>(null);
  const print = () => {
    const el = root.current;
    if (!el) return;
    el.setAttribute("data-receipt-printing", "");
    window.addEventListener("afterprint", () => el.removeAttribute("data-receipt-printing"), { once: true });
    window.print();
  };
  return { root, print };
}

function Head({ pill, title, figure, figureLabel }: { pill: ReactNode; title: string; figure: number; figureLabel: string }) {
  return (
    <header className="receipt-head">
      {pill}
      <h2 className="type-title-2 receipt-title" data-receipt-title="">
        {title}
      </h2>
      <p className="receipt-figure-label">{figureLabel}</p>
      <p className="receipt-figure" data-receipt-figure={figure.toFixed(2)}>
        {formatPeso(figure)}
      </p>
    </header>
  );
}

// ── order ─────────────────────────────────────────────────────────────────────

export interface OrderReceiptProps {
  order: ApiOrder;
  viewer?: ReceiptViewer;
  /** For the pickup deadline (the harness passes a fixed time). */
  now?: Date;
  className?: string;
  [data: `data-${string}`]: string | undefined;
}

export function OrderReceipt({ order, viewer = "buyer", now, className = "", ...data }: OrderReceiptProps) {
  const { root, print } = usePrint();
  const split = orderSplit(order);
  const ticket = viewer === "buyer" ? orderTicket(order, now) : null;
  const seller = viewer === "seller";
  const other = seller ? order.buyer?.fullName : order.seller?.fullName;

  // The ticket already names the locker and the deadline when it shows them: no second copy here.
  const first: Row[] = [
    ...(ticket?.slotId ? [] : [{ key: "locker", label: "Locker", value: order.slotId }]),
    ...(other ? [{ key: "person", label: seller ? "Buyer" : "Seller", value: other }] : []),
  ];
  const second: Row[] = [
    { key: "ordered", label: "Ordered", value: formatDeadline(order.createdAt) },
    ...(order.status === "HELD" && order.holdEndsAt && !ticket?.until ? [{ key: "until", label: "Pick up before", value: formatDeadline(order.holdEndsAt) }] : []),
    { key: "id", label: "Order ID", value: order.id, mono: true },
  ];

  return (
    <section
      ref={root}
      className={`receipt ${className}`}
      data-receipt="order"
      data-viewer={viewer}
      data-order-id={order.id}
      data-order-status={order.status}
      aria-label="Order receipt"
      {...data}
    >
      <div className="receipt-main">
        <Head
          pill={<StatusPill kind="order" status={order.status} viewer={viewer} />}
          title={ticket?.state === "late" ? "Pickup time over" : (ORDER_TITLE[viewer][order.status] ?? "Order")}
          figureLabel={seller ? "You receive" : "Total paid"}
          figure={seller ? split.base : split.total}
        />
        <ItemLine order={order} />
        {seller ? (
          <Money
            data-receipt-money=""
            lines={[
              { key: "paid", label: "The buyer paid", amount: split.total },
              { key: "fee", label: "Service fee, kept by UniThrift", amount: split.fee },
            ]}
            total={{ key: "receive", label: "You receive", amount: split.base }}
          />
        ) : (
          <Money
            data-receipt-money=""
            lines={[
              { key: "price", label: "Item price", amount: split.base },
              { key: "fee", label: "Service fee", amount: split.fee },
            ]}
            total={{ key: "total", label: "Total paid", amount: split.total }}
          />
        )}
        <div className="receipt-actions" data-receipt-actions="">
          <Button variant="outline" onClick={print} data-receipt-print="">
            Print receipt
          </Button>
        </div>
      </div>

      <div className="receipt-side">
        {ticket ? (
          <CodeTicket {...ticket} size="md" />
        ) : (
          seller && (
            <p className="type-body-sm receipt-note" data-receipt-nocode="">
              Only the buyer has the pickup code. It opens locker {order.slotId} at the kiosk.
            </p>
          )
        )}
        <Rows rows={first} data-receipt-rows="first" />
        <hr className="receipt-dash" />
        <Rows rows={second} data-receipt-rows="second" />
        <p className="type-body-sm receipt-help" data-receipt-help="">
          {order.status === "HELD" && !seller
            ? "Changed your mind? A refund is full within 12 hours of buying and 75% within 24 hours; after that the sale stands."
            : seller
              ? "Your share reaches your wallet when the buyer picks the item up or the pickup time ends."
              : "Paid from your UniThrift wallet. Questions about this order go to the admin desk at the kiosk."}
        </p>
      </div>
    </section>
  );
}

// ── refund ────────────────────────────────────────────────────────────────────

export interface RefundReceiptProps {
  refund: ApiRefund;
  now?: Date;
  className?: string;
  [data: `data-${string}`]: string | undefined;
}

export function RefundReceipt({ refund, now, className = "", ...data }: RefundReceiptProps) {
  const { root, print } = usePrint();
  const order = refund.order;
  const back = Number(refund.buyerRefundAmount);
  const kept = Number(refund.sellerFeeAmount);
  const total = Number(refund.amount);
  const decided = ["APPROVED", "PARTIAL_APPROVED", "DENIED"].includes(refund.status);
  const approved = refund.status === "APPROVED" || refund.status === "PARTIAL_APPROVED";
  const ticket = order ? orderTicket(order, now) : null;

  const first: Row[] = [
    { key: "policy", label: "Refund rule", value: POLICY[refund.policy] ?? refund.policy },
    ...(order?.slotId && !ticket?.slotId ? [{ key: "locker", label: "Locker", value: order.slotId }] : []),
  ];
  const second: Row[] = [
    { key: "requested", label: "Asked", value: formatDeadline(refund.requestedAt) },
    ...(refund.processedAt ? [{ key: "decided", label: "Decided", value: formatDeadline(refund.processedAt) }] : []),
    { key: "id", label: "Refund ID", value: refund.id, mono: true },
    { key: "order", label: "Order ID", value: refund.orderId, mono: true },
  ];

  return (
    <section
      ref={root}
      className={`receipt ${className}`}
      data-receipt="refund"
      data-refund-id={refund.id}
      data-refund-status={refund.status}
      aria-label="Refund receipt"
      {...data}
    >
      <div className="receipt-main">
        <Head
          pill={<StatusPill kind="refund" status={refund.status} />}
          title={REFUND_TITLE[refund.status] ?? "Refund"}
          figureLabel={approved ? "Back in your wallet" : decided ? "Back to your wallet" : "Back to your wallet if approved"}
          figure={refund.status === "DENIED" ? 0 : back}
        />
        {order && <ItemLine order={order} />}
        <Money
          data-receipt-money=""
          lines={[
            { key: "order", label: "Order total", amount: total },
            // Denied: the sale settles as any other (the seller is paid the item price, the fee stays with
            // UniThrift), so nothing is "kept for the seller" beyond the sale itself.
            refund.status === "DENIED"
              ? { key: "kept", label: "The sale stands", amount: total }
              : { key: "kept", label: "Kept for the seller", amount: kept },
          ]}
          total={{ key: "back", label: "Back to your wallet", amount: refund.status === "DENIED" ? 0 : back }}
        />
        <div className="receipt-actions" data-receipt-actions="">
          <Button variant="outline" onClick={print} data-receipt-print="">
            Print receipt
          </Button>
        </div>
      </div>

      <div className="receipt-side">
        {ticket && <CodeTicket {...ticket} size="md" />}
        <Rows rows={first} data-receipt-rows="first" />
        <hr className="receipt-dash" />
        <Rows rows={second} data-receipt-rows="second" />
        <p className="type-body-sm receipt-help" data-receipt-help="">
          {refund.status === "DENIED"
            ? "The sale stands, so the seller is paid. Nothing comes back to your wallet."
            : approved
              ? "The amount is in your wallet now. The item goes back on sale."
              : "Put the item back in its locker with the return code. An admin checks the photos and decides."}
        </p>
      </div>
    </section>
  );
}

// ── loading ───────────────────────────────────────────────────────────────────

export function ReceiptSkeleton() {
  return (
    <div className="receipt" data-receipt="loading" aria-busy="true" aria-label="Loading the receipt">
      <div className="receipt-main">
        <span className="receipt-bar" style={{ width: 120, height: 24 }} />
        <span className="receipt-bar" style={{ width: "70%", height: 28 }} />
        <span className="receipt-bar" style={{ width: 160, height: 40 }} />
        <span className="receipt-bar" style={{ width: "100%", height: 120 }} />
      </div>
      <div className="receipt-side">
        {[0, 1, 2, 3, 4].map((i) => (
          <span key={i} className="receipt-bar" style={{ width: "100%", height: 20 }} />
        ))}
      </div>
    </div>
  );
}

// ── live ──────────────────────────────────────────────────────────────────────

/** Reads GET /api/orders/:id or GET /api/refunds/:id for the signed-in account and draws its receipt. */
export function LiveReceipt({ kind, id }: { kind: "order" | "refund"; id: string }) {
  const { user } = useAuth();
  const [order, setOrder] = useState<ApiOrder>();
  const [refund, setRefund] = useState<ApiRefund>();
  const [error, setError] = useState<unknown>();
  const [retrying, setRetrying] = useState(false);

  const load = useCallback(async () => {
    try {
      if (kind === "order") setOrder((await ordersApi.getById(id)).order);
      else setRefund((await refundsApi.getById(id)).refund);
      setError(undefined);
    } catch (e) {
      setError(e);
    }
  }, [kind, id]);
  useEffect(() => {
    void load();
  }, [load]);

  if (error) {
    return (
      <StateBlock
        variant={variantOf(error)}
        title="This receipt did not load"
        reason={reasonOf(error)}
        action={{
          label: "Try again",
          busy: retrying,
          onClick: () => {
            setRetrying(true);
            void load().finally(() => setRetrying(false));
          },
        }}
        data-receipt="failed"
      />
    );
  }
  if (kind === "order" && order) return <OrderReceipt order={order} viewer={user?.id === order.sellerId ? "seller" : "buyer"} data-live-receipt="" />;
  if (kind === "refund" && refund) return <RefundReceipt refund={refund} data-live-receipt="" />;
  return <ReceiptSkeleton />;
}
