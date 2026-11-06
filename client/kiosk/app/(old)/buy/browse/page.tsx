"use client";

import { useCallback, useEffect, useState } from "react";
import NextLink from "next/link";
import { Button } from "@heroui/button";
import { Mascot } from "@unithrift/design-system/react";

import { useAuth } from "@/contexts/auth-context";
import { assetUrl, itemsApi, type ApiItem } from "@/lib/api-client";
import { categories, conditionLabel } from "@/lib/unithrift-mocks";
import { peso } from "@/lib/unithrift-format";
import { KioskLoading } from "@/components/unithrift/kiosk-loading";
import { KioskSteps } from "@/components/unithrift/kiosk-screen-header";
import { BUY_STEPS } from "@/components/unithrift/kiosk-task-screens";

export default function KioskBuyBrowsePage() {
  const { user } = useAuth();
  const [category, setCategory] = useState("all");
  const [items, setItems] = useState<ApiItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchItems = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params: Record<string, string> = {};
      if (category !== "all") params.category = category;
      const res = await itemsApi.browse(params);
      setItems(res.items);
    } catch (e) {
      // Distinct from "genuinely zero listings" — a dead API showing the same "No items
      // available" copy as a real empty catalogue told a buyer to give up when the fix was
      // just to retry. Same bug class already fixed on shop's /browse (Phase 2 §2.2).
      setItems([]);
      setError((e as Error).message || "Couldn't reach the server");
    } finally {
      setLoading(false);
    }
  }, [category]);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  const balance = Number(user?.walletBalance ?? 0);

  // Phase 5B §5B.7. Template: design/templates/kiosk-buy-browse.png (Dribbble "kiosk
  // product catalog"): image-led tiles, categories as pills along the top, the wallet in
  // view. Was a 3xl heading over HeroUI cards a third of the portrait screen wide.
  return (
    // pt-32 keeps the header clear of the toast column (top right), which shows the login
    // toast right as this screen arrives and would otherwise sit on the wallet balance.
    <div className="mx-auto w-full max-w-5xl px-2 pb-8 pt-32">
      <header className="flex items-end justify-between gap-6">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-border-subtle bg-surface-bg-2 px-4 py-1.5 text-base font-semibold uppercase tracking-[0.14em] text-brand-primary-700">
            <span aria-hidden className="h-2 w-2 rounded-full bg-brand-primary-500" />
            Buy now
          </span>
          <h1 className="mt-3 text-5xl font-semibold tracking-tight text-text-1">Pick an item</h1>
        </div>
        <div className="flex shrink-0 items-center gap-4 rounded-2xl border border-border-subtle bg-surface-bg-1 px-5 py-3">
          <Mascot className="h-14 w-14" />
          <p className="text-lg text-text-2">
            Balance{" "}
            <span className="block text-3xl font-bold text-text-1">{peso(balance)}</span>
          </p>
        </div>
      </header>

      <KioskSteps className="mt-10" current={1} steps={BUY_STEPS} />

      <div aria-label="Categories" className="mt-8 flex flex-wrap gap-3" role="group">
        {["all", ...categories].map((entry) => (
          <Button
            key={entry}
            aria-pressed={category === entry}
            className={`h-16 rounded-full px-8 text-xl ${
              category === entry
                ? "bg-brand-primary-700 font-semibold text-white"
                : "border border-border-subtle bg-surface-bg-1 text-text-2 hover:bg-surface-bg-3"
            }`}
            onPress={() => setCategory(entry)}
          >
            {entry === "all" ? "All" : entry}
          </Button>
        ))}
      </div>

      <div className="mt-8">
        {loading ? (
          <KioskLoading label="Finding items…" className="py-24" />
        ) : error ? (
          <div className="flex flex-col items-center gap-4 rounded-[2rem] border border-status-danger-600/40 bg-surface-bg-2 p-12 text-center">
            <p aria-hidden className="text-5xl">🔌</p>
            <p className="text-3xl font-semibold text-text-1">Couldn&apos;t load listings</p>
            <p className="text-xl text-text-2">{error}</p>
            <Button className="h-20 min-w-64 btn-cta text-xl font-semibold" onPress={() => fetchItems()}>
              Try again
            </Button>
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center gap-4 rounded-[2rem] border border-border-subtle bg-surface-bg-2 p-12 text-center">
            <Mascot className="h-28 w-28" />
            <p className="text-3xl font-semibold text-text-1">No items available.</p>
            <p className="text-xl text-text-2">
              {category === "all" ? "Nothing is for sale right now. Check back soon." : "Try another category."}
            </p>
          </div>
        ) : (
          <ul className="grid grid-cols-2 gap-6">
            {items.map((item, i) => (
              <li key={item.id} className="kiosk-rise" style={{ animationDelay: `${Math.min(i, 8) * 60}ms` }}>
                <NextLink
                  className="focus-ring group flex h-full flex-col overflow-hidden rounded-[1.75rem] border border-border-subtle bg-surface-bg-1 text-text-1 shadow-[0_18px_40px_-28px_rgba(46,42,36,0.45)] hover:text-text-1 active:scale-[0.98]"
                  href={`/buy/item/${item.id}`}
                >
                  {item.imageUrl ? (
                    <img
                      alt={item.title}
                      className="aspect-[4/3] w-full object-cover"
                      src={assetUrl(item.imageUrl)}
                    />
                  ) : (
                    <div className="aspect-[4/3] bg-gradient-to-br from-brand-primary-900 to-brand-primary-700" />
                  )}
                  <div className="flex flex-1 flex-col gap-2 p-6">
                    <span className="w-fit rounded-full bg-surface-bg-3 px-3 py-1 text-base font-medium text-text-2">
                      {conditionLabel(item.condition)}
                    </span>
                    <p className="text-2xl font-semibold leading-snug">{item.title}</p>
                    <div className="mt-auto flex items-center justify-between pt-3">
                      <p className="text-3xl font-bold text-brand-primary-800">
                        {peso(item.displayPrice ?? Number(item.price))}
                      </p>
                      <span className="rounded-full bg-brand-action-700 px-6 py-3 text-lg font-semibold text-white">
                        View
                      </span>
                    </div>
                  </div>
                </NextLink>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
