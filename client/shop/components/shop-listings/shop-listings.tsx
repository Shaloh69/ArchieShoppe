"use client";

// Reference: design/references/pages/shop-listings/ (reuses the shop-home pair, owner 2026-11-05) and the gated template items
// components/tabs, status-pill, item-card (row layout idea), modal, code-display, state-block, loading/skeletons.
//
// My listings: the seller's items by status in tabs with counts, each row with its photo, price, locker, plan time left and the
// actions that status allows (make live, unlist, show the drop-off code). Counts and the live value sit above the list.
// Phase 5E E11.22 (docs/decisions/pickup-clock-and-collection.md): a listing whose locker rental ended with the item inside says so,
// with the day to collect it by, and its code opens the locker to take it back (the page's own caution note, code-display ticket).

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";

import { Button, ButtonLink } from "@/components/button/button";
import { CodeTicket, formatDeadline, listingTicket } from "@/components/code-display/code-display";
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
import { FormDialog, FormError, modalErrorMessage } from "@/components/modal/modal";
import { TextArea, TextField } from "@/components/text-field/text-field";
import { itemsApi, stockApi, type ApiItem, type StockView } from "@/lib/api-client";
import { EditListingDialog } from "./edit-listing";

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

/** Days to collect after a rental ends (collectionService.COLLECT_DAYS, owner 2026-11-11). */
const COLLECT_DAYS = 7;

/** E11.22: by when the seller should collect an item left in a locker whose rental ended. null when it is not waiting. */
export function collectBy(item: ApiItem): string | null {
  if (!item.awaitingCollectionSince || !item.slotId) return null;
  return new Date(Date.parse(item.awaitingCollectionSince) + COLLECT_DAYS * 86_400_000).toISOString();
}

/** The listing's code ticket; while it waits to be collected, the code opens its locker so the seller can take it back. */
function ticketFor(item: ApiItem): ReturnType<typeof listingTicket> {
  const ticket = listingTicket(item);
  if (!ticket || !collectBy(item)) return ticket;
  return { ...ticket, state: "live", slotId: item.slotId ?? "", note: `Opens locker ${item.slotId} at the kiosk so you can take your item out.` };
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

const ROLE: Record<string, string> = { SELLER: "you", BUYER: "a buyer's pickup", RETURN: "a buyer's return", ADMIN: "an admin", KEYPAD: "a keypad pickup", TEST: "a test" };

/**
 * Phase 5E E5.3 (docs/decisions/locker-stock.md): a stocked listing's tools. Restock (units put in at the locker), Count (what is
 * really there: a shortfall goes to an admin as a report), and what happened at the locker since the last count.
 */
function StockTools({ item, onChanged }: { item: ApiItem; onChanged: () => void }) {
  const [restocking, setRestocking] = useState(false);
  const [counting, setCounting] = useState(false);
  const [view, setView] = useState<StockView | null>(null);
  const loadView = () => stockApi.view(item.id).then(setView, () => setView(null));
  const live = item.status !== "REMOVED" && item.status !== "SOLD";
  return (
    <>
      <p className="type-body-sm font-semibold listing-stock" data-listing-stock={item.stock ?? 0}>
        {item.stock} in stock
      </p>
      {live && (
        <div className="listing-actions">
          <Button size="sm" variant="secondary" onClick={() => setRestocking(true)} data-listing-restock="">
            Restock
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setCounting(true)} data-listing-count="">
            Count what is there
          </Button>
        </div>
      )}
      <details className="listing-code" onToggle={(e) => (e.currentTarget as HTMLDetailsElement).open && void loadView()} data-listing-stock-log="">
        <summary className="type-body-sm font-semibold">At the locker since the last count</summary>
        {!view ? (
          <p className="type-body-sm text-paper-11">Loading…</p>
        ) : (
          <div className="grid gap-sp-2" data-listing-stock-view="">
            {view.openReport && (
              <p className="type-body-sm listing-report" data-listing-report={view.openReport.id}>
                {view.openReport.shortfall} missing at your last count: an admin is checking the openings.
              </p>
            )}
            {view.openingsSinceLastCount.length === 0 ? (
              <p className="type-body-sm text-paper-11">Nobody opened the locker since then.</p>
            ) : (
              <ul className="type-body-sm grid gap-sp-1">
                {view.openingsSinceLastCount.map((o) => (
                  <li key={o.id} data-listing-opening={o.role}>
                    {formatDay(o.unlockedAt)}: opened by {ROLE[o.role] ?? o.role.toLowerCase()}
                    {o.recordingStatus === "DONE" ? " (recorded)" : ""}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </details>

      <FormDialog
        open={restocking}
        onClose={() => setRestocking(false)}
        title={`Restock ${item.title}`}
        description="How many units did you put in the locker?"
        submitLabel="Add to stock"
        data-listing-restock-dialog=""
        onSubmit={async (form) => {
          const add = Number(new FormData(form).get("add"));
          if (!Number.isInteger(add) || add < 1 || add > 999) throw new FormError({ add: "A whole number from 1 to 999." });
          try {
            await stockApi.restock(item.id, add);
          } catch (e) {
            throw new Error(modalErrorMessage(e));
          }
          setRestocking(false);
          onChanged();
        }}
      >
        {({ fieldErrors, busy }) => <TextField label="Units added" name="add" inputMode="numeric" disabled={busy} error={fieldErrors.add} />}
      </FormDialog>

      <FormDialog
        open={counting}
        onClose={() => setCounting(false)}
        title={`Count ${item.title}`}
        description={`The shop expects ${item.stock}. If fewer are there, an admin checks who opened the locker since your last count.`}
        submitLabel="Save the count"
        data-listing-count-dialog=""
        onSubmit={async (form) => {
          const data = new FormData(form);
          const counted = Number(data.get("counted"));
          if (!Number.isInteger(counted) || counted < 0) throw new FormError({ counted: "How many are in the locker (0 or more)." });
          try {
            await stockApi.count(item.id, counted, String(data.get("note") ?? "").trim() || undefined);
          } catch (e) {
            throw new Error(modalErrorMessage(e));
          }
          setCounting(false);
          onChanged();
        }}
      >
        {({ fieldErrors, busy }) => (
          <>
            <TextField label="Units in the locker" name="counted" inputMode="numeric" disabled={busy} error={fieldErrors.counted} />
            <TextArea label="Note (optional)" name="note" rows={2} maxChars={300} disabled={busy} />
          </>
        )}
      </FormDialog>
    </>
  );
}

const DAY_FMT = new Intl.DateTimeFormat("en-PH", { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Manila" });
const formatDay = (iso: string) => DAY_FMT.format(new Date(iso));

function Row({ item, onActivate, onUnlist, onChanged }: { item: ApiItem; onActivate: (i: ApiItem) => Promise<void>; onUnlist: (i: ApiItem) => void; onChanged: () => void }) {
  const [busy, setBusy] = useState(false);
  // Phase 5E E8.4: edit the listing; add stock to a single unit still for sale (restock makes it stocked).
  const [editing, setEditing] = useState(false);
  const [adding, setAdding] = useState(false);
  const canEdit = item.status === "ACTIVE" || item.status === "DRAFT";
  const canAddStock = item.status === "ACTIVE" && !!item.slotId && (item.stock === null || item.stock === undefined);
  const ticket = ticketFor(item);
  const plan = planLine(item);
  const by = collectBy(item);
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
          <StatusPill kind="item" status={by ? "AWAITING_COLLECTION" : item.status} viewer="seller" size="sm" data-listing-status={item.status} />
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
        {/* Phase 5E E11.4: why an admin did not approve (removed) it, as the wallet says why a request was refused (E11.2). */}
        {by && (
          <p className="type-body-sm listing-report" data-listing-collect={by}>
            Your locker rental ended with it inside, so it is off sale. Collect it from locker {item.slotId} at the kiosk with your
            code by {formatDeadline(by)}; after that an admin may take it to the counter. Or{" "}
            <Link href="/lockers">
              renew the locker
            </Link>{" "}
            to put it back on sale.
          </p>
        )}
        {/* Owner 2026-12-01: an approved refund's item came back reported damaged: what the seller can do with it. */}
        {item.status === "DRAFT" && item.returnedDamagedAt && (
          <p className="type-body-sm listing-report" data-listing-returned="">
            <strong>Returned and reported damaged</strong>, so it is off sale{item.slotId ? ` in locker ${item.slotId}` : ""}. Put a
            replacement in (open the locker at the kiosk with your code) and press Make live, collect it at the kiosk, or Unlist it.
          </p>
        )}
        {item.status === "REMOVED" && item.removedReason && (
          <p className="type-body-sm text-paper-11 listing-why" data-listing-why="">
            <strong className="text-paper-12">Not approved:</strong> {item.removedReason}
          </p>
        )}
        {item.stock !== null && item.stock !== undefined && <StockTools item={item} onChanged={onChanged} />}
        {ticket && ((item.status !== "REMOVED" && item.status !== "SOLD") || by) && (
          <details className="listing-code" open={!!by}>
            <summary className="type-body-sm font-semibold">{by ? "Collection code" : "Drop-off code"}</summary>
            <CodeTicket {...ticket} size="md" />
          </details>
        )}
        {(item.status === "DRAFT" || canUnlist) && (
          <div className="listing-actions">
            {canEdit && (
              <Button size="sm" variant="secondary" onClick={() => setEditing(true)} disabled={busy} data-listing-edit="">
                Edit
              </Button>
            )}
            {canAddStock && (
              <Button size="sm" variant="ghost" onClick={() => setAdding(true)} disabled={busy} data-listing-add-stock="">
                Add stock
              </Button>
            )}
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
      {canEdit && (
        <EditListingDialog
          item={item}
          open={editing}
          onClose={() => setEditing(false)}
          onSaved={() => {
            setEditing(false);
            showToast({ tone: "success", title: "Listing saved", detail: "Buyers see the changes now." });
            onChanged();
          }}
        />
      )}
      {canAddStock && (
        <FormDialog
          open={adding}
          onClose={() => setAdding(false)}
          title={`Add stock to ${item.title}`}
          description="How many more of the same item did you put in the locker? The listing then shows how many are in stock."
          submitLabel="Add to stock"
          data-listing-add-stock-dialog=""
          onSubmit={async (form) => {
            const add = Number(new FormData(form).get("add"));
            if (!Number.isInteger(add) || add < 1 || add > 998) throw new FormError({ add: "A whole number from 1 to 998." });
            try {
              await stockApi.restock(item.id, add);
            } catch (e) {
              throw new Error(modalErrorMessage(e));
            }
            setAdding(false);
            onChanged();
          }}
        >
          {({ fieldErrors, busy: b }) => <TextField label="Units added" name="add" inputMode="numeric" disabled={b} error={fieldErrors.add} />}
        </FormDialog>
      )}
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
          <div className="flex flex-wrap gap-sp-2">
            <ButtonLink href="/seller" variant="secondary" data-listings-dashboard="">
              Dashboard
            </ButtonLink>
            <ButtonLink href="/sell" data-listings-sell="">
              Sell an item
            </ButtonLink>
          </div>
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
                        <Row key={i.id} item={i} onActivate={activate} onUnlist={setUnlisting} onChanged={reload} />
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
