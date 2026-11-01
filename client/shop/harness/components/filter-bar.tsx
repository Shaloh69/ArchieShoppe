"use client";

// Reference: design/references/shop/components/filter-bar/
//
// Harness for browse's search and filters: nothing set, everything set, each card open (a popover
// from 768, the bottom sheet on a phone), the price refusals, and the results line loading, empty
// and failed. Live: ?live=browse lists the real browse results (GET /api/items) as item cards under
// a bar whose filters are this page's URL.

import { useCallback, useEffect, useState, type ReactNode } from "react";

import { FilterBar, filtersToQuery, NO_FILTERS, useUrlFilters, type Filters, type PanelKind, type ResultState } from "@/components/filter-bar/filter-bar";
import { ItemCard, ItemCardSkeleton } from "@/components/item-card/item-card";
import { Toaster } from "@/components/toast/toast";
import { useAuth } from "@/contexts/auth-context";
import { itemsApi, type ApiItem } from "@/lib/api-client";
import { modalErrorMessage } from "@/components/modal/modal";

const SET: Filters = { search: "calculator", category: "Tech", condition: "LIKE_NEW", minPrice: "100", maxPrice: "500", sortBy: "price_asc" };

function Frame({ id, label, tall, children }: { id: string; label: string; tall?: boolean; children: ReactNode }) {
  return (
    <div className={`flex min-w-0 flex-col gap-sp-2 ${tall ? "min-h-[440px]" : ""}`} data-frame={id}>
      <span className="type-caption text-paper-11">{label}</span>
      {children}
    </div>
  );
}

/** A bar that keeps its own filters, so a frame can be pressed and typed into. */
function Local({ start, result, open, fieldErrors, draft }: { start: Filters; result: ResultState; open?: PanelKind; fieldErrors?: Record<string, string>; draft?: Partial<Filters> }) {
  const [filters, setFilters] = useState(start);
  return <FilterBar filters={filters} onChange={setFilters} result={result} onRetry={result.state === "error" ? () => {} : undefined} preview={open ? { open, fieldErrors, draft } : undefined} />;
}

// ── live ──────────────────────────────────────────────────────────────────────

const GRID = "grid grid-cols-2 gap-x-sp-4 gap-y-sp-6 md:grid-cols-3 xl:grid-cols-4";

function LiveBrowse() {
  const { user, loading } = useAuth();
  const [filters, setFilters] = useUrlFilters();
  const [items, setItems] = useState<ApiItem[] | null>(null);
  const [result, setResult] = useState<ResultState>({ state: "loading" });
  const [attempt, setAttempt] = useState(0);
  const key = JSON.stringify(filtersToQuery(filters));

  useEffect(() => {
    if (loading) return;
    let live = true;
    setResult({ state: "loading" });
    setItems(null);
    itemsApi.browse({ limit: "24", ...JSON.parse(key) }).then(
      (r) => {
        if (!live) return;
        setItems(r.items);
        setResult({ state: "ready", total: r.total });
      },
      (e) => {
        if (!live) return;
        setItems([]);
        setResult({ state: "error", message: modalErrorMessage(e) });
      },
    );
    return () => {
      live = false;
    };
  }, [key, loading, user?.id, attempt]);

  const retry = useCallback(() => setAttempt((a) => a + 1), []);
  const back = typeof window !== "undefined" ? window.location.pathname + window.location.search : "/browse";

  return (
    <div data-live-browse={result.state === "ready" ? result.total : result.state}>
      <FilterBar filters={filters} onChange={setFilters} result={result} onRetry={retry} className="mb-sp-6" />
      <ul className={GRID} data-live-cards="">
        {items === null
          ? Array.from({ length: 4 }, (_, i) => (
              <li key={i}>
                <ItemCardSkeleton />
              </li>
            ))
          : items.map((item) => (
              <li key={item.id}>
                <ItemCard item={item} signInHref={user ? undefined : `/auth/login?next=${encodeURIComponent(back)}`} />
              </li>
            ))}
      </ul>
    </div>
  );
}

// ── page ──────────────────────────────────────────────────────────────────────

export default function FilterBarHarness() {
  const [live, setLive] = useState<string | null>(null);
  useEffect(() => setLive(new URLSearchParams(window.location.search).get("live")), []);

  return (
    <main data-harness-ready className="surface-default min-h-screen px-sp-4 py-sp-8 text-paper-12 md:px-sp-6">
      <header className="mb-sp-7 max-w-3xl">
        <p className="type-body-sm mb-sp-2 font-semibold uppercase tracking-wide text-paper-11">Shop components</p>
        <h1 className="type-title-1 mb-sp-3">Filter bar</h1>
        <p className="type-body text-paper-11">
          Search, then narrow by category, condition and price, and choose the order. Every choice is kept in the address, so
          back, reload and a shared link show the same items.
        </p>
      </header>

      {live === "browse" && (
        <section aria-labelledby="live" className="mb-sp-8">
          <h2 id="live" className="type-title-2 mb-sp-4">
            Live: the real API
          </h2>
          <LiveBrowse />
        </section>
      )}

      {live !== "browse" && (
        <>
          <section aria-labelledby="bars" className="mb-sp-8 grid max-w-4xl gap-sp-7">
            <h2 id="bars" className="type-title-2">
              The bar
            </h2>
            <Frame id="rest" label="nothing set">
              <Local start={NO_FILTERS} result={{ state: "ready", total: 12 }} />
            </Frame>
            <Frame id="set" label="search and every filter set">
              <Local start={SET} result={{ state: "ready", total: 1 }} />
            </Frame>
            <Frame id="loading" label="loading">
              <Local start={{ ...NO_FILTERS, category: "Shoes" }} result={{ state: "loading" }} />
            </Frame>
            <Frame id="empty" label="nothing matches">
              <Local start={{ ...NO_FILTERS, condition: "NEW", maxPrice: "50" }} result={{ state: "ready", total: 0 }} />
            </Frame>
            <Frame id="error" label="the API failed">
              <Local start={NO_FILTERS} result={{ state: "error", message: "No connection. Nothing was changed; try again." }} />
            </Frame>
          </section>

          <section aria-labelledby="cards" className="mb-sp-8 grid max-w-4xl gap-sp-7">
            <h2 id="cards" className="type-title-2">
              Open: a card from 768, a sheet on a phone
            </h2>
            <Frame id="open-category" label="category, Tech chosen" tall>
              <Local start={{ ...NO_FILTERS, category: "Tech" }} result={{ state: "ready", total: 4 }} open="category" />
            </Frame>
            <Frame id="open-sort" label="sort" tall>
              <Local start={NO_FILTERS} result={{ state: "ready", total: 12 }} open="sort" />
            </Frame>
            <Frame id="open-price-range" label="price: the lowest above the highest" tall>
              <Local start={NO_FILTERS} draft={{ minPrice: "500", maxPrice: "100" }} result={{ state: "ready", total: 12 }} open="price" fieldErrors={{ maxPrice: "The lowest price is above the highest" }} />
            </Frame>
            <Frame id="open-price-nan" label="price: not a number" tall>
              <Local start={NO_FILTERS} result={{ state: "ready", total: 12 }} open="price" draft={{ minPrice: "abc" }} fieldErrors={{ minPrice: "Enter a price in pesos, like 150" }} />
            </Frame>
          </section>
        </>
      )}

      <Toaster />
    </main>
  );
}
