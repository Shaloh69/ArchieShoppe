"use client";

// Reference: design/references/motion/list-entrance/
//
// Harness for list entrance. Frames: a list of 12 showing each item's stagger slot (the first 8 staggered, the rest with
// the 8th), at rest. Live: ?live=browse&search=<text> loads the real browse list from the API two at a time through
// Stagger, with a tile/row switch and the API's real next page behind "Show more".

import { useCallback, useEffect, useState } from "react";

import { Button } from "@/components/button/button";
import { ItemCard } from "@/components/item-card/item-card";
import { Stagger, STAGGER_STEP_MS } from "@/components/stagger/stagger";
import { SegmentedControl } from "@/components/tabs/tabs";
import { itemsApi, type ApiItem } from "@/lib/api-client";

const ROWS = Array.from({ length: 12 }, (_, i) => ({ id: `row-${i + 1}`, n: i + 1 }));

function LiveBrowse({ search, limit }: { search: string; limit: string }) {
  const [items, setItems] = useState<ApiItem[]>([]);
  const [total, setTotal] = useState<number | null>(null);
  const [page, setPage] = useState(1);
  const [layout, setLayout] = useState<"tile" | "row">("tile");
  const load = useCallback(
    (p: number) =>
      itemsApi.browse({ limit, page: String(p), ...(search ? { search } : {}) }).then((r) => {
        setItems((old) => [...old, ...r.items.filter((x) => !old.some((o) => o.id === x.id))]);
        setTotal(r.total);
        setPage(p);
      }),
    [search, limit],
  );
  useEffect(() => {
    void load(1);
  }, [load]);

  return (
    <section data-live-browse={total === null ? "loading" : items.length} className="flex flex-col gap-sp-5">
      <SegmentedControl
        legend="Layout"
        name="layout"
        value={layout}
        onChange={(v) => setLayout(v as "tile" | "row")}
        options={[
          { value: "tile", label: "Tiles" },
          { value: "row", label: "Rows" },
        ]}
        data-layout-switch=""
      />
      <Stagger
        items={items}
        getKey={(i) => i.id}
        layoutKey={layout}
        className={layout === "tile" ? "grid grid-cols-2 gap-sp-4 md:grid-cols-3 xl:grid-cols-4" : "flex flex-col gap-sp-3"}
        render={(item) => <ItemCard item={item} layout={layout} />}
        data-live-list=""
      />
      {total !== null && items.length < total && (
        <Button variant="outline" onClick={() => void load(page + 1)} data-show-more="">
          Show more
        </Button>
      )}
    </section>
  );
}

export default function ListEntranceHarness() {
  const [q, setQ] = useState<{ live: string | null; search: string; limit: string } | undefined>(undefined);
  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    setQ({ live: p.get("live"), search: p.get("search") ?? "", limit: p.get("limit") ?? "2" });
  }, []);

  return (
    <main data-harness-ready className="surface-default min-h-screen px-sp-4 py-sp-8 text-paper-12">
      <header className="mb-sp-7 max-w-3xl">
        <p className="type-body-sm mb-sp-2 font-semibold uppercase tracking-wide text-paper-11">Shop motion</p>
        <h1 className="type-title-1 mb-sp-3">List entrance</h1>
        <p className="type-body text-paper-11">Items arrive in reading order, quickly; items already on screen never move again.</p>
      </header>
      {q === undefined ? null : q.live === "browse" ? (
        <LiveBrowse search={q.search} limit={q.limit} />
      ) : (
        <section aria-labelledby="slots" data-frame="slots">
          <h2 id="slots" className="type-title-3 mb-sp-4">Twelve items, at rest: the delay each one gets</h2>
          <Stagger
            as="ul"
            items={ROWS}
            getKey={(r) => r.id}
            className="grid max-w-3xl grid-cols-1 gap-sp-2 md:grid-cols-2"
            render={(r) => (
              <div className="surface-raised flex items-center justify-between rounded-card px-sp-4 py-sp-3">
                <span className="type-body">Item {r.n}</span>
                <span className="type-caption text-paper-11">{Math.min(r.n - 1, 7) * STAGGER_STEP_MS} ms</span>
              </div>
            )}
            data-fixed-list=""
          />
        </section>
      )}
    </main>
  );
}
