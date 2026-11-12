"use client";

// Reference: design/references/pages/admin-order-id/
//
// NEW /orders/[id] (Phase 5E E11.7b), from the template (CLAUDE.md §1 rule 2a): the refund review's head and timeline
// (components/event-timeline), the orders list's people and plate, status-pill, price, state-block, skeletons. Everything an admin
// reads about one order: both people, the item, the locker, the money and the clock, the order's own events, its refund and its
// problem reports. The pickup and seller codes are never in the response, so they are nowhere on this page.

import { useCallback, useEffect, useState } from "react";

import { Button } from "@/components/button/button";
import { EventTimeline, formatWhen, type EventStep } from "@/components/event-timeline/event-timeline";
import { formatPeso } from "@/components/price/price";
import { Bone, SkeletonGroup } from "@/components/skeleton/skeleton";
import { StateBlock, reasonOf, variantOf } from "@/components/state-block/state-block";
import { StatusPill } from "@/components/status-pill/status-pill";
import { orderDetailApi, type AdminOrderDetail } from "@/lib/api-client";

import "../subscriptions-admin/subscriptions-admin.css";
import "./order-detail-admin.css";

type State = { kind: "loading" } | { kind: "failed"; error: unknown } | { kind: "ready"; d: AdminOrderDetail };

const EVENT_WORD: Record<string, string> = {
  ORDER_CREATED: "Order placed and paid",
  ORDER_COMPLETED: "Sale completed, seller paid",
  ORDER_CANCELLED: "Order cancelled",
  ORDER_CONFIRMED: "Buyer confirmed all good",
  PICKED_UP: "Buyer opened the locker",
  REFUND_REQUESTED: "Refund requested",
  REFUND_APPROVED: "Refund approved",
  REFUND_DENIED: "Refund denied",
  ITEM_RETURNED: "Item returned to the locker",
};
const words = (e: string) => EVENT_WORD[e] ?? e.toLowerCase().replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());

function steps(d: AdminOrderDetail): EventStep[] {
  return d.order.events.map((e) => ({
    key: e.id,
    title: words(e.event),
    by: e.actor,
    at: e.createdAt,
    text: "",
    tone: /CANCEL|DENIED/.test(e.event) ? "caution" : "done",
    icon: /CANCEL|DENIED/.test(e.event) ? "cancelled" : "success",
  }));
}

export function OrderDetailAdmin({ id }: { id: string }) {
  const [state, setState] = useState<State>({ kind: "loading" });
  const load = useCallback(async () => {
    try {
      setState({ kind: "ready", d: await orderDetailApi.get(id) });
    } catch (error) {
      setState({ kind: "failed", error });
    }
  }, [id]);
  useEffect(() => {
    setState({ kind: "loading" });
    void load();
  }, [load]);

  return (
    <article className="subs od" data-order-detail={state.kind}>
      <p>
        <a href="/orders" className="subs-user">
          ← All orders
        </a>
      </p>
      {state.kind === "loading" && (
        <SkeletonGroup label="Loading the order" className="subs-list">
          <Bone shape="block" w="100%" h="8rem" />
          <Bone shape="block" w="100%" h="12rem" />
        </SkeletonGroup>
      )}
      {state.kind === "failed" && (
        <StateBlock
          variant={variantOf(state.error)}
          title={(state.error as { status?: number })?.status === 404 ? "This order does not exist" : "The order did not load"}
          reason={reasonOf(state.error)}
          action={{ label: "Try again", onClick: () => void load() }}
        />
      )}
      {state.kind === "ready" && <Body d={state.d} />}
    </article>
  );
}

function Body({ d }: { d: AdminOrderDetail }) {
  const o = d.order;
  const qty = o.quantity && o.quantity > 1 ? o.quantity : null;
  return (
    <>
      <header className="subs-head od-head">
        <div>
          <h1 className="subs-h1" data-od-title="">
            {o.item.title}
            {qty ? <span className="subs-muted tnum"> × {qty}</span> : null}
          </h1>
          <p className="subs-muted tnum">Order {o.id}</p>
        </div>
        <StatusPill kind="order" status={o.status} />
      </header>

      <dl className="od-facts" data-od-facts="">
        <div>
          <dt>Paid by the buyer</dt>
          <dd className="tnum" data-od-amount="">{formatPeso(Number(o.amount))}</dd>
        </div>
        <div>
          <dt>Locker</dt>
          <dd>{o.slotId}</dd>
        </div>
        <div>
          <dt>Placed</dt>
          <dd>{formatWhen(o.createdAt)}</dd>
        </div>
        <div>
          <dt>{o.pickedUpAt ? "Picked up" : "Pick up by"}</dt>
          <dd data-od-clock="">{o.pickedUpAt ? formatWhen(o.pickedUpAt) : formatWhen(o.holdEndsAt)}</dd>
        </div>
        {o.pickedUpAt && (
          <div>
            <dt>Inspection ends</dt>
            <dd>{formatWhen(o.holdEndsAt)}</dd>
          </div>
        )}
        <div>
          <dt>Locker openings</dt>
          <dd className="tnum">
            {d.openings}{" "}
            <a href={`/openings?review=all&slotId=${o.slotId}`} className="subs-user">
              see them
            </a>
          </dd>
        </div>
      </dl>

      <section className="od-people" aria-label="The two people">
        <p data-od-buyer="">
          <span className="subs-muted">Buyer</span> <a href={`/users?user=${o.buyer.id}`} className="subs-user">{o.buyer.fullName}</a> <span className="subs-muted">{o.buyer.email}</span>
        </p>
        <p data-od-seller="">
          <span className="subs-muted">Seller</span> <a href={`/users?user=${o.seller.id}`} className="subs-user">{o.seller.fullName}</a> <span className="subs-muted">{o.seller.email}</span>
        </p>
      </section>

      {o.refund && (
        <section className="od-block" data-od-refund={o.refund.status}>
          <h2 className="od-h2">Refund</h2>
          <p>
            <StatusPill kind="refund" status={o.refund.status} size="sm" /> {o.refund.policy.toLowerCase()} policy, buyer gets{" "}
            <span className="tnum">{formatPeso(Number(o.refund.buyerRefundAmount))}</span>, seller charged{" "}
            <span className="tnum">{formatPeso(Number(o.refund.sellerFeeAmount))}</span>
          </p>
          {o.refund.reason && <p className="subs-muted">&ldquo;{o.refund.reason}&rdquo;</p>}
          <Button size="sm" variant="secondary" onClick={() => (window.location.href = `/refunds/${o.refund!.id}`)} data-od-refund-link="">
            Open the return review
          </Button>
        </section>
      )}

      {d.problemReports.length > 0 && (
        <section className="od-block" data-od-reports={d.problemReports.length}>
          <h2 className="od-h2">Problem reports</h2>
          <ul className="od-list">
            {d.problemReports.map((r) => (
              <li key={r.id}>
                From the {r.side === "SELLER" ? "seller" : "buyer"}: {r.reason.toLowerCase().replace(/_/g, " ")} ·{" "}
                <span className="subs-muted">{r.status.toLowerCase()}</span>
              </li>
            ))}
          </ul>
          <a href="/problem-reports" className="subs-user">
            Open the reports queue
          </a>
        </section>
      )}

      <section className="od-block" data-od-events={o.events.length}>
        <h2 className="od-h2">What happened</h2>
        {o.events.length === 0 ? <p className="subs-muted">No events recorded.</p> : <EventTimeline steps={steps(d)} label="Order history" />}
      </section>
    </>
  );
}
