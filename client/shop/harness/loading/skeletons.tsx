"use client";

// Reference: design/references/loading/skeletons/
//
// Harness for the shared skeletons. Frames: a progressive page (real heading and filters over a skeleton grid), list
// rows with thumbs and with avatars, an item page, a paragraph, a list on a raised card. Live: ?live=grid[&search=]
// loads the real browse list from the API through the skeleton, then the real cards (or the empty / error state).

import { useEffect, useState, type ReactNode } from "react";

import { EmptyArt } from "@/components/imagery/empty-art";
import { ItemCard } from "@/components/item-card/item-card";
import { DetailSkeleton, GridSkeleton, ListSkeleton, SkeletonGroup, TextSkeleton } from "@/components/skeleton/skeleton";
import { StateBlock, variantOf } from "@/components/state-block/state-block";
import { itemsApi, type ApiItem } from "@/lib/api-client";

const LIMIT = 8;

function Frame({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-sp-2" data-frame={id}>
      <span className="type-caption text-paper-11">{label}</span>
      {children}
    </div>
  );
}

function PageHead({ count }: { count?: number }) {
  return (
    <div className="mb-sp-5 flex flex-col gap-sp-3" data-page-head="">
      <h2 className="type-title-2">Browse</h2>
      <p className="type-body-sm text-paper-11" data-live-count={count === undefined ? undefined : count}>
        {count === undefined ? "Everything listed by UCLM students" : `${count} items`}
      </p>
    </div>
  );
}

function LiveGrid({ search }: { search: string }) {
  const [state, setState] = useState<{ kind: "loading" } | { kind: "ready"; items: ApiItem[]; total: number } | { kind: "failed"; error: unknown }>({ kind: "loading" });
  useEffect(() => {
    itemsApi.browse({ limit: String(LIMIT), ...(search ? { search } : {}) }).then(
      (r) => setState({ kind: "ready", items: r.items, total: r.total }),
      (error) => setState({ kind: "failed", error }),
    );
  }, [search]);
  return (
    <section data-live-grid={state.kind}>
      <PageHead count={state.kind === "ready" ? state.total : undefined} />
      {state.kind === "loading" ? (
        <SkeletonGroup label="Loading items" data-live-skeleton="">
          <GridSkeleton count={LIMIT} />
        </SkeletonGroup>
      ) : state.kind === "failed" ? (
        <StateBlock variant={variantOf(state.error)} art={<EmptyArt name={variantOf(state.error) === "offline" ? "offline" : "error"} size="sm" />} />
      ) : state.items.length === 0 ? (
        <StateBlock variant="filtered" art={<EmptyArt name="search" size="sm" />} />
      ) : (
        <div className="skeleton-grid" data-live-cards={state.items.length}>
          {state.items.map((item) => (
            <ItemCard key={item.id} item={item} />
          ))}
        </div>
      )}
    </section>
  );
}

export default function SkeletonsHarness() {
  const [q, setQ] = useState<{ live: string | null; search: string } | undefined>(undefined);
  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    setQ({ live: p.get("live"), search: p.get("search") ?? "" });
  }, []);

  return (
    <main data-harness-ready className="surface-default min-h-screen px-sp-4 py-sp-8 text-paper-12">
      <header className="mb-sp-7 max-w-3xl">
        <p className="type-body-sm mb-sp-2 font-semibold uppercase tracking-wide text-paper-11">Shop loading</p>
        <h1 className="type-title-1 mb-sp-3">Skeletons</h1>
        <p className="type-body text-paper-11">The shape of the content before it arrives; the page around it is already real.</p>
      </header>
      {q === undefined ? null : q.live === "grid" ? (
        <LiveGrid search={q.search} />
      ) : (
        <div className="flex flex-col gap-sp-8">
          <Frame id="progressive" label="Progressive: the heading is real, the grid is loading">
            <div>
              <PageHead />
              <SkeletonGroup label="Loading items">
                <GridSkeleton count={8} />
              </SkeletonGroup>
            </div>
          </Frame>
          <div className="grid gap-sp-6 md:grid-cols-2">
            <Frame id="list-thumb" label="Orders, listings: thumb, two lines, amount">
              <SkeletonGroup label="Loading your orders">
                <ListSkeleton rows={4} />
              </SkeletonGroup>
            </Frame>
            <Frame id="list-circle" label="Reviews, people: avatar rows">
              <SkeletonGroup label="Loading reviews">
                <ListSkeleton rows={4} thumb="circle" />
              </SkeletonGroup>
            </Frame>
          </div>
          <Frame id="detail" label="An item page">
            <SkeletonGroup label="Loading the item">
              <DetailSkeleton />
            </SkeletonGroup>
          </Frame>
          <div className="grid gap-sp-6 md:grid-cols-2">
            <Frame id="text" label="A paragraph">
              <SkeletonGroup label="Loading">
                <TextSkeleton lines={4} />
              </SkeletonGroup>
            </Frame>
            <Frame id="raised" label="On a raised card">
              <div className="surface-raised rounded-card p-sp-4">
                <SkeletonGroup label="Loading wallet activity">
                  <ListSkeleton rows={3} thumb="none" />
                </SkeletonGroup>
              </div>
            </Frame>
          </div>
        </div>
      )}
    </main>
  );
}
