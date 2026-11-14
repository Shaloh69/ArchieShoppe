"use client";

// Reference: design/references/pages/shop-home/ (ref-01 Carousell: search first, categories as tiles with their real counts,
// listing cards in a grid; ref-02 Depop: "Shop by ..." tiles) and the gated template items components/filter-bar,
// components/item-card, loading/skeletons, motion/list-entrance, components/state-block (owner, 2026-11-05: reuse what exists).
//
// Browse: a header with the shop's real numbers, category tiles with counts (a shortcut to the category filter), the filter bar
// (its filters are the URL), the results as a grid with "Showing X of N" and Load more, and honest empty / error states.

import { useCallback, useEffect, useRef, useState } from "react";

import { Button } from "@/components/button/button";
import { FilterBar, filtersToQuery, NO_FILTERS, useUrlFilters, type ResultState } from "@/components/filter-bar/filter-bar";
import { Icon } from "@/components/icon/icon";
import { EmptyArt } from "@/components/imagery/empty-art";
import { ItemCard } from "@/components/item-card/item-card";
import { SiteNav } from "@/components/nav/nav";
import { GridSkeleton } from "@/components/skeleton/skeleton";
import { Stagger } from "@/components/stagger/stagger";
import { StateBlock, reasonOf, variantOf } from "@/components/state-block/state-block";
import { useAuth } from "@/contexts/auth-context";
import { itemsApi, lockersApi, type ApiItem } from "@/lib/api-client";

import "./shop-browse.css";

export const PAGE_SIZE = 12;

interface Facts {
  total: number;
  categories: { name: string; count: number }[];
  free: number | null;
  slots: number | null;
}

function useFacts(): Facts | null {
  const [facts, setFacts] = useState<Facts | null>(null);
  useEffect(() => {
    let live = true;
    Promise.allSettled([itemsApi.summary(), lockersApi.all()]).then(([s, l]) => {
      if (!live) return;
      setFacts({
        total: s.status === "fulfilled" ? s.value.total : 0,
        categories: s.status === "fulfilled" ? s.value.categories : [],
        free: l.status === "fulfilled" ? l.value.slots.filter((x) => x.status === "EMPTY" && !x.rented).length : null,
        slots: l.status === "fulfilled" ? l.value.slots.length : null,
      });
    });
    return () => {
      live = false;
    };
  }, []);
  return facts;
}

export function ShopBrowse() {
  const { user, loading: authLoading } = useAuth();
  const [filters, setFilters] = useUrlFilters();
  const facts = useFacts();
  const key = JSON.stringify(filtersToQuery(filters));

  const [items, setItems] = useState<ApiItem[] | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [more, setMore] = useState<"idle" | "busy" | "failed">("idle");
  const [error, setError] = useState<unknown>(null);
  const [attempt, setAttempt] = useState(0);
  const gen = useRef(0);

  // A new filter (or a retry) starts the list again from page 1; the person's per-user data (saved hearts) waits for auth.
  useEffect(() => {
    if (authLoading) return;
    const mine = ++gen.current;
    setItems(null);
    setError(null);
    setPage(1);
    setMore("idle");
    itemsApi.browse({ limit: String(PAGE_SIZE), page: "1", ...JSON.parse(key) }).then(
      (r) => {
        if (mine !== gen.current) return;
        setItems(r.items);
        setTotal(r.total);
      },
      (e) => {
        if (mine !== gen.current) return;
        setItems([]);
        setError(e ?? new Error("Could not reach the shop."));
      },
    );
  }, [key, authLoading, user?.id, attempt]);

  const loadMore = useCallback(() => {
    const mine = gen.current;
    setMore("busy");
    itemsApi.browse({ limit: String(PAGE_SIZE), page: String(page + 1), ...JSON.parse(key) }).then(
      (r) => {
        if (mine !== gen.current) return;
        setItems((cur) => {
          const seen = new Set((cur ?? []).map((i) => i.id));
          return [...(cur ?? []), ...r.items.filter((i) => !seen.has(i.id))];
        });
        setTotal(r.total);
        setPage((p) => p + 1);
        setMore("idle");
      },
      () => mine === gen.current && setMore("failed"),
    );
  }, [key, page]);

  const retry = useCallback(() => setAttempt((a) => a + 1), []);
  const result: ResultState = error ? { state: "error", message: reasonOf(error) ?? "Could not reach the shop." } : items === null ? { state: "loading" } : { state: "ready", total };
  const filtered = Object.keys(filtersToQuery(filters)).length > 0;
  const back = typeof window !== "undefined" ? window.location.pathname + window.location.search : "/browse";
  const shown = items?.length ?? 0;

  return (
    <div className="browse" data-browse-ready={error ? "failed" : items === null ? "loading" : "ready"}>
      <SiteNav />
      <main className="browse-main">
        <header className="browse-head">
          <div className="browse-head-copy">
            <h1 className="type-title-1" data-browse-title="">
              Browse the lockers
            </h1>
            <p className="type-body text-paper-11">Second-hand from UCLM students. Pay from your wallet, pick up from a locker.</p>
          </div>
          {facts && facts.free !== null && facts.slots !== null && (
            <p className="browse-lockers surface-raised type-body-sm" data-browse-lockers={facts.free}>
              <Icon name="locker" size="md" />
              <span>
                <strong>{facts.free}</strong> of {facts.slots} lockers free for new listings
              </span>
            </p>
          )}
        </header>

        {facts && facts.categories.length > 0 && (
          <nav className="browse-cats" aria-label="Shop by category" data-browse-cats="">
            <button type="button" className="browse-cat" aria-pressed={!filters.category} data-browse-cat="" data-count={facts.total} onClick={() => setFilters({ ...filters, category: "" })}>
              <span>All</span>
              <span className="browse-cat-count tnum">{facts.total}</span>
            </button>
            {facts.categories.map((c) => (
              <button key={c.name} type="button" className="browse-cat" aria-pressed={filters.category === c.name} data-browse-cat={c.name} data-count={c.count} onClick={() => setFilters({ ...filters, category: filters.category === c.name ? "" : c.name })}>
                <span>{c.name}</span>
                <span className="browse-cat-count tnum">{c.count}</span>
              </button>
            ))}
          </nav>
        )}

        <FilterBar filters={filters} onChange={setFilters} result={result} onRetry={retry} />

        <section aria-label="Results" className="browse-results">
          {error ? (
            <StateBlock variant={variantOf(error)} art={<EmptyArt name={variantOf(error) === "offline" ? "offline" : "error"} size="sm" />} reason={reasonOf(error)} action={{ label: "Try again", onClick: retry }} data-browse-error="" />
          ) : items === null ? (
            <GridSkeleton count={8} />
          ) : items.length === 0 ? (
            filtered ? (
              <StateBlock variant="filtered" art={<EmptyArt name="search" size="sm" />} action={{ label: "Clear filters", onClick: () => setFilters(NO_FILTERS) }} data-browse-empty="filtered" />
            ) : (
              <StateBlock variant="empty" title="Nothing listed yet" art={<EmptyArt name="listings" size="sm" />} action={{ label: "List an item", href: "/sell" }} data-browse-empty="none">
                New listings show up here the moment they are in a locker.
              </StateBlock>
            )
          ) : (
            <>
              <Stagger items={items} getKey={(i) => i.id} className="browse-grid" render={(item) => <ItemCard item={item} signInHref={user ? undefined : `/auth/login?next=${encodeURIComponent(back)}`} />} data-browse-grid={items.length} />
              <footer className="browse-more">
                <p className="type-body-sm text-paper-11" data-browse-showing={`${shown}/${total}`} aria-live="polite">
                  Showing {shown} of {total}
                </p>
                {shown < total && (
                  <Button variant="outline" loading={more === "busy"} onClick={loadMore} data-browse-more="">
                    Load more
                  </Button>
                )}
                {more === "failed" && (
                  <p className="type-body-sm text-critical-11" role="alert" data-browse-more-failed="">
                    Could not load more. Try again.
                  </p>
                )}
              </footer>
            </>
          )}
        </section>
      </main>
    </div>
  );
}
