"use client";

// Reference: design/references/pages/shop-home/
//
// The shop front. A split hero: the promise, a search and the real categories with their counts (ref-01's search-first
// hero and its "trending" line) | the live state of the six lockers beside the mascot (ref-02's split hero); three stat
// tiles under it (ref-02): items listed, lockers free, the buyer's service fee, all from the API. Then, for a signed-in
// buyer, their orders on hold with the pickup code; the newest real listings (ref-01's "newly listed" row); price bands
// with real counts (ref-02's "Shop by price"); a short illustrated how-it-works. Only real data, never "verified".

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, type FormEvent } from "react";

import { Button, ButtonLink } from "@/components/button/button";
import { CodeInline } from "@/components/code-display/code-display";
import { Icon } from "@/components/icon/icon";
import { EmptyArt } from "@/components/imagery/empty-art";
import { OnboardingArt, type OnboardingArtName } from "@/components/imagery/onboarding-art";
import { ItemCard } from "@/components/item-card/item-card";
import { Mascot } from "@/components/mascot/mascot";
import { SiteNav } from "@/components/nav/nav";
import { formatPeso } from "@/components/rolling-number/rolling-number";
import { Bone, GridSkeleton, SkeletonGroup } from "@/components/skeleton/skeleton";
import { Stagger } from "@/components/stagger/stagger";
import { StateBlock, variantOf } from "@/components/state-block/state-block";
import { SearchField } from "@/components/text-field/text-field";
import { TutorialDialog } from "@/components/tutorial/tutorial";
import { useAuth } from "@/contexts/auth-context";
import { configApi, itemsApi, lockersApi, ordersApi, type ApiItem, type ApiLockerSlot, type ApiOrder } from "@/lib/api-client";

import "./shop-home.css";

type Load<T> = { kind: "loading" } | { kind: "ready"; data: T } | { kind: "failed"; error: unknown };

interface Front {
  summary: { total: number; categories: { name: string; count: number }[]; priceBuckets: { max: number; count: number }[] };
  slots: ApiLockerSlot[];
  feePct: number;
  fresh: ApiItem[];
}

const STEPS: { art: OnboardingArtName; title: string; body: string }[] = [
  { art: "browse", title: "Find it", body: "Every item here was listed by a UCLM student and photographed on drop-off." },
  { art: "pay", title: "Pay from your wallet", body: "Top up by GCash; an admin approves it. No cash changes hands." },
  { art: "code", title: "Get your pickup code", body: "Six characters on your order, the moment you pay." },
  { art: "unlock", title: "Open the locker", body: "Type the code at the kiosk on campus. The door opens." },
];

const peso0 = (n: number) => `₱${n.toLocaleString("en-PH")}`;

function useFront() {
  const [state, setState] = useState<Load<Front>>({ kind: "loading" });
  const load = useCallback(() => {
    setState({ kind: "loading" });
    Promise.all([itemsApi.summary(), lockersApi.all(), configApi.platformFee(), itemsApi.browse({ sortBy: "newest", limit: "8" })]).then(
      ([summary, lockers, fee, fresh]) => setState({ kind: "ready", data: { summary, slots: lockers.slots, feePct: fee.feePct, fresh: fresh.items } }),
      (error) => setState({ kind: "failed", error }),
    );
  }, []);
  useEffect(load, [load]);
  return { state, retry: load };
}

function useHeld(signedIn: boolean) {
  const [orders, setOrders] = useState<ApiOrder[] | null>(null);
  useEffect(() => {
    if (!signedIn) return setOrders(null);
    ordersApi.myPurchases({ limit: "20" }).then(
      (r) => setOrders(r.orders.filter((o) => o.status === "HELD")),
      () => setOrders([]),
    );
  }, [signedIn]);
  return orders;
}

function HeroSearch() {
  const router = useRouter();
  const [q, setQ] = useState("");
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const s = q.trim();
    router.push(s ? `/browse?search=${encodeURIComponent(s)}` : "/browse");
  };
  return (
    <form role="search" onSubmit={submit} className="home-search" data-home-search="">
      <SearchField label="Search the shop" labelHidden placeholder="Search jackets, calculators, sneakers…" value={q} onChange={(e) => setQ(e.target.value)} />
      <Button type="submit" data-home-search-submit="">
        Search
      </Button>
    </form>
  );
}

function LockersTile({ slots }: { slots: ApiLockerSlot[] | null }) {
  const free = slots?.filter((s) => s.status === "EMPTY" && !s.rented).length ?? 0;
  return (
    <div className="home-lockers surface-raised" data-home-lockers={slots ? free : undefined}>
      <div className="home-lockers-head">
        <Icon name="locker" size="md" />
        <p className="type-body-sm font-semibold">Lockers right now</p>
      </div>
      {slots ? (
        <>
          <ul className="home-slots" aria-label="The six lockers">
            {slots.map((s) => (
              <li key={s.slotId} className="home-slot" data-slot-state={s.status === "EMPTY" ? "free" : s.status === "OUT_OF_SERVICE" ? "off" : "used"}>
                <span className="type-caption">{s.slotId}</span>
                <span className="sr-only">{s.status === "EMPTY" ? "free" : s.status === "OUT_OF_SERVICE" ? "out of service" : "in use"}</span>
              </li>
            ))}
          </ul>
          <p className="type-body-sm text-paper-11" data-home-lockers-free="">
            <strong className="text-paper-12">{free}</strong> of {slots.length} free for a new listing
          </p>
        </>
      ) : (
        <SkeletonGroup label="Loading the lockers">
          <Bone shape="block" h="5.5rem" />
        </SkeletonGroup>
      )}
    </div>
  );
}

export function ShopHome() {
  const { user, loading } = useAuth();
  const { state, retry } = useFront();
  const held = useHeld(!loading && !!user);
  const [tour, setTour] = useState(false);
  const data = state.kind === "ready" ? state.data : null;

  return (
    <div className="home" data-home-ready={state.kind === "loading" ? undefined : state.kind}>
      <SiteNav />
      <main className="home-main" id="main">
        <section className="home-hero" aria-labelledby="home-title">
          <div className="home-hero-copy">
            <p className="type-body-sm font-semibold uppercase tracking-wide text-paper-11">University of Cebu · Lapu-Lapu and Mandaue</p>
            <h1 id="home-title" className="type-display home-title">
              Second-hand from students, picked up from a locker.
            </h1>
            <p className="type-body text-paper-11 home-lede">Pay from your wallet, get a code, open the locker at the kiosk. No meet-ups, no cash.</p>
            <HeroSearch />
            <div className="home-cats" aria-label="Shop by category">
              {data
                ? data.summary.categories.map((c) => (
                    <Link key={c.name} href={`/browse?category=${encodeURIComponent(c.name)}`} className="home-cat" data-home-cat={c.name} data-count={c.count}>
                      {c.name} <span className="home-cat-count">{c.count}</span>
                    </Link>
                  ))
                : state.kind === "loading" && <Bone w="18rem" h="2rem" />}
            </div>
          </div>
          <div className="home-hero-side">
            <Mascot pose="wave" size="lg" />
            <LockersTile slots={data?.slots ?? null} />
          </div>
        </section>

        <section className="home-stats" aria-label="The shop in numbers">
          {data ? (
            <>
              <div className="home-stat surface-raised" data-home-stat="items">
                <span className="type-title-2 tnum">{data.summary.total}</span>
                <span className="type-body-sm text-paper-11">items listed now</span>
              </div>
              <div className="home-stat surface-raised" data-home-stat="lockers">
                <span className="type-title-2 tnum">
                  {data.slots.filter((s) => s.status === "EMPTY" && !s.rented).length}/{data.slots.length}
                </span>
                <span className="type-body-sm text-paper-11">lockers free</span>
              </div>
              <div className="home-stat surface-raised" data-home-stat="fee">
                <span className="type-title-2 tnum">{data.feePct}%</span>
                <span className="type-body-sm text-paper-11">service fee, paid by the buyer</span>
              </div>
            </>
          ) : state.kind === "loading" ? (
            [0, 1, 2].map((i) => (
              <SkeletonGroup key={i} label="Loading" className="home-stat surface-raised">
                <Bone w="4rem" h="2rem" />
                <Bone w="8rem" />
              </SkeletonGroup>
            ))
          ) : null}
        </section>

        {held && held.length > 0 && (
          <section className="home-section" aria-labelledby="home-held" data-home-held={held.length}>
            <h2 id="home-held" className="type-title-3">
              Your orders on hold
            </h2>
            <ul className="home-held">
              {held.map((o) => (
                <li key={o.id}>
                  <Link href={`/history/${o.id}`} className="home-held-row surface-raised" data-home-held-order={o.id}>
                    <span className="home-held-text">
                      <span className="type-body font-semibold">{o.item?.title ?? "Your order"}</span>
                      <span className="type-body-sm text-paper-11">
                        Locker {o.slotId} · {formatPeso(Number(o.amount))}
                      </span>
                    </span>
                    {o.personalCode && <CodeInline code={o.personalCode} label="Pickup code" />}
                    <Icon name="next" size="sm" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="home-section" aria-labelledby="home-fresh">
          <div className="home-section-head">
            <h2 id="home-fresh" className="type-title-3">
              Fresh in the lockers
            </h2>
            <Link href="/browse?sort=newest" className="home-see-all" data-home-see-all="">
              See all <Icon name="next" size="sm" />
            </Link>
          </div>
          {state.kind === "loading" ? (
            <SkeletonGroup label="Loading the newest items">
              <GridSkeleton count={8} />
            </SkeletonGroup>
          ) : state.kind === "failed" ? (
            <StateBlock variant={variantOf(state.error)} art={<EmptyArt name={variantOf(state.error) === "offline" ? "offline" : "error"} size="sm" />} action={{ label: "Try again", onClick: retry }} data-home-error="" />
          ) : data!.fresh.length === 0 ? (
            <StateBlock variant="empty" title="Nothing listed yet" art={<EmptyArt name="listings" size="sm" />} action={{ label: "List an item", href: "/sell" }}>
              The first listing will show up here.
            </StateBlock>
          ) : (
            <Stagger items={data!.fresh} getKey={(i) => i.id} className="home-grid" render={(item) => <ItemCard item={item} signInHref={user ? undefined : `/auth/login?next=/`} />} data-home-fresh={data!.fresh.length} />
          )}
        </section>

        {data && (
          <section className="home-section" aria-labelledby="home-price">
            <h2 id="home-price" className="type-title-3">
              Shop by price
            </h2>
            <div className="home-bands">
              {data.summary.priceBuckets.map((b) => (
                <Link key={b.max} href={`/browse?maxPrice=${b.max}`} className="home-band surface-raised" data-home-band={b.max} data-count={b.count}>
                  <span className="type-title-3">Under {peso0(b.max)}</span>
                  <span className="type-body-sm text-paper-11">
                    {b.count} {b.count === 1 ? "item" : "items"}
                  </span>
                </Link>
              ))}
            </div>
          </section>
        )}

        <section className="home-section" aria-labelledby="home-how">
          <div className="home-section-head">
            <h2 id="home-how" className="type-title-3">
              How buying works
            </h2>
            <Button variant="ghost" size="sm" onClick={() => setTour(true)} data-home-tour="">
              Take the tour
            </Button>
          </div>
          <ol className="home-steps">
            {STEPS.map((s, i) => (
              <li key={s.art} className="home-step">
                <OnboardingArt name={s.art} size="sm" />
                <span className="type-caption text-paper-11">Step {i + 1}</span>
                <span className="type-body font-semibold">{s.title}</span>
                <span className="type-body-sm text-paper-11">{s.body}</span>
              </li>
            ))}
          </ol>
          <div className="home-sell surface-raised">
            <p className="type-body">
              <strong>Selling?</strong> List it, drop it in a locker, and the price goes to your wallet when the order completes.
            </p>
            <ButtonLink href={user ? "/sell" : "/auth/register"} variant="outline" size="sm" data-home-sell="">
              {user ? "List an item" : "Create an account"}
            </ButtonLink>
          </div>
        </section>
      </main>
      <footer className="home-footer type-body-sm text-paper-11">UniThrift · a student marketplace for UCLM</footer>
      <TutorialDialog open={tour} onClose={() => setTour(false)} illustrated />
    </div>
  );
}
