"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import NextLink from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { Input } from "@heroui/input";
import { Skeleton } from "@heroui/skeleton";

import { useAuth } from "@/contexts/auth-context";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { itemsApi, wishlistApi, type ApiItem } from "@/lib/api-client";
import { peso } from "@/lib/unithrift-format";
import { notifyError } from "@/lib/unithrift-toast";

/**
 * Category presentation.
 *
 * The emoji are decoration only — the label always carries the meaning, so an unknown
 * category degrades to a neutral tag rather than losing its identity.
 *
 * Previously this table also carried colour classes (bg-pink-100, bg-blue-100, …) which
 * were raw Tailwind palette values, not design tokens — five off-brand hues sitting on a
 * beige page. Chips now take their colour from the active/inactive state alone.
 */
const CATEGORY_EMOJI: Record<string, string> = {
  Clothing: "👕",
  Accessories: "👜",
  Shoes: "👟",
  Tech: "🎧",
};

/**
 * Condition badges.
 *
 * The keys are the values the database ACTUALLY stores — "Like New", "Good", "Fair" —
 * not the LIKE_NEW / GOOD / FAIR enum keys this table used to assume. That mismatch meant
 * every lookup missed and every badge fell through to a black pill, which on the beige
 * palette was the most visually wrong element on the page.
 *
 * Normalised on lookup so either shape resolves, since nothing constrains this column to
 * one spelling at the database level.
 */
const CONDITION_STYLE: Record<string, string> = {
  "like new": "bg-sage-100 text-sage-800",
  good: "bg-teal-100 text-teal-800",
  fair: "bg-amber-100 text-amber-800",
  new: "bg-sage-100 text-sage-800",
};

function conditionClass(condition?: string | null): string {
  const key = (condition ?? "").toLowerCase().replace(/_/g, " ").trim();
  return CONDITION_STYLE[key] ?? "bg-surface-bg-3 text-text-2";
}

type SortKey = "newest" | "price_asc" | "price_desc";
const SORT_OPTIONS: { key: SortKey; label: string }[] = [
  { key: "newest", label: "Newest" },
  { key: "price_asc", label: "Price ↑" },
  { key: "price_desc", label: "Price ↓" },
];

const gridVariants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.04 } },
};
const cardVariants = {
  hidden: { opacity: 0, y: 14, scale: 0.97 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.22, ease: [0.25, 0.1, 0.25, 1] },
  },
};

function ProductSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border border-border-subtle bg-surface-bg-1 shadow-sm">
      <Skeleton className="aspect-square w-full" />
      <div className="space-y-2 p-3">
        <Skeleton className="h-3.5 w-4/5 rounded" />
        <Skeleton className="h-3 w-2/3 rounded" />
        <Skeleton className="h-5 w-1/2 rounded" />
      </div>
    </div>
  );
}

function HeartButton({
  itemId,
  initialSaved,
  initialCount,
  onToggle,
}: {
  itemId: string;
  initialSaved: boolean;
  initialCount: number;
  onToggle?: (saved: boolean) => void;
}) {
  const { user } = useAuth();
  const [saved, setSaved] = useState(initialSaved);
  const [count, setCount] = useState(initialCount);
  const [busy, setBusy] = useState(false);

  const toggle = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      notifyError({
        title: "Login required",
        description: "Sign in to save items.",
      });
      return;
    }
    if (busy) return;
    setBusy(true);
    const next = !saved;
    setSaved(next);
    setCount((c) => (next ? c + 1 : Math.max(0, c - 1)));
    try {
      await wishlistApi.toggle(itemId);
      onToggle?.(next);
    } catch {
      setSaved(!next);
      setCount((c) => (!next ? c + 1 : Math.max(0, c - 1)));
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      className="absolute right-2 top-2 flex items-center gap-0.5 rounded-full bg-white/80 px-2 py-1 text-[10px] font-semibold shadow-sm backdrop-blur-sm transition-all duration-150 active:scale-90"
      onClick={toggle}
    >
      <motion.span
        animate={{ scale: saved ? [1, 1.35, 1] : 1 }}
        transition={{ duration: 0.25 }}
        className={saved ? "text-red-500" : "text-gray-400"}
        style={{ lineHeight: 1 }}
      >
        {saved ? "♥" : "♡"}
      </motion.span>
      {count > 0 && <span className="text-text-2">{count}</span>}
    </button>
  );
}

// Store recently viewed in localStorage
function recordRecentlyViewed(item: ApiItem) {
  try {
    const raw = localStorage.getItem("ut_recent") ?? "[]";
    const ids: string[] = JSON.parse(raw);
    const next = [item.id, ...ids.filter((id) => id !== item.id)].slice(0, 10);
    localStorage.setItem("ut_recent", JSON.stringify(next));
  } catch {
    /* ignore */
  }
}

export default function BrowsePage() {
  const [category, setCategory] = useState("all");
  const [sort, setSort] = useState<SortKey>("newest");
  const [query, setQuery] = useState("");
  const [items, setItems] = useState<ApiItem[]>([]);
  const [loading, setLoading] = useState(true);
  // Phase 2 §2.2: an API failure must not look identical to "no results". The previous
  // `catch { setItems([]) }` swallowed every error into the empty state, so a dead API
  // rendered a cheerful "No items found".
  const [error, setError] = useState<string | null>(null);
  // Categories come from the data, not from a hardcoded list. The mock list this page used
  // had drifted from what the catalogue actually contains, so real categories were missing
  // filters and dead ones had chips.
  const [knownCategories, setKnownCategories] = useState<string[]>([]);
  const [showFilters, setShowFilters] = useState(false);
  const debouncedQuery = useDebouncedValue(query, 300);

  const fetchItems = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params: Record<string, string> = { sortBy: sort };
      if (category !== "all") params.category = category;
      if (debouncedQuery) params.search = debouncedQuery;
      const res = await itemsApi.browse(params);
      setItems(res.items);

      // Keep the chip list in sync with what the catalogue actually holds. Only widen it
      // on an unfiltered view — a filtered response would otherwise shrink the filters to
      // whatever the current filter already matched, stranding the user in one category.
      if (category === "all" && !debouncedQuery) {
        const found = Array.from(
          new Set(res.items.map((i) => i.category).filter((c): c is string => Boolean(c))),
        ).sort();
        if (found.length) setKnownCategories(found);
      }
    } catch (err) {
      setItems([]);
      setError(err instanceof Error ? err.message : "Could not reach the marketplace.");
    } finally {
      setLoading(false);
    }
  }, [category, sort, debouncedQuery]);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  return (
    <div className="space-y-4">
      {/* Hero banner */}
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.26 }}
        className="hero-gradient relative overflow-hidden rounded-2xl px-5 py-5 text-white shadow-md"
      >
        <div className="pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-4 right-12 h-16 w-16 rounded-full bg-brand-gold-400/20 blur-xl" />
        <div className="relative">
          <p className="text-[11px] font-semibold uppercase tracking-[0.15em] opacity-80">
            Student Marketplace · UCLM
          </p>
          <h1 className="mt-0.5 text-2xl font-extrabold leading-tight">
            Find a Deal
          </h1>
          <p className="mt-1 text-sm opacity-90">
            Second-hand items — priced by students, for students
          </p>
        </div>
        {/* Hidden below sm: at phone widths the subtitle wraps to two lines and collides
            with this. Decoration must never sit on top of copy. */}
        <span className="pointer-events-none absolute bottom-3 right-5 hidden select-none text-5xl opacity-80 sm:block">
          🛍️
        </span>
      </motion.div>

      {/* Search + filter toggle */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.06 }}
        className="flex gap-2"
      >
        <Input
          classNames={{
            inputWrapper:
              "bg-surface-bg-1 border border-border-strong shadow-sm hover:border-brand-primary-400 transition-colors flex-1",
            input: "text-text-1 placeholder:text-text-4",
          }}
          placeholder="Search items…"
          startContent={
            <svg
              className="shrink-0 text-text-4"
              fill="none"
              height="16"
              stroke="currentColor"
              strokeWidth="2"
              viewBox="0 0 24 24"
              width="16"
            >
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.35-4.35" />
            </svg>
          }
          value={query}
          onValueChange={setQuery}
        />
        <button
          className={`flex h-10 items-center gap-1.5 rounded-xl border px-3 text-sm font-medium transition-all ${showFilters ? "border-brand-primary-500 bg-brand-primary-50 text-brand-primary-600" : "border-border-strong bg-surface-bg-1 text-text-2"}`}
          onClick={() => setShowFilters((v) => !v)}
        >
          <svg
            fill="none"
            height="14"
            stroke="currentColor"
            strokeWidth="2"
            viewBox="0 0 24 24"
            width="14"
          >
            <line x1="4" x2="20" y1="6" y2="6" />
            <line x1="8" x2="16" y1="12" y2="12" />
            <line x1="12" x2="12" y1="18" y2="18" />
          </svg>
          Filter
        </button>
      </motion.div>

      {/* Sort strip (always visible) */}
      <div
        className="flex items-center gap-2 overflow-x-auto pb-0.5"
        style={{ scrollbarWidth: "none" }}
      >
        <span className="shrink-0 text-[11px] font-semibold uppercase tracking-wide text-text-4">
          Sort:
        </span>
        {SORT_OPTIONS.map((opt) => (
          <button
            key={opt.key}
            onClick={() => setSort(opt.key)}
            className={`shrink-0 rounded-full border px-3 py-1 text-xs font-medium transition-all ${
              sort === opt.key
                ? "border-brand-primary-600 bg-brand-primary-600 text-white"
                : "border-border-strong bg-surface-bg-1 text-text-2 hover:border-brand-primary-400"
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {/* Category pills */}
      <motion.div
        initial={{ opacity: 0, x: -8 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 0.1 }}
        className="flex gap-2 overflow-x-auto pb-1"
        style={{ scrollbarWidth: "none" }}
      >
        <button
          className={`shrink-0 rounded-full border px-4 py-1.5 text-sm font-medium transition-all duration-150 ${
            category === "all"
              ? "border-brand-primary-600 bg-brand-primary-600 text-white shadow-sm"
              : "border-border-strong bg-surface-bg-1 text-text-2 hover:border-brand-primary-400 hover:bg-brand-primary-50"
          }`}
          onClick={() => setCategory("all")}
        >
          All
        </button>
        {knownCategories.map((cat) => {
          const active = category === cat;
          return (
            <button
              key={cat}
              className={`shrink-0 flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium transition-all duration-150 ${
                active
                  ? "border-brand-primary-600 bg-brand-primary-600 text-white shadow-sm"
                  : "border-border-strong bg-surface-bg-1 text-text-2 hover:border-brand-primary-400 hover:bg-brand-primary-50"
              }`}
              onClick={() => setCategory(cat)}
            >
              <span className="text-base leading-none">{CATEGORY_EMOJI[cat] ?? "🏷️"}</span>
              {cat}
            </button>
          );
        })}
      </motion.div>

      {/* Count. Suppressed on error: "0 items found" is a claim about the catalogue, and
          when the request failed we do not actually know how many items there are. */}
      {!loading && !error && (
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-xs text-text-4"
        >
          {items.length} item{items.length !== 1 ? "s" : ""} found
        </motion.p>
      )}

      {/* Product grid */}
      {loading ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <ProductSkeleton key={i} />
          ))}
        </div>
      ) : error ? (
        /*
         * Error state — Phase 2 §2.2. Distinct from the empty state below, because
         * "nothing is listed right now" and "we could not reach the server" call for
         * completely different actions from the reader, and the previous code showed the
         * first message for both.
         */
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="mx-auto max-w-md rounded-2xl border border-border-subtle bg-surface-bg-1 px-6 py-12 text-center shadow-sm"
        >
          <p className="text-4xl">🔌</p>
          <p className="mt-3 font-semibold text-text-1">Couldn&apos;t load listings</p>
          <p className="mt-1 text-sm text-text-2">{error}</p>
          <button
            className="btn-cta mt-5 rounded-xl px-5 py-2 text-sm"
            type="button"
            onClick={() => fetchItems()}
          >
            Try again
          </button>
        </motion.div>
      ) : items.length === 0 ? (
        /*
         * Empty state. Note this is genuinely common here rather than an edge case: there
         * are only six physical lockers, so the catalogue can never hold more than six
         * active listings at once and an empty browse is a normal Tuesday, not a fault.
         */
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="py-16 text-center"
        >
          <p className="text-4xl">📦</p>
          <p className="mt-2 font-semibold text-text-2">
            {category !== "all" || debouncedQuery ? "No matches" : "Nothing listed yet"}
          </p>
          <p className="mt-1 text-sm text-text-3">
            {category !== "all" || debouncedQuery
              ? "Try a different category or search term"
              : "Be the first to list something — rent a locker and drop it off."}
          </p>
          {(category !== "all" || debouncedQuery) && (
            <button
              className="mt-4 text-sm font-medium text-brand-primary-700 underline underline-offset-4"
              type="button"
              onClick={() => {
                setCategory("all");
                setQuery("");
              }}
            >
              Clear filters
            </button>
          )}
        </motion.div>
      ) : (
        <motion.div
          className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:gap-4"
          variants={gridVariants}
          initial="hidden"
          animate="visible"
        >
          {items.map((item) => (
            <motion.div key={item.id} variants={cardVariants}>
              <NextLink
                className="block"
                href={`/item/${item.id}`}
                onClick={() => recordRecentlyViewed(item)}
              >
                <div className="overflow-hidden rounded-2xl border border-border-subtle bg-surface-bg-1 shadow-sm">
                  {/* Image */}
                  <div className="relative aspect-square w-full overflow-hidden bg-surface-bg-3">
                    {item.imageUrl ? (
                      <img
                        alt={item.title}
                        className="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
                        src={
                          item.imageUrl.startsWith("http")
                            ? item.imageUrl
                            : `${process.env.NEXT_PUBLIC_API_URL}${item.imageUrl}`
                        }
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-brand-primary-100 to-brand-gold-50 text-4xl">
                        {CATEGORY_EMOJI[item.category ?? ""] ?? "🏷️"}
                      </div>
                    )}
                    {/* Condition badge */}
                    <span
                      className={`absolute left-2 top-2 rounded-full px-2 py-0.5 text-[10px] font-semibold backdrop-blur-sm ${conditionClass(item.condition)}`}
                    >
                      {item.condition}
                    </span>
                    {/* Heart/save button */}
                    <HeartButton
                      itemId={item.id}
                      initialSaved={item.isSaved ?? false}
                      initialCount={item.savedCount ?? 0}
                    />
                  </div>

                  {/* Info */}
                  <div className="p-3">
                    <p className="line-clamp-2 text-sm font-semibold leading-snug text-text-1">
                      {item.title}
                    </p>
                    {item.seller?.fullName && (
                      <p className="mt-0.5 truncate text-[11px] text-text-4">
                        {item.seller.fullName}
                      </p>
                    )}
                    {/*
                      * `displayPrice` is the buyer-facing total: the seller's asking price
                      * plus the platform fee (itemService: price * (1 + feeRate)).
                      *
                      * This used to render the seller's `price` beneath it with a
                      * STRIKETHROUGH — the universal visual language for "was this, now
                      * cheaper". But price is LOWER than displayPrice, so every card
                      * advertised the fee-inclusive markup as a discount. Replaced with an
                      * honest annotation: one price, stated as including the fee.
                      */}
                    <div className="mt-2">
                      <p className="text-base font-extrabold text-brand-primary-700">
                        {peso(Number(item.displayPrice ?? item.price))}
                      </p>
                      {item.displayPrice &&
                        Number(item.displayPrice) !== Number(item.price) && (
                          <p className="text-[10px] text-text-3">incl. service fee</p>
                        )}
                    </div>
                  </div>
                </div>
              </NextLink>
            </motion.div>
          ))}
        </motion.div>
      )}
    </div>
  );
}
