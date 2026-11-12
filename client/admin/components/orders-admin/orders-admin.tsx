"use client";

// Reference: design/references/pages/admin-orders/
//
// NEW /orders (Phase 5E E11.7a), from the template (CLAUDE.md §1 rule 2a): the rentals and penalties pages' structure (admin
// /subscriptions, /penalties: head, filters, raised rows with a square plate at the left, here the locker the order waits in),
// components/chip (status chips with how many orders each holds, from the API's `counts`), elements/text-input (SearchField,
// date fields), elements/status-pill (order kind), elements/price, components/state-block, loading/skeletons.
// The list's API row carries the buyer's pickup code (an existing contract, CLAUDE.md §2); this page never renders it.

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";

import { Button } from "@/components/button/button";
import { Chip, ChipGroup } from "@/components/chip/chip";
import { Icon } from "@/components/icon/icon";
import { formatWhen } from "@/components/event-timeline/event-timeline";
import { formatPeso } from "@/components/price/price";
import { Bone, SkeletonGroup } from "@/components/skeleton/skeleton";
import { StateBlock, reasonOf, variantOf } from "@/components/state-block/state-block";
import { StatusPill } from "@/components/status-pill/status-pill";
import { SearchField, TextField } from "@/components/text-field/text-field";
import { ordersApi, type AdminOrderList, type ApiOrder } from "@/lib/api-client";

import "../subscriptions-admin/subscriptions-admin.css";
import "./orders-admin.css";

export const PAGE_SIZE = 20;

type State = { kind: "loading" } | { kind: "failed"; error: unknown } | { kind: "ready"; data: AdminOrderList };

export const ORDER_STATUSES = [
  { value: "ALL", label: "All" },
  { value: "HELD", label: "Ready for pickup" },
  { value: "REFUND_REQUESTED", label: "Refund requested" },
  { value: "COMPLETED", label: "Completed" },
  { value: "REFUNDED", label: "Refunded" },
  { value: "PARTIAL_REFUND", label: "Partly refunded" },
  { value: "CANCELLED", label: "Cancelled" },
] as const;

/** "2026-11-11" (a date input's value, the admin's own day) to the instant that day starts, plus `days`. */
function dayStart(value: string, days = 0) {
  const [y, m, d] = value.split("-").map(Number);
  return new Date(y, m - 1, d + days).toISOString();
}

const plateNo = (slotId: string) => slotId.replace(/^S-0?/, "");

function Row({ o }: { o: ApiOrder }) {
  const qty = o.quantity && o.quantity > 1 ? o.quantity : null;
  return (
    <li className="subs-row ord-row" data-order={o.id} data-status={o.status}>
      <div className="subs-plate" aria-hidden>
        <span className="subs-plate-label">Locker</span>
        <span className="subs-plate-no tnum">{plateNo(o.slotId)}</span>
      </div>
      <div className="subs-text">
        <div className="subs-top">
          <p className="subs-title" data-order-item="">
            <a href={`/orders/${o.id}`} className="subs-user" data-order-open="">
              {o.item?.title ?? "An item"}
            </a>
            {qty ? <span className="subs-muted tnum"> × {qty}</span> : null}
          </p>
          <StatusPill kind="order" status={o.status} size="sm" />
        </div>
        <p className="ord-people" data-order-people="">
          <span>
            <span className="subs-muted">Buyer </span>
            <a href={`/users?user=${o.buyerId}`} className="subs-user">
              {o.buyer?.fullName ?? "Deleted account"}
            </a>
          </span>
          <span>
            <span className="subs-muted">Seller </span>
            <a href={`/users?user=${o.sellerId}`} className="subs-user">
              {o.seller?.fullName ?? "Deleted account"}
            </a>
          </span>
        </p>
        <p className="subs-muted ord-meta">
          <span className="ord-amount tnum">{formatPeso(Number(o.amount))}</span>
          {" · "}bought {formatWhen(o.createdAt)}
          {o.status === "HELD" ? ` · hold ends ${formatWhen(o.holdEndsAt)}` : ""}
          {" · "}
          <span className="tnum" title={o.id}>
            order …{o.id.slice(-6)}
          </span>
        </p>
      </div>
    </li>
  );
}

export function OrdersAdmin() {
  const params = useSearchParams();
  const router = useRouter();
  const status = params.get("status") ?? "ALL";
  const q = params.get("q") ?? "";
  const from = params.get("from") ?? "";
  const to = params.get("to") ?? "";
  const page = Math.max(1, Number(params.get("page")) || 1);
  const [state, setState] = useState<State>({ kind: "loading" });
  const [draft, setDraft] = useState({ q, from, to });
  const [dateError, setDateError] = useState<string | null>(null);
  const requested = useRef<string | null>(null);
  // Once the address shows what was asked for, it is the truth again.
  useEffect(() => {
    if (requested.current === params.toString()) requested.current = null;
  }, [params]);

  useEffect(() => setDraft({ q, from, to }), [q, from, to]);

  const load = useCallback(async () => {
    try {
      const query: Record<string, string> = { limit: String(PAGE_SIZE), page: String(page) };
      if (status !== "ALL") query.status = status;
      if (q) query.q = q;
      if (from) query.from = dayStart(from);
      if (to) query.to = dayStart(to, 1);
      setState({ kind: "ready", data: await ordersApi.adminAll(query) });
    } catch (error) {
      setState({ kind: "failed", error });
    }
  }, [status, q, from, to, page]);

  useEffect(() => {
    setState({ kind: "loading" });
    void load();
  }, [load]);

  const go = (next: Partial<Record<"status" | "q" | "from" | "to" | "page", string>>) => {
    // From the last query this page asked for, not the render's params: router.replace lands asynchronously, so a chip click and
    // a Find in quick succession used to undo each other (the works spec caught Find restoring a status "All" had just cleared).
    const sp = new URLSearchParams(requested.current ?? params.toString());
    for (const [k, v] of Object.entries(next)) {
      if (!v || (k === "status" && v === "ALL") || (k === "page" && v === "1")) sp.delete(k);
      else sp.set(k, v);
    }
    if (!("page" in next)) sp.delete("page");
    requested.current = sp.toString();
    router.replace(`/orders${sp.toString() ? `?${sp}` : ""}`);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (draft.from && draft.to && draft.from > draft.to) {
      setDateError("The first day comes after the last.");
      return;
    }
    setDateError(null);
    go({ q: draft.q.trim(), from: draft.from, to: draft.to });
  };

  const data = state.kind === "ready" ? state.data : null;
  const counts = data?.counts;
  const all = counts ? Object.values(counts).reduce((s, n) => s + n, 0) : undefined;
  const filtered = Boolean(q || from || to);
  const first = data ? (data.page - 1) * data.limit + 1 : 0;
  const last = data ? first + data.orders.length - 1 : 0;

  return (
    <article className="subs ord" data-orders={state.kind}>
      <header className="subs-head">
        <h1 className="subs-h1">Orders</h1>
        <p className="subs-muted">
          Every order: what was bought, from whom, by whom, and where it waits. Pickup codes are never shown here; the buyer has theirs.
        </p>
      </header>

      <form className="ord-search" onSubmit={submit} role="search" aria-label="Find orders" data-orders-search="">
        <SearchField
          label="Search"
          optional
          name="q"
          placeholder="Buyer, seller, item or order number"
          value={draft.q}
          maxLength={100}
          onChange={(e) => setDraft((d) => ({ ...d, q: e.target.value }))}
          data-orders-q=""
        />
        <TextField label="From" name="from" type="date" optional value={draft.from} onChange={(e) => setDraft((d) => ({ ...d, from: e.target.value }))} data-orders-from="" />
        <TextField label="To" name="to" type="date" optional value={draft.to} onChange={(e) => setDraft((d) => ({ ...d, to: e.target.value }))} data-orders-to="" />
        <Button type="submit" variant="secondary" icon="search" data-orders-apply="">
          Find
        </Button>
      </form>
      {dateError && (
        // Its own line under the search row (the field's own error lifted its label out of line with the others at 768).
        <p id="orders-date-error" className="ord-error" role="alert" data-orders-date-error="">
          <Icon name="error" size="sm" /> {dateError}
        </p>
      )}

      <ChipGroup label="Status" layout="scroll" data-orders-status="">
        {ORDER_STATUSES.map((s) => (
          <Chip
            key={s.value}
            pressed={status === s.value}
            count={s.value === "ALL" ? all : counts?.[s.value as keyof typeof counts]}
            onClick={() => go({ status: s.value })}
            data-orders-status-chip={s.value}
          >
            {s.label}
          </Chip>
        ))}
      </ChipGroup>

      {filtered && (
        <p className="subs-scope" data-orders-scope="">
          {q ? <>Matching &ldquo;{q}&rdquo;</> : "All orders"}
          {from || to ? ` · bought ${from ? `from ${from}` : ""}${from && to ? " " : ""}${to ? `to ${to}` : ""}` : ""} ·{" "}
          <button type="button" className="subs-clear" onClick={() => go({ q: "", from: "", to: "" })} data-orders-clear="">
            Clear the search
          </button>
        </p>
      )}

      {state.kind === "loading" && (
        <SkeletonGroup label="Loading the orders" className="subs-list">
          {[0, 1, 2].map((i) => (
            <Bone key={i} shape="block" w="100%" h="7rem" />
          ))}
        </SkeletonGroup>
      )}
      {state.kind === "failed" && (
        <StateBlock variant={variantOf(state.error)} title="The orders did not load" reason={reasonOf(state.error)} action={{ label: "Try again", onClick: () => void load() }} />
      )}
      {data &&
        (data.orders.length === 0 ? (
          <StateBlock variant="empty" title={filtered || status !== "ALL" ? "No orders match" : "No orders yet"}>
            {filtered || status !== "ALL" ? "Try another status, a wider date range or a shorter search." : "Orders appear here as soon as a buyer pays for an item."}
          </StateBlock>
        ) : (
          <>
            <ul className="subs-list" data-orders-count={data.orders.length}>
              {data.orders.map((o) => (
                <Row key={o.id} o={o} />
              ))}
            </ul>
            <nav className="ord-pager" aria-label="Pages" data-orders-pager="">
              <span className="subs-muted tnum" data-orders-range="">
                {first}–{last} of {data.total}
              </span>
              <span className="ord-pager-buttons">
                <Button size="sm" variant="ghost" icon="back" disabled={page <= 1} onClick={() => go({ page: String(page - 1) })} data-orders-prev="">
                  Newer
                </Button>
                <Button size="sm" variant="ghost" disabled={last >= data.total} onClick={() => go({ page: String(page + 1) })} data-orders-next="">
                  Older
                </Button>
              </span>
            </nav>
          </>
        ))}
    </article>
  );
}
