"use client";

// Reference: design/references/sprites/empty-state-art/
//
// Harness for the shop's empty-state art. Frames: the ten arts at md with their register; each composed in
// StateBlock with the page's real copy; the three sizes; on a card. Live: ?live=empty reads the signed-in
// user's saved items, purchases and notifications from the API and shows each art only when that list is
// really empty (a failed request shows the offline or error state, never an empty list).

import { useEffect, useState, type ReactNode } from "react";

import { EMPTY_ARTS, EMPTY_ART_REGISTER, EmptyArt, type EmptyArtName } from "@/components/imagery/empty-art";
import { StateBlock, variantOf } from "@/components/state-block/state-block";
import { useAuth } from "@/contexts/auth-context";
import { notificationsApi, ordersApi, wishlistApi } from "@/lib/api-client";

const noop = () => {};

const COMPOSED: { art: EmptyArtName; variant: "empty" | "filtered" | "offline" | "error" | "not-found"; title: string; body: string; action?: string }[] = [
  { art: "saved", variant: "empty", title: "Nothing saved yet", body: "Tap the heart on an item to keep it here.", action: "Browse the shop" },
  { art: "orders", variant: "empty", title: "No orders yet", body: "What you buy shows up here with its pickup code.", action: "Browse the shop" },
  { art: "listings", variant: "empty", title: "No listings yet", body: "List an item, then drop it off in a locker.", action: "Sell an item" },
  { art: "notifications", variant: "empty", title: "You're all caught up", body: "We'll tell you when an order is ready or a refund is decided." },
  { art: "search", variant: "filtered", title: "Nothing matches", body: "Try fewer filters, or clear them to see everything.", action: "Clear filters" },
  { art: "wallet", variant: "empty", title: "No wallet activity yet", body: "Top-ups, purchases and payouts show up here.", action: "Top up" },
  { art: "reviews", variant: "empty", title: "No reviews yet", body: "Buyers can review a seller after an order is complete." },
  { art: "offline", variant: "offline", title: "You are offline", body: "Your wallet and your listings are unchanged. We will try again when you are back online.", action: "Try again" },
  { art: "error", variant: "error", title: "That did not load", body: "Your wallet and your listings are unchanged.", action: "Try again" },
  { art: "not-found", variant: "not-found", title: "This page is not on the shelf", body: "The link may be old or the page may have moved.", action: "Go to the shop" },
];

function Frame({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-sp-2" data-frame={id}>
      <span className="type-caption text-paper-11">{label}</span>
      {children}
    </div>
  );
}

type ListState = { kind: "loading" } | { kind: "failed"; error: unknown } | { kind: "ready"; count: number };

function LiveList({ id, art, title, body, load }: { id: string; art: EmptyArtName; title: string; body: string; load: () => Promise<number> }) {
  const [state, setState] = useState<ListState>({ kind: "loading" });
  const run = () => {
    setState({ kind: "loading" });
    load().then(
      (count) => setState({ kind: "ready", count }),
      (error) => setState({ kind: "failed", error }),
    );
  };
  useEffect(run, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <section aria-label={id} data-live-list={id} data-live-state={state.kind} data-live-count={state.kind === "ready" ? state.count : undefined}>
      {state.kind === "loading" ? (
        <p className="type-body-sm text-paper-11">Loading {id}…</p>
      ) : state.kind === "failed" ? (
        <StateBlock variant={variantOf(state.error)} art={<EmptyArt name={variantOf(state.error) === "offline" ? "offline" : "error"} size="sm" />} action={{ label: "Try again", onClick: run }} />
      ) : state.count === 0 ? (
        <StateBlock variant="empty" title={title} art={<EmptyArt name={art} size="sm" />}>
          {body}
        </StateBlock>
      ) : (
        <p className="type-body text-paper-12">
          {state.count} in {id}
        </p>
      )}
    </section>
  );
}

function LiveEmpty() {
  const { user, loading } = useAuth();
  if (loading) return <p className="type-body-sm text-paper-11">Reading who is signed in…</p>;
  if (!user) return <p className="type-body-sm text-paper-11" data-live-out="">Sign in to see your lists.</p>;
  return (
    <div className="grid gap-sp-5 md:grid-cols-3" data-live-empty="">
      <LiveList id="saved" art="saved" title="Nothing saved yet" body="Tap the heart on an item to keep it here." load={() => wishlistApi.mine().then((r) => r.items.length)} />
      <LiveList id="orders" art="orders" title="No orders yet" body="What you buy shows up here." load={() => ordersApi.myPurchases().then((r) => r.orders.length)} />
      <LiveList
        id="notifications"
        art="notifications"
        title="You're all caught up"
        body="We'll tell you when something changes."
        load={() => notificationsApi.list().then((r) => r.notifications.length)}
      />
    </div>
  );
}

export default function EmptyStateArtHarness() {
  const [live, setLive] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    setLive(new URLSearchParams(window.location.search).get("live"));
  }, []);

  return (
    <main data-harness-ready className="surface-default min-h-screen px-sp-4 py-sp-8 text-paper-12">
      <header className="mb-sp-7 max-w-3xl">
        <p className="type-body-sm mb-sp-2 font-semibold uppercase tracking-wide text-paper-11">Shop sprites</p>
        <h1 className="type-title-1 mb-sp-3">Empty-state art</h1>
        <p className="type-body text-paper-11">One object per empty state, in the spot style. The words say what happened; the picture only sets the mood.</p>
      </header>

      {live === undefined ? null : live === "empty" ? (
        <section aria-labelledby="live">
          <h2 id="live" className="sr-only">Live: your lists</h2>
          <LiveEmpty />
        </section>
      ) : (
        <div className="flex flex-col gap-sp-9">
          <section aria-labelledby="arts">
            <h2 id="arts" className="type-title-2 mb-sp-5">The set</h2>
            <ul className="grid grid-cols-2 gap-sp-5 md:grid-cols-5">
              {EMPTY_ARTS.map((a) => (
                <li key={a} className="flex flex-col items-center gap-sp-2 text-center" data-frame={`art-${a}`}>
                  <EmptyArt name={a} />
                  <span className="type-body font-semibold">{a}</span>
                  <span className="type-caption text-paper-11">{EMPTY_ART_REGISTER[a]}</span>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="composed">
            <h2 id="composed" className="type-title-2 mb-sp-5">In a state block</h2>
            <div className="grid gap-sp-5 md:grid-cols-2 xl:grid-cols-3">
              {COMPOSED.map((c) => (
                <Frame key={c.art} id={`composed-${c.art}`} label={c.art}>
                  <div className="surface-raised rounded-card">
                    <StateBlock variant={c.variant} title={c.title} art={<EmptyArt name={c.art} size="sm" />} action={c.action ? { label: c.action, onClick: noop } : undefined}>
                      {c.body}
                    </StateBlock>
                  </div>
                </Frame>
              ))}
            </div>
          </section>

          <section aria-labelledby="sizes">
            <h2 id="sizes" className="type-title-2 mb-sp-5">Sizes</h2>
            <div className="flex flex-wrap items-end gap-sp-6">
              {(["sm", "md", "lg"] as const).map((s) => (
                <Frame key={s} id={`size-${s}`} label={`${s} ${s === "sm" ? 112 : s === "md" ? 160 : 224} px`}>
                  <EmptyArt name="orders" size={s} />
                </Frame>
              ))}
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
