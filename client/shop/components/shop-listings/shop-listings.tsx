"use client";

// Reference: design/references/pages/shop-listings/ (reuses the shop-home pair, owner 2026-11-05) and the gated template items
// components/tabs, status-pill, item-card (row layout idea), modal, code-display, state-block, loading/skeletons.
//
// My listings: the seller's items by status in tabs with counts, each row with its photo, price, locker, plan time left and the
// actions that status allows (make live, unlist, show the drop-off code). Counts and the live value sit above the list.

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";

import { Button, ButtonLink } from "@/components/button/button";
import { CodeTicket, listingTicket } from "@/components/code-display/code-display";
import { ItemPhoto } from "@/components/imagery/item-photo";
import { ConfirmDialog } from "@/components/modal/modal";
import { SiteNav } from "@/components/nav/nav";
import { formatPeso } from "@/components/price/price";
import { ListSkeleton } from "@/components/skeleton/skeleton";
import { StateBlock, reasonOf, variantOf } from "@/components/state-block/state-block";
import { StatusPill } from "@/components/status-pill/status-pill";
import { TabPanel, Tabs, useUrlParam } from "@/components/tabs/tabs";
import { SearchField } from "@/components/text-field/text-field";
import { showToast } from "@/components/toast/toast";
import { conditionWord } from "@/components/item-card/item-card";
import { useAuth } from "@/contexts/auth-context";
import { itemsApi, type ApiItem } from "@/lib/api-client";

import "./shop-listings.css";

const TABS = ["all", "ACTIVE", "DRAFT", "PENDING", "SOLD", "REMOVED"] as const;
const TAB_LABEL: Record<string, string> = { all: "All", ACTIVE: "For sale", DRAFT: "Draft", PENDING: "Awaiting pickup", SOLD: "Sold", REMOVED: "Removed" };

/** Whole days until `iso`, counted in Manila calendar days; negative when past. */
export function daysLeft(iso: string, now: Date = new Date()): number {
  const day = (d: Date) => Date.parse(d.toLocaleDateString("en-CA", { timeZone: "Asia/Manila" }));
  return Math.round((day(new Date(iso)) - day(now)) / 86_400_000);
}

function planLine(item: ApiItem): string | null {
  if (!item.subscriptionEndsAt || item.status === "SOLD" || item.status === "REMOVED") return null;
  const d = daysLeft(item.subscriptionEndsAt);
  if (d < 0) return "Locker plan ended";
  if (d === 0) return "Locker plan ends today";
  return `${d} day${d === 1 ? "" : "s"} of locker time left`;
}

type Load = { kind: "loading" } | { kind: "ready"; items: ApiItem[] } | { kind: "failed"; error: unknown };

function useListings(enabled: boolean) {
  const [state, setState] = useState<Load>({ kind: "loading" });
  const load = useCallback(() => {
    itemsApi.myListings().then(
      (r) => setState({ kind: "ready", items: r.items }),
      (error) => setState({ kind: "failed", error }),
    );
  }, []);
  const retry = () => {
    setState({ kind: "loading" });
    load();
  };
  useEffect(() => {
    if (enabled) load();
  }, [enabled, load]);
  return { state, retry, reload: load };
}

function Row({ item, onActivate, onUnlist }: { item: ApiItem; onActivate: (i: ApiItem) => Promise<void>; onUnlist: (i: ApiItem) => void }) {
  const [busy, setBusy] = useState(false);
  const ticket = listingTicket(item);
  const plan = planLine(item);
  const canUnlist = item.status === "ACTIVE" || item.status === "DRAFT";
  return (
    <li className="listing surface-raised" data-listing={item.id} data-status={item.status}>
      <div className="listing-photo">
        <ItemPhoto src={item.imageUrl ?? null} title={item.title} category={item.category} ratio="thumb" />
      </div>
      <div className="listing-text">
        <div className="listing-top">
          <h3 className="type-body font-semibold">
            {item.status === "ACTIVE" ? (
              <Link href={`/item/${item.id}`} className="listing-link">
                {item.title}
              </Link>
            ) : (
              item.title
            )}
          </h3>
          <StatusPill kind="item" status={item.status} viewer="seller" size="sm" data-listing-status={item.status} />
        </div>
        <p className="type-body-sm text-paper-11">
          {conditionWord(item.condition)} · {item.category}
          {item.slotId ? ` · Locker ${item.slotId}` : ""}
        </p>
        <p className="type-body-sm">
          <span className="font-semibold tnum">{formatPeso(Number(item.price))}</span> <span className="text-paper-11">is what you receive</span>
        </p>
        {plan && (
          <p className="type-body-sm text-paper-11" data-listing-plan={plan}>
            {plan}
          </p>
        )}
        {ticket && item.status !== "REMOVED" && item.status !== "SOLD" && (
          <details className="listing-code">
            <summary className="type-body-sm font-semibold">Drop-off code</summary>
            <CodeTicket {...ticket} size="md" />
          </details>
        )}
        {(item.status === "DRAFT" || canUnlist) && (
          <div className="listing-actions">
            {item.status === "DRAFT" && (
              <Button
                size="sm"
                loading={busy}
                onClick={async () => {
                  setBusy(true);
                  await onActivate(item).finally(() => setBusy(false));
                }}
                data-listing-activate=""
              >
                Make live
              </Button>
            )}
            {canUnlist && (
              <Button size="sm" variant="secondary" onClick={() => onUnlist(item)} disabled={busy} data-listing-unlist="">
                Unlist
              </Button>
            )}
          </div>
        )}
      </div>
    </li>
  );
}

export function ShopListings() {
  const { user, loading: authLoading } = useAuth();
  const { state, retry, reload } = useListings(!authLoading && !!user);
  const [tab, setTab] = useUrlParam("status", TABS, "all");
  const [query, setQuery] = useState("");
  const [unlisting, setUnlisting] = useState<ApiItem | null>(null);

  const items = state.kind === "ready" ? state.items : [];
  const counts = useMemo(() => {
    const c: Record<string, number> = { all: items.length };
    for (const i of items) c[i.status] = (c[i.status] ?? 0) + 1;
    return c;
  }, [items]);
  const live = items.filter((i) => i.status === "ACTIVE").reduce((sum, i) => sum + Number(i.price), 0);
  const q = query.trim().toLowerCase();
  const shown = items.filter((i) => (tab === "all" || i.status === tab) && i.title.toLowerCase().includes(q));

  const activate = async (item: ApiItem) => {
    try {
      await itemsApi.activate(item.id);
      showToast({ tone: "success", title: "Your listing is live", detail: item.title });
      reload();
    } catch (e) {
      showToast({ tone: "error", title: "Could not make it live", detail: (e as Error).message });
    }
  };

  const gate = authLoading ? "loading" : !user ? "signed-out" : state.kind;

  return (
    <div className="listings" data-listings-ready={gate}>
      <SiteNav />
      <main className="listings-main" id="main">
        <header className="listings-head">
          <div>
            <h1 className="type-title-1">My listings</h1>
            <p className="type-body text-paper-11">What you are selling, what it earns and what is waiting on you.</p>
          </div>
          <ButtonLink href="/sell" data-listings-sell="">
            Sell an item
          </ButtonLink>
        </header>

        {gate === "signed-out" && (
          <StateBlock variant="empty" title="Log in to see your listings" action={{ label: "Log in", href: "/auth/login?next=/listings" }} data-listings-state="signed-out">
            Your listings, their locker time and drop-off codes are here once you are signed in.
          </StateBlock>
        )}
        {gate === "loading" && <ListSkeleton />}
        {state.kind === "loading" && user && <ListSkeleton />}
        {state.kind === "failed" && user && (
          <StateBlock variant={variantOf(state.error)} title="Your listings did not load" reason={reasonOf(state.error)} action={{ label: "Try again", onClick: retry }} data-listings-state="failed" />
        )}

        {state.kind === "ready" && user && (
          <>
            <section className="listings-stats" aria-label="Your listings in numbers">
              <div className="listings-stat surface-raised" data-stat="live">
                <span className="type-title-2 tnum">{counts.ACTIVE ?? 0}</span>
                <span className="type-body-sm text-paper-11">for sale, worth {formatPeso(live)}</span>
              </div>
              <div className="listings-stat surface-raised" data-stat="draft">
                <span className="type-title-2 tnum">{counts.DRAFT ?? 0}</span>
                <span className="type-body-sm text-paper-11">{counts.DRAFT === 1 ? "draft" : "drafts"} waiting for a drop-off</span>
              </div>
              <div className="listings-stat surface-raised" data-stat="sold">
                <span className="type-title-2 tnum">{(counts.PENDING ?? 0) + (counts.SOLD ?? 0)}</span>
                <span className="type-body-sm text-paper-11">sold or awaiting pickup</span>
              </div>
            </section>

            {items.length === 0 ? (
              <StateBlock variant="empty" title="Nothing listed yet" action={{ label: "Sell an item", href: "/sell" }} data-listings-state="empty">
                List an item, rent a locker, and it shows up here with its drop-off code.
              </StateBlock>
            ) : (
              <>
                <Tabs
                  label="Listing status"
                  idBase="listings"
                  value={tab}
                  onChange={setTab}
                  fit="hug"
                  tabs={TABS.map((k) => ({ key: k, label: TAB_LABEL[k], count: counts[k] ?? 0 }))}
                />
                <SearchField label="Search your listings" labelHidden placeholder="Search by title" value={query} onChange={(e) => setQuery(e.target.value)} />
                <TabPanel idBase="listings" tabKey={tab}>
                  {shown.length === 0 ? (
                    <StateBlock variant="filtered" title="No listings match" action={{ label: "Clear filters", onClick: () => { setQuery(""); setTab("all"); } }} data-listings-state="filtered">
                      Try another status or a different search.
                    </StateBlock>
                  ) : (
                    <ul className="listings-list" data-listings-count={shown.length}>
                      {shown.map((i) => (
                        <Row key={i.id} item={i} onActivate={activate} onUnlist={setUnlisting} />
                      ))}
                    </ul>
                  )}
                </TabPanel>
              </>
            )}
          </>
        )}

        <ConfirmDialog
          open={!!unlisting}
          onClose={() => setUnlisting(null)}
          title={`Unlist ${unlisting?.title ?? "this item"}?`}
          confirmLabel="Unlist"
          tone="danger"
          data-listings-confirm=""
          onConfirm={async () => {
            if (!unlisting) return;
            await itemsApi.remove(unlisting.id);
            showToast({ tone: "info", title: "Listing removed", detail: unlisting.title });
            reload();
          }}
        >
          It stops being shown to buyers and its locker is released. The locker rental already paid is not refunded.
        </ConfirmDialog>
      </main>
    </div>
  );
}
