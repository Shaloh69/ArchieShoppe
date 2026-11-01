"use client";

// Reference: design/references/shop/components/tabs-segmented/
//
// Harness for tabs and segmented controls: two tabs filling a phone's width with counts, three
// hugging their labels with glyphs and one disabled, a row that overflows, the panel loading, empty,
// failed and listing; segmented controls of two and three with one disabled. Live: ?live=orders
// switches the signed-in account's real purchases and sales (the tab in the URL); ?live=browse
// switches the real browse cards between Grid and List (?view=).

import { useCallback, useEffect, useState, type ReactNode } from "react";

import { Button } from "@/components/button/button";
import { Icon } from "@/components/icon/icon";
import { ItemCard, ItemCardSkeleton } from "@/components/item-card/item-card";
import { modalErrorMessage } from "@/components/modal/modal";
import { formatPeso } from "@/components/price/price";
import { StatusPill } from "@/components/status-pill/status-pill";
import { SegmentedControl, TabPanel, Tabs, urlWith, useUrlParam, type TabItem } from "@/components/tabs/tabs";
import { useAuth } from "@/contexts/auth-context";
import { itemsApi, ordersApi, type ApiItem, type ApiOrder } from "@/lib/api-client";

function Frame({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-sp-2" data-frame={id}>
      <span className="type-caption text-paper-11">{label}</span>
      {children}
    </div>
  );
}

// ── an orders list: what a tab panel shows ────────────────────────────────────

type ListState = { state: "loading" } | { state: "error"; message: string } | { state: "ready"; orders: Pick<ApiOrder, "id" | "amount" | "status" | "createdAt" | "item">[] };

const dateOf = (iso: string) => new Date(iso).toLocaleDateString("en-PH", { month: "short", day: "numeric", year: "numeric" });

function OrderList({ list, viewer, empty, onRetry }: { list: ListState; viewer: "buyer" | "seller"; empty: string; onRetry?: () => void }) {
  if (list.state === "loading") {
    return (
      <ul className="grid gap-sp-3" aria-busy="true" data-order-list="loading">
        {[0, 1].map((i) => (
          <li key={i} className="h-16 rounded-card bg-paper-3" />
        ))}
      </ul>
    );
  }
  if (list.state === "error") {
    return (
      <div className="flex flex-wrap items-center justify-between gap-sp-3" role="alert" data-order-list="error">
        <p className="type-body-sm flex gap-sp-2 font-semibold text-critical-11">
          <Icon name="error" size="xs" className="mt-[0.2em] shrink-0" />
          <span>Couldn&apos;t load these orders. {list.message}</span>
        </p>
        {onRetry && (
          <Button variant="outline" size="sm" onClick={onRetry} data-order-retry="">
            Try again
          </Button>
        )}
      </div>
    );
  }
  if (!list.orders.length) {
    return (
      <p className="type-body text-paper-11" data-order-list="empty">
        {empty}
      </p>
    );
  }
  return (
    <ul className="grid divide-y divide-paper-6" data-order-list={list.orders.length}>
      {list.orders.map((o) => (
        <li key={o.id} className="flex min-w-0 items-center justify-between gap-sp-4 py-sp-3" data-order={o.id}>
          <div className="min-w-0">
            <p className="type-body truncate font-semibold text-paper-12">{o.item?.title ?? "An item"}</p>
            <p className="type-body-sm text-paper-11">{dateOf(o.createdAt)}</p>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-sp-1">
            <span className="type-body tnum font-semibold" data-order-amount="">
              {formatPeso(Number(o.amount))}
            </span>
            <StatusPill kind="order" status={o.status} viewer={viewer} size="sm" />
          </div>
        </li>
      ))}
    </ul>
  );
}

const ORDERS = [
  { id: "h-o1", amount: "162.00", status: "HELD", createdAt: "2026-10-28T09:00:00Z", item: { title: "Denim jacket, size M" } as ApiItem },
  { id: "h-o2", amount: "756.00", status: "COMPLETED", createdAt: "2026-10-20T09:00:00Z", item: { title: "Casio fx-991EX scientific calculator" } as ApiItem },
];

/** A static tab set with its panel: the frames. */
function Local({ base, tabs, start, list, fit, viewer = "buyer" }: { base: string; tabs: TabItem[]; start: string; list?: ListState; fit?: "fill" | "hug"; viewer?: "buyer" | "seller" }) {
  const [value, setValue] = useState(start);
  return (
    <div>
      <Tabs label="Your orders" idBase={base} tabs={tabs} value={value} onChange={setValue} fit={fit} />
      {list && (
        <TabPanel idBase={base} tabKey={value}>
          <OrderList list={list} viewer={viewer} empty="No sales yet. Items you sell show here once someone buys them." onRetry={() => {}} />
        </TabPanel>
      )}
    </div>
  );
}

function LocalSegmented(props: { legend: string; name: string; options: { value: string; label: string; disabled?: boolean }[]; start: string; legendHidden?: boolean }) {
  const [value, setValue] = useState(props.start);
  return <SegmentedControl {...props} value={value} onChange={setValue} />;
}

// ── live: orders ──────────────────────────────────────────────────────────────

const ORDER_TABS = ["purchases", "sales"] as const;

function LiveOrders() {
  const { user, loading } = useAuth();
  const sells = user?.role === "SELLER" || user?.role === "ADMIN";
  const allowed = sells ? ORDER_TABS : (["purchases"] as const);
  const [tab, setTab] = useUrlParam("tab", allowed, "purchases");
  const [list, setList] = useState<ListState>({ state: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (loading || !user) return;
    let live = true;
    setList({ state: "loading" });
    (tab === "sales" ? ordersApi.mySales() : ordersApi.myPurchases()).then(
      (r) => live && setList({ state: "ready", orders: r.orders }),
      (e) => live && setList({ state: "error", message: modalErrorMessage(e) }),
    );
    return () => {
      live = false;
    };
  }, [tab, loading, user?.id, attempt]);

  const retry = useCallback(() => setAttempt((a) => a + 1), []);
  if (loading) return <p data-live-orders="loading">Checking your session…</p>;
  if (!user) return <p data-live-orders="signed-out">Sign in to see your orders.</p>;

  const tabs: TabItem[] = [{ key: "purchases", label: "Purchases" }, ...(sells ? [{ key: "sales", label: "Sales" }] : [])];
  return (
    <div data-live-orders={tab}>
      <Tabs label="Your orders" idBase="live-orders" tabs={tabs} value={tab} onChange={setTab} hrefFor={(k) => urlWith("tab", k, "purchases")} fit="fill" className="md:max-w-md" />
      <TabPanel idBase="live-orders" tabKey={tab}>
        <OrderList
          list={list}
          viewer={tab === "sales" ? "seller" : "buyer"}
          empty={tab === "sales" ? "No sales yet." : "No purchases yet."}
          onRetry={retry}
        />
      </TabPanel>
    </div>
  );
}

// ── live: browse view ─────────────────────────────────────────────────────────

const VIEWS = ["grid", "list"] as const;

function LiveBrowseView() {
  const { user, loading } = useAuth();
  const [view, setView] = useUrlParam("view", VIEWS, "grid");
  const [items, setItems] = useState<ApiItem[] | null>(null);
  useEffect(() => {
    if (loading) return;
    const search = new URLSearchParams(window.location.search).get("search") ?? "";
    itemsApi.browse({ limit: "8", ...(search ? { search } : {}) }).then(
      (r) => setItems(r.items),
      () => setItems([]),
    );
  }, [loading, user?.id]);

  return (
    <div data-live-view={view}>
      <SegmentedControl legend="View" name="live-view" options={[{ value: "grid", label: "Grid" }, { value: "list", label: "List" }]} value={view} onChange={setView} className="mb-sp-5" data-live-segmented="" />
      <ul className={view === "grid" ? "grid grid-cols-2 gap-x-sp-4 gap-y-sp-6 md:grid-cols-3 xl:grid-cols-4" : "grid max-w-2xl gap-sp-5"}>
        {items === null
          ? [0, 1].map((i) => (
              <li key={i}>
                <ItemCardSkeleton layout={view === "grid" ? "tile" : "row"} />
              </li>
            ))
          : items.map((item) => (
              <li key={item.id}>
                <ItemCard item={item} layout={view === "grid" ? "tile" : "row"} signInHref={user ? undefined : "/auth/login"} />
              </li>
            ))}
      </ul>
    </div>
  );
}

// ── page ──────────────────────────────────────────────────────────────────────

export default function TabsSegmentedHarness() {
  const [live, setLive] = useState<string | null>(null);
  useEffect(() => setLive(new URLSearchParams(window.location.search).get("live")), []);

  if (live === "orders" || live === "browse") {
    return (
      <main data-harness-ready className="surface-default min-h-screen px-sp-4 py-sp-8 text-paper-12 md:px-sp-6">
        <h1 className="type-title-1 mb-sp-6">Live: the real API</h1>
        {live === "orders" ? <LiveOrders /> : <LiveBrowseView />}
      </main>
    );
  }

  const two: TabItem[] = [
    { key: "purchases", label: "Purchases", count: 2 },
    { key: "sales", label: "Sales", count: 0 },
  ];

  return (
    <main data-harness-ready className="surface-default min-h-screen px-sp-4 py-sp-8 text-paper-12 md:px-sp-6">
      <header className="mb-sp-7 max-w-3xl">
        <p className="type-body-sm mb-sp-2 font-semibold uppercase tracking-wide text-paper-11">Shop components</p>
        <h1 className="type-title-1 mb-sp-3">Tabs and segmented controls</h1>
        <p className="type-body text-paper-11">
          Tabs move between parts of a page, like your purchases and your sales. A segmented control changes how the same
          things are shown, like a grid or a list.
        </p>
      </header>

      <section aria-labelledby="tabs" className="mb-sp-8 grid max-w-3xl gap-sp-7">
        <h2 id="tabs" className="type-title-2">
          Tabs
        </h2>
        <Frame id="two" label="two tabs filling the width, with counts">
          <Local base="two" tabs={two} start="purchases" fit="fill" list={{ state: "ready", orders: ORDERS }} />
        </Frame>
        <Frame id="three" label="three tabs with glyphs, one disabled">
          <Local
            base="three"
            tabs={[
              { key: "top-up", label: "Top up", icon: "top-up" },
              { key: "cash-out", label: "Cash out", icon: "wallet" },
              { key: "refunds", label: "Refunds", icon: "refund", disabled: true },
            ]}
            start="top-up"
          />
        </Frame>
        <Frame id="overflow" label="more tabs than fit: the row scrolls">
          <div className="max-w-[320px]">
            <Local
              base="overflow"
              tabs={["All", "Ready for pickup", "Completed", "Refunded", "Cancelled"].map((l) => ({ key: l.toLowerCase().replace(/ /g, "-"), label: l }))}
              start="all"
            />
          </div>
        </Frame>
      </section>

      <section aria-labelledby="panels" className="mb-sp-8 grid max-w-3xl gap-sp-7">
        <h2 id="panels" className="type-title-2">
          The panel
        </h2>
        <Frame id="panel-loading" label="loading">
          <Local base="pl" tabs={two} start="purchases" fit="fill" list={{ state: "loading" }} />
        </Frame>
        <Frame id="panel-empty" label="empty">
          <Local base="pe" tabs={two} start="sales" fit="fill" viewer="seller" list={{ state: "ready", orders: [] }} />
        </Frame>
        <Frame id="panel-error" label="the API failed">
          <Local base="pr" tabs={two} start="purchases" fit="fill" list={{ state: "error", message: "No connection. Nothing was changed; try again." }} />
        </Frame>
      </section>

      <section aria-labelledby="segmented" className="mb-sp-8 grid max-w-3xl gap-sp-7">
        <h2 id="segmented" className="type-title-2">
          Segmented controls
        </h2>
        <Frame id="seg-two" label="two: the browse view">
          <LocalSegmented legend="View" name="seg-two" options={[{ value: "grid", label: "Grid" }, { value: "list", label: "List" }]} start="grid" />
        </Frame>
        <Frame id="seg-three" label="three, one disabled">
          <LocalSegmented
            legend="Show"
            name="seg-three"
            options={[
              { value: "week", label: "This week" },
              { value: "month", label: "This month" },
              { value: "year", label: "This year", disabled: true },
            ]}
            start="month"
          />
        </Frame>
      </section>
    </main>
  );
}
