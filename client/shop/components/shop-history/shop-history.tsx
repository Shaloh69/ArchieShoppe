"use client";

// Reference: design/references/pages/shop-history/ (reuses the shop-home pair, owner 2026-11-05) and the gated template items
// components/tabs, status-pill, code-display, review-card, state-block, loading/skeletons, receipt-summary.
//
// Orders: Purchases and Sales as tabs (the URL's ?tab=), each order a card with its status in the viewer's words, what was paid
// or earned, the pickup ticket (purchases that are held) and the actions its status allows: request a refund, rate the seller.
// Phase 5E E11.19 (owner 2026-11-11): cancel an order waiting for pickup, free, the money back (components/modal ConfirmDialog).

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

import { Button, ButtonLink } from "@/components/button/button";
import { CodeTicket, formatDeadline, orderTicket } from "@/components/code-display/code-display";
import { Icon } from "@/components/icon/icon";
import { ItemPhoto } from "@/components/imagery/item-photo";
import { SiteNav } from "@/components/nav/nav";
import { formatPeso } from "@/components/price/price";
import { ConfirmDialog } from "@/components/modal/modal";
import { LiveWriteReview } from "@/components/review-card/review-card";
import { ListSkeleton } from "@/components/skeleton/skeleton";
import { StateBlock, reasonOf, variantOf } from "@/components/state-block/state-block";
import { StatusPill } from "@/components/status-pill/status-pill";
import { TabPanel, Tabs, useUrlParam } from "@/components/tabs/tabs";
import { useAuth } from "@/contexts/auth-context";
import { REASON_KIND_WORD, ordersApi, type ApiOrder } from "@/lib/api-client";

import "./shop-history.css";

const TABS = ["purchases", "sales"] as const;
type Tab = (typeof TABS)[number];

const day = (iso: string) => new Date(iso).toLocaleDateString("en-PH", { month: "short", day: "numeric", year: "numeric", timeZone: "Asia/Manila" });

type Load = { kind: "loading" } | { kind: "ready"; orders: ApiOrder[]; total: number } | { kind: "failed"; error: unknown };

function useOrders(tab: Tab, enabled: boolean) {
  const [state, setState] = useState<Load>({ kind: "loading" });
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!enabled) return;
    let live = true;
    setState({ kind: "loading" });
    (tab === "sales" ? ordersApi.mySales({ limit: "50" }) : ordersApi.myPurchases({ limit: "50" })).then(
      (r) => live && setState({ kind: "ready", orders: r.orders, total: r.total }),
      (error) => live && setState({ kind: "failed", error }),
    );
    return () => {
      live = false;
    };
  }, [tab, enabled, n]);
  return { state, retry: () => setN((x) => x + 1) };
}

/**
 * What a sale pays the seller, by the server's own rule (orderService.saleSplit): the item price recorded on the order when
 * the buyer paid, else the item's price. Never the order amount: that includes the buyer's service fee. null when neither is
 * in the response.
 */
export function sellerPayout(order: ApiOrder): string | null {
  const created = order.events?.find((e) => e.event === "ORDER_CREATED");
  const recorded = Number((created?.metadata as { basePrice?: unknown } | null | undefined)?.basePrice);
  if (Number.isFinite(recorded) && recorded > 0) return recorded.toFixed(2);
  const price = Number(order.item?.price);
  return Number.isFinite(price) && price > 0 ? price.toFixed(2) : null;
}

/** The seller's money line, in the words of where the sale stands. Refunds name no amount: the split is the admin's decision. */
function SaleLine({ order }: { order: ApiOrder }) {
  const payout = sellerPayout(order);
  const amount = payout ? <span className="font-semibold tnum">{formatPeso(Number(payout))}</span> : null;
  switch (order.status) {
    case "COMPLETED":
      return amount ? <>{amount} <span className="text-paper-11">paid to your wallet</span></> : <span className="text-paper-11">Paid to your wallet</span>;
    case "CANCELLED":
      return <span className="text-paper-11">Cancelled before pickup: nothing was paid out</span>;
    case "REFUNDED":
    case "PARTIAL_REFUND":
      return <span className="text-paper-11">The buyer returned it for a refund</span>;
    case "REFUND_REQUESTED":
      return <span className="text-paper-11">The buyer asked for a refund: an admin decides</span>;
    default:
      return amount ? <>{amount} <span className="text-paper-11">is yours when the buyer collects it</span></> : <span className="text-paper-11">Yours when the buyer collects it</span>;
  }
}

/**
 * Where a return stands (Phase 5E E1.4, docs/decisions/return-deadline.md), for both sides of the sale: waiting for the item with
 * the deadline from the API, back in the locker and being checked, or closed because it never came back. Decided refunds say it
 * in the status pill and the money line already, so they get no line here.
 */
export function returnLine(order: ApiOrder, buying: boolean): { tone: "caution" | "notice"; text: string; key: string } | null {
  const r = order.refund;
  if (!r) return null;
  if (r.status === "REQUESTED" && order.status === "REFUND_REQUESTED") {
    const by = r.returnDeadline ? formatDeadline(r.returnDeadline) : null;
    return {
      key: "waiting",
      tone: "caution",
      text: buying
        ? by
          ? `Bring it back to locker ${order.slotId} by ${by}. If it is not back by then, the refund closes and the sale stands.`
          : `Bring it back to locker ${order.slotId} with the return code below.`
        : by
          ? `The buyer has until ${by} to put it back in locker ${order.slotId}.`
          : `Waiting for the buyer to put it back in locker ${order.slotId}.`,
    };
  }
  if (r.status === "PROCESSING") {
    return {
      key: "checking",
      tone: "notice",
      text: buying ? "Returned: an admin is checking it against the drop-off photo." : "It is back in its locker: an admin is checking it.",
    };
  }
  if (r.status === "DENIED" && r.adminNotes === "Not returned in time") {
    return {
      key: "expired",
      tone: "caution",
      text: buying ? "The refund closed: the item was not returned in time, so the sale stands." : "The buyer did not return it in time, so the sale stands.",
    };
  }
  return null;
}

function ReturnLine({ order, buying }: { order: ApiOrder; buying: boolean }) {
  const line = returnLine(order, buying);
  if (!line) return null;
  return (
    <p className="order-return type-body-sm" data-tone={line.tone} data-order-return={line.key}>
      <Icon name={line.tone === "notice" ? "in-progress" : "hold"} size="xs" />
      <span>{line.text}</span>
    </p>
  );
}

/**
 * Phase 5E E11.1 / E11.2 (owner 2026-11-10: "Refunds dont actually show why"): the refund's reason, to the buyer who wrote it and to
 * the seller it is about, and the admin's decision note once decided ("not returned in time" has its own return line).
 */
function RefundWhy({ order, buying }: { order: ApiOrder; buying: boolean }) {
  const r = order.refund;
  if (!r) return null;
  const decided = r.status !== "REQUESTED" && r.status !== "PROCESSING";
  const note = decided && r.adminNotes && r.adminNotes !== "Not returned in time" ? r.adminNotes : null;
  if (!r.reason && !note) return null;
  return (
    <div className="order-why type-body-sm" data-order-why={order.id}>
      {r.reason && (
        <p data-order-why-reason="">
          <span className="order-why-label">{buying ? "You asked for a refund" : "The buyer asked for a refund"}</span>
          {r.reasonKind ? <> &middot; {REASON_KIND_WORD[r.reasonKind]}</> : null}: &ldquo;{r.reason}&rdquo;
          {r.evidence && r.evidence.length > 0 ? ` (${r.evidence.length} photo${r.evidence.length === 1 ? "" : "s"} or video${r.evidence.length === 1 ? "" : "s"} sent)` : ""}
        </p>
      )}
      {note && (
        <p data-order-why-decision="">
          <span className="order-why-label">Admin&apos;s decision</span>: &ldquo;{note}&rdquo;
        </p>
      )}
    </div>
  );
}

function OrderCard({ order, tab, onChanged }: { order: ApiOrder; tab: Tab; onChanged: () => void }) {
  const [cancelling, setCancelling] = useState(false);
  const buying = tab === "purchases";
  const ticket = buying ? orderTicket(order) : null;
  const item = order.item;
  const other = buying ? order.seller : order.buyer;
  const canRefund = buying && order.status === "HELD" && !order.refund;
  const canReview = buying && order.status === "COMPLETED" && !order.review;
  return (
    <li className="order surface-raised" data-order={order.id} data-status={order.status}>
      <div className="order-photo">
        <ItemPhoto src={item?.imageUrl ?? null} title={item?.title ?? "Item"} category={item?.category} ratio="thumb" />
      </div>
      <div className="order-text">
        <div className="order-top">
          <h3 className="type-body font-semibold">{item?.title ?? "Item"}</h3>
          <StatusPill kind="order" status={order.status} viewer={buying ? "buyer" : "seller"} size="sm" data-order-status={order.status} />
        </div>
        <p className="type-body-sm text-paper-11">
          {buying ? "Bought from" : "Sold to"} {other?.fullName ?? "a student"} · {day(order.createdAt)}
        </p>
        <p className="type-body-sm" data-order-money={buying ? order.amount : sellerPayout(order) ?? ""}>
          {buying ? (
            <>
              <span className="font-semibold tnum">{formatPeso(Number(order.amount))}</span> <span className="text-paper-11">paid</span>
            </>
          ) : (
            <SaleLine order={order} />
          )}
        </p>
        <ReturnLine order={order} buying={buying} />
        <RefundWhy order={order} buying={buying} />
        {ticket && order.status !== "COMPLETED" && (
          <details className="order-code" open={order.status === "HELD"}>
            <summary className="type-body-sm font-semibold">{order.status === "HELD" ? "Pickup code" : "Return code"}</summary>
            <CodeTicket {...ticket} size="md" />
          </details>
        )}
        {(canRefund || canReview) && (
          <div className="order-actions">
            {canRefund && (
              <ButtonLink href={`/refunds/new?orderId=${order.id}`} size="sm" variant="secondary" data-order-refund="">
                Request a refund
              </ButtonLink>
            )}
            {canRefund && (
              <Button size="sm" variant="ghost" onClick={() => setCancelling(true)} data-order-cancel="">
                Cancel order
              </Button>
            )}
            {canReview && (
              <details className="order-review" data-order-review="">
                <summary className="type-body-sm font-semibold">Rate the seller</summary>
                <LiveWriteReview orderId={order.id} />
              </details>
            )}
          </div>
        )}
        {buying && item?.id && order.status === "HELD" && (
          <Link href={`/item/${item.id}`} className="type-body-sm order-link">
            View the listing
          </Link>
        )}
        {canRefund && (
          <ConfirmDialog
            open={cancelling}
            onClose={() => setCancelling(false)}
            title="Cancel this order?"
            confirmLabel="Cancel the order"
            cancelLabel="Keep it"
            tone="danger"
            data-order-cancel-dialog=""
            onConfirm={async () => {
              await ordersApi.cancel(order.id);
              setCancelling(false);
              onChanged();
            }}
          >
            {formatPeso(Number(order.amount))} goes back to your wallet right away, and the pickup code stops working. This is free
            while you have not opened the locker; after that, ask for a refund instead.
          </ConfirmDialog>
        )}
      </div>
    </li>
  );
}

export function ShopHistory() {
  const { user, loading: authLoading } = useAuth();
  const signedIn = !authLoading && !!user;
  const [tab, setTab] = useUrlParam("tab", TABS, "purchases");
  const { state, retry } = useOrders(tab as Tab, signedIn);

  const held = useMemo(() => (state.kind === "ready" && tab === "purchases" ? state.orders.filter((o) => o.status === "HELD").length : 0), [state, tab]);
  const gate = authLoading ? "loading" : !user ? "signed-out" : state.kind;

  return (
    <div className="orders" data-orders-ready={gate}>
      <SiteNav />
      <main className="orders-main" id="main">
        <header>
          <h1 className="type-title-1">Orders</h1>
          <p className="type-body text-paper-11">What you bought, what you sold, and what is waiting at a locker.</p>
        </header>

        {gate === "signed-out" ? (
          <StateBlock variant="empty" title="Log in to see your orders" action={{ label: "Log in", href: "/auth/login?next=/history" }} data-orders-state="signed-out">
            Your purchases, pickup codes and sales are here once you are signed in.
          </StateBlock>
        ) : (
          <>
            <Tabs
              label="Orders"
              idBase="orders"
              value={tab}
              onChange={setTab}
              fit="fill"
              tabs={[
                { key: "purchases", label: "Purchases", count: tab === "purchases" && state.kind === "ready" ? state.total : undefined },
                { key: "sales", label: "Sales", count: tab === "sales" && state.kind === "ready" ? state.total : undefined },
              ]}
            />
            {held > 0 && (
              <p className="orders-held surface-raised type-body-sm" role="status" data-orders-held={held}>
                {held} {held === 1 ? "order is" : "orders are"} ready at a locker. Open the pickup code below at the kiosk.
              </p>
            )}
            <TabPanel idBase="orders" tabKey={tab}>
              {(gate === "loading" || state.kind === "loading") && <ListSkeleton />}
              {state.kind === "failed" && <StateBlock variant={variantOf(state.error)} title="Your orders did not load" reason={reasonOf(state.error)} action={{ label: "Try again", onClick: retry }} data-orders-state="failed" />}
              {state.kind === "ready" && state.orders.length === 0 && (
                <StateBlock
                  variant="empty"
                  title={tab === "sales" ? "No sales yet" : "No purchases yet"}
                  action={tab === "sales" ? { label: "Sell an item", href: "/sell" } : { label: "Browse items", href: "/browse" }}
                  data-orders-state="empty"
                >
                  {tab === "sales" ? "When a buyer pays for one of your listings it shows up here." : "Pay from your wallet and your pickup code appears here."}
                </StateBlock>
              )}
              {state.kind === "ready" && state.orders.length > 0 && (
                <ul className="orders-list" data-orders-count={state.orders.length}>
                  {state.orders.map((o) => (
                    <OrderCard key={o.id} order={o} tab={tab as Tab} onChanged={retry} />
                  ))}
                </ul>
              )}
            </TabPanel>
          </>
        )}
      </main>
    </div>
  );
}
