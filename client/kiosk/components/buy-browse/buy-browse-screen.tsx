"use client";

// Reference: design/references/pages/kiosk-buy-browse/ (built from gated items: components/screen-header, components/item-card
// (row form), components/filter-bar and elements/chip-badge (category chips with counts), elements/price, theming/imagery,
// components/state-block).
//
// /buy/browse: what is in the lockers right now, for a signed-in buyer. The flow's header (Sign out instead of Cancel), a
// wallet line (who is signed in, the balance), the categories as chips with their real counts, newest or cheapest first, then
// one column of rows: the photo, the title, the condition, the locker it is in, the price, and whether the wallet covers it.
// Signed out, it sends you to sign in (the old screen showed "Log in" ticked and ₱0 to nobody).

import { useCallback, useEffect, useState } from "react";
import NextLink from "next/link";
import { useRouter } from "next/navigation";

import { useAuth } from "@/contexts/auth-context";
import { useArrivalSignIn } from "@/components/buy-login/arrival-sign-in";
import { itemsApi, type ApiItem } from "@/lib/api-client";
import { categories as CATEGORIES, conditionLabel } from "@/lib/unithrift-mocks";
import { ScreenHeader } from "@/components/screen-header/screen-header";
import { ItemPhoto } from "@/components/imagery/item-photo";
import { formatPeso } from "@/components/price/format";
import { Icon } from "@/components/icon/icon";
import { SHOP_STEPS } from "@/components/buy-login/buy-login-screen";

import "./buy-browse.css";

export const BROWSE_LIMIT = 50;
type Sort = "newest" | "price_asc";

type Load = { state: "loading" } | { state: "ready"; items: ApiItem[]; total: number } | { state: "failed" };

export function browseParams(category: string, sort: Sort): Record<string, string> {
  return { ...(category === "all" ? {} : { category }), sortBy: sort, limit: String(BROWSE_LIMIT) };
}

export function BuyBrowseScreen() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [category, setCategory] = useState("all");
  const [sort, setSort] = useState<Sort>("newest");
  const [load, setLoad] = useState<Load>({ state: "loading" });
  const [counts, setCounts] = useState<{ total: number; byCategory: Record<string, number> } | null>(null);

  // Signed out on arrival (a reload, an expired session): sign in first. Only on arrival: a session that ends while this
  // screen is shown was ended by a move elsewhere (Sign out, the idle guard), which goes to /welcome; redirecting here too
  // raced it and left the next person on a sign-in form (measured 2026-11-07, kiosk-idle-timeout.spec.ts).
  useArrivalSignIn(authLoading, !!user);

  const fetchItems = useCallback(async () => {
    setLoad({ state: "loading" });
    try {
      const res = await itemsApi.browse(browseParams(category, sort));
      setLoad({ state: "ready", items: res.items, total: res.total });
    } catch {
      setLoad({ state: "failed" });
    }
  }, [category, sort]);

  useEffect(() => {
    if (user) void fetchItems();
  }, [fetchItems, user]);

  useEffect(() => {
    if (!user) return;
    itemsApi
      .summary()
      .then((s) => setCounts({ total: s.total, byCategory: Object.fromEntries(s.categories.map((c) => [c.name, c.count])) }))
      .catch(() => setCounts(null));
  }, [user]);

  if (!user) {
    return <div className="bb" data-buy-browse="signed-out" aria-busy="true" />;
  }

  const balance = Number(user.walletBalance ?? 0);
  const firstName = user.fullName?.split(" ")[0] ?? "you";
  const chip = (key: string, label: string, count?: number) => (
    <button
      key={key}
      type="button"
      className="bb-chip type-body-lg"
      aria-pressed={category === key}
      data-category={key}
      onClick={() => setCategory(key)}
    >
      {category === key && <Icon name="success" size="sm" />}
      {label}
      {count !== undefined && <span className="bb-chip-count">{count}</span>}
    </button>
  );

  return (
    <div className="bb" data-buy-browse={load.state}>
      <ScreenHeader
        steps={SHOP_STEPS}
        current={1}
        title="Pick something"
        description="Everything here is in a locker in front of you."
        onCancel={() => router.push("/welcome")}
        cancelLabel="Sign out"
      />

      <section className="bb-wallet" aria-label="Your wallet">
        <span className="bb-wallet-who type-body-lg">
          <Icon name="person" size="sm" />
          Signed in as <strong>{firstName}</strong>
        </span>
        <span className="bb-wallet-balance" data-balance={balance.toFixed(2)}>
          <span className="type-body text-paper-11">Wallet</span>
          <strong className="type-title-3">{formatPeso(balance)}</strong>
        </span>
      </section>

      <div className="bb-filters">
        <div className="bb-chips" role="group" aria-label="Categories">
          {chip("all", "All", counts?.total)}
          {CATEGORIES.map((c) => chip(c, c, counts ? counts.byCategory[c] ?? 0 : undefined))}
        </div>
        <div className="bb-sort" role="group" aria-label="Order">
          {(
            [
              ["newest", "Newest"],
              ["price_asc", "Cheapest"],
            ] as const
          ).map(([key, label]) => (
            <button key={key} type="button" className="bb-sort-button type-body" aria-pressed={sort === key} data-sort={key} onClick={() => setSort(key)}>
              {label}
            </button>
          ))}
        </div>
      </div>

      {load.state === "loading" && (
        <ul className="bb-rows" aria-busy="true" aria-label="Loading listings">
          {Array.from({ length: 4 }, (_, i) => (
            <li key={i} className="bb-row bb-row-bone" />
          ))}
        </ul>
      )}

      {load.state === "failed" && (
        <div className="bb-state" data-bb-state="error">
          <Icon name="error" size="xl" />
          <h2 className="type-title-3">Could not load the listings</h2>
          <p className="type-body-lg text-paper-11">UniThrift did not answer. Your wallet and orders are fine.</p>
          <button type="button" className="bb-retry type-title-4" onClick={() => void fetchItems()}>
            Try again
          </button>
        </div>
      )}

      {load.state === "ready" && load.items.length === 0 && (
        <div className="bb-state" data-bb-state="empty">
          <Icon name="locker" size="xl" />
          <h2 className="type-title-3">{category === "all" ? "Nothing for sale right now" : `No ${category.toLowerCase()} right now`}</h2>
          <p className="type-body-lg text-paper-11">
            {category === "all" ? "New listings arrive through the day." : "Try another category."}
          </p>
          {category !== "all" && (
            <button type="button" className="bb-retry type-title-4" onClick={() => setCategory("all")}>
              Show everything
            </button>
          )}
        </div>
      )}

      {load.state === "ready" && load.items.length > 0 && (
        <>
          <p className="bb-count type-body text-paper-11" data-bb-count={load.items.length}>
            {load.total > load.items.length ? `Showing ${load.items.length} of ${load.total}` : `${load.items.length} for sale`}
          </p>
          <ul className="bb-rows">
            {load.items.map((item) => {
              const price = Number(item.displayPrice ?? item.price);
              const short = price - balance;
              return (
                <li key={item.id}>
                  <NextLink href={`/buy/item/${item.id}`} className="bb-row" data-item={item.id} data-affordable={short <= 0 ? "" : undefined}>
                    <ItemPhoto src={item.imageUrl} title={item.title} category={item.category} ratio="thumb" className="bb-row-photo" />
                    <span className="bb-row-main">
                      <span className="bb-row-title type-title-4">{item.title}</span>
                      <span className="bb-row-meta type-body text-paper-11">
                        {conditionLabel(item.condition)} · {item.category}
                      </span>
                      {item.slotId && (
                        <span className="bb-row-locker type-body-sm">
                          <Icon name="locker" size="xs" />
                          In locker {item.slotId}
                        </span>
                      )}
                    </span>
                    <span className="bb-row-side">
                      <strong className="bb-row-price type-title-3">{formatPeso(price)}</strong>
                      <span className="bb-row-fit type-body-sm" data-fit={short <= 0 ? "yes" : "no"}>
                        {short <= 0 ? "Your wallet covers it" : `${formatPeso(short)} more than your wallet`}
                      </span>
                    </span>
                  </NextLink>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}
