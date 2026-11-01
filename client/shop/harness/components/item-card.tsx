"use client";

// Reference: design/references/shop/components/item-card/
//
// Harness for the shop's product card: tiles in the browse grid (2 columns on a phone, 3 at 768,
// 4 at 1440) and rows in a list, in every state: a photo, no photo, a broken photo, a long title,
// saved, saving, signed out, loading. Live: ?live=browse[&search=<text>] lists the real browse
// results (GET /api/items) as cards whose hearts save for whoever is signed in.

import { useEffect, useState, type ReactNode } from "react";

import { ItemCard, ItemCardSkeleton, type CardItem } from "@/components/item-card/item-card";
import { Toaster } from "@/components/toast/toast";
import { useAuth } from "@/contexts/auth-context";
import { itemsApi, type ApiItem } from "@/lib/api-client";

// A real photo from the imagery harness's fixtures; anything else is drawn by the photo's states.
const PHOTO = "/harness/imagery/jacket-3x4.jpg";

const base = { category: "Clothing", serviceFee: 12, savedCount: 3, isSaved: false } as const;
const ITEMS: Record<string, CardItem> = {
  jacket: { ...base, id: "h-jacket", title: "Denim jacket, size M", condition: "GOOD", price: "150.00", displayPrice: 162, imageUrl: PHOTO },
  calc: { ...base, id: "h-calc", title: "Casio fx-991EX scientific calculator", category: "Tech", condition: "LIKE_NEW", price: "700.00", displayPrice: 756, serviceFee: 56, savedCount: 12, imageUrl: undefined },
  long: {
    ...base,
    id: "h-long",
    title: "Engineering drawing set with T-square, triangles, compass and a carrying tube, barely used for one semester",
    category: "Accessories",
    condition: "FAIR",
    price: "420.00",
    displayPrice: 453.6,
    serviceFee: 33.6,
    savedCount: 1,
    imageUrl: "/media/does-not-exist.jpg",
  },
  books: { ...base, id: "h-books", title: "Canvas sneakers, size 8", category: "Shoes", condition: "NEW", price: "99.00", displayPrice: 106.92, serviceFee: 7.92, savedCount: 0, imageUrl: undefined },
};

function Frame({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-sp-2" data-frame={id}>
      <span className="type-caption text-paper-11">{label}</span>
      {children}
    </div>
  );
}

const GRID = "grid grid-cols-2 gap-x-sp-4 gap-y-sp-6 md:grid-cols-3 xl:grid-cols-4";

// ── live ──────────────────────────────────────────────────────────────────────

function LiveBrowse({ search }: { search: string }) {
  const { user, loading } = useAuth();
  const [items, setItems] = useState<ApiItem[] | null>(null);
  const [total, setTotal] = useState(0);
  useEffect(() => {
    if (loading) return;
    itemsApi.browse({ limit: "8", ...(search ? { search } : {}) }).then(
      (r) => {
        setItems(r.items);
        setTotal(r.total);
      },
      () => setItems([]),
    );
  }, [search, loading, user?.id]);
  const back = typeof window !== "undefined" ? window.location.pathname + window.location.search : "/browse";
  return (
    <div data-live-browse={items ? total : "loading"}>
      <ul className={GRID}>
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

export default function ItemCardHarness() {
  const [live, setLive] = useState<{ kind: string; search: string } | null>(null);
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    if (q.get("live")) setLive({ kind: q.get("live")!, search: q.get("search") ?? "" });
  }, []);

  return (
    <main data-harness-ready className="surface-default min-h-screen px-sp-4 py-sp-8 text-paper-12 md:px-sp-6">
      <header className="mb-sp-7 max-w-3xl">
        <p className="type-body-sm mb-sp-2 font-semibold uppercase tracking-wide text-paper-11">Shop components</p>
        <h1 className="type-title-1 mb-sp-3">Item cards</h1>
        <p className="type-body text-paper-11">
          One item for sale: the photo, the heart to save it, the title, its condition, what you pay and that it waits in a
          locker. The whole card opens the item.
        </p>
      </header>

      {live?.kind === "browse" && (
        <section aria-labelledby="live" className="mb-sp-8">
          <h2 id="live" className="type-title-2 mb-sp-4">
            Live: the real API
          </h2>
          <LiveBrowse search={live.search} />
        </section>
      )}

      <section aria-labelledby="tiles" className="mb-sp-8">
        <h2 id="tiles" className="type-title-2 mb-sp-2">
          Tiles
        </h2>
        <p className="type-body-sm mb-sp-4 max-w-2xl text-paper-11">The browse grid: two across on a phone, three at 768, four from 1280.</p>
        <div className={GRID}>
          <Frame id="photo" label="a photo">
            <ItemCard item={ITEMS.jacket} preview={{ photo: "loaded" }} />
          </Frame>
          <Frame id="saved" label="saved">
            <ItemCard item={{ ...ITEMS.calc, isSaved: true }} />
          </Frame>
          <Frame id="long" label="a long title, a broken photo">
            <ItemCard item={ITEMS.long} preview={{ photo: "broken" }} />
          </Frame>
          <Frame id="busy" label="saving">
            <ItemCard item={ITEMS.books} preview={{ save: { busy: true } }} />
          </Frame>
          <Frame id="signed-out" label="signed out: the heart signs in">
            <ItemCard item={ITEMS.books} signInHref="/auth/login?next=%2Fbrowse" />
          </Frame>
          <Frame id="loading" label="loading">
            <ItemCardSkeleton />
          </Frame>
        </div>
      </section>

      <section aria-labelledby="rows" className="mb-sp-8">
        <h2 id="rows" className="type-title-2 mb-sp-2">
          Rows
        </h2>
        <p className="type-body-sm mb-sp-4 max-w-2xl text-paper-11">The same card on its side, for Saved and lists.</p>
        <ul className="grid max-w-2xl gap-sp-5">
          <li data-frame="row-photo">
            <ItemCard item={ITEMS.jacket} layout="row" preview={{ photo: "loaded" }} />
          </li>
          <li data-frame="row-saved">
            <ItemCard item={{ ...ITEMS.long, isSaved: true }} layout="row" preview={{ photo: "none" }} />
          </li>
          <li data-frame="row-loading">
            <ItemCardSkeleton layout="row" />
          </li>
        </ul>
      </section>

      <Toaster />
    </main>
  );
}
