"use client";

// Reference: design/references/shop/components/state-block/
//
// Harness for the shop's state block: the six variants (empty, empty after a filter, error,
// offline, not found, runtime error), with and without a secondary link, a long heading, and the
// page-sized one. Live: ?live=orders draws the signed-in account's purchases (GET
// /api/orders/my/purchases) with the block: empty for a new account, an error with the API's reason,
// offline when the request is lost, and Retry that reads the real list.

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

import { StateBlock, reasonOf, variantOf, type StateBlockProps } from "@/components/state-block/state-block";
import { useAuth } from "@/contexts/auth-context";
import { ordersApi, type ApiOrder } from "@/lib/api-client";

const noop = () => {};

// ── live ──────────────────────────────────────────────────────────────────────

type Read = { kind: "loading" } | { kind: "ok"; orders: ApiOrder[] } | { kind: "fail"; error: unknown };

function LiveOrders() {
  const { user, loading } = useAuth();
  const [read, setRead] = useState<Read>({ kind: "loading" });
  const [busy, setBusy] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const retried = useRef(false);

  const load = useCallback(async () => {
    setBusy(true);
    try {
      const r = await ordersApi.myPurchases();
      setRead({ kind: "ok", orders: r.orders });
    } catch (error) {
      setRead({ kind: "fail", error });
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    if (user) void load();
  }, [user, load]);

  // After a successful retry, focus goes to the list's heading, not back to the top of the page.
  useEffect(() => {
    if (read.kind === "ok" && retried.current && read.orders.length) heading.current?.focus();
  }, [read]);

  if (loading) return <p className="type-body-sm text-paper-11">Reading who is signed in…</p>;
  if (!user) return <p className="type-body-sm" data-live-orders="out">Nobody is signed in.</p>;

  const retry = () => {
    retried.current = true;
    void load();
  };

  return (
    <div data-live-orders="in" data-live-read={read.kind}>
      {read.kind === "loading" && <p className="type-body-sm text-paper-11">Reading your orders…</p>}
      {read.kind === "fail" && <StateBlock variant={variantOf(read.error)} reason={reasonOf(read.error)} action={{ label: "Try again", onClick: retry, busy }} />}
      {read.kind === "ok" && read.orders.length === 0 && (
        <StateBlock variant="empty" title="No orders yet" action={{ label: "Browse listings", href: "/browse" }}>
          Things you buy will show up here with their pickup codes.
        </StateBlock>
      )}
      {read.kind === "ok" && read.orders.length > 0 && (
        <>
          <h2 ref={heading} tabIndex={-1} className="type-title-2 mb-sp-3" data-live-heading="">
            Your orders
          </h2>
          <ul className="type-body flex flex-col gap-sp-2" data-order-list={read.orders.length}>
            {read.orders.map((o) => (
              <li key={o.id} data-order={o.id}>
                {o.id}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

// ── page ──────────────────────────────────────────────────────────────────────

function Frame({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-sp-3 rounded-card border border-paper-6" data-frame={id}>
      <span className="type-caption px-sp-4 pt-sp-3 text-paper-11">{label}</span>
      {children}
    </div>
  );
}

function Cell({ id, label, ...block }: { id: string; label: string } & StateBlockProps) {
  return (
    <Frame id={id} label={label}>
      <StateBlock {...block} />
    </Frame>
  );
}

export default function StateBlockHarness() {
  const [live, setLive] = useState<string | null>(null);
  useEffect(() => {
    setLive(new URLSearchParams(window.location.search).get("live"));
  }, []);

  return (
    <main data-harness-ready className="surface-default min-h-screen px-sp-4 py-sp-8 text-paper-12">
      <header className="mb-sp-7 max-w-3xl">
        <p className="type-body-sm mb-sp-2 font-semibold uppercase tracking-wide text-paper-11">Shop components</p>
        <h1 className="type-title-1 mb-sp-3">State blocks</h1>
        <p className="type-body text-paper-11">
          What a list or a page shows when it has nothing to show. An error is never drawn as an empty list, and every
          block says whether money or listings were affected.
        </p>
      </header>

      {live === "orders" && (
        <section aria-labelledby="live" className="mb-sp-8">
          <h2 id="live" className="type-title-2 mb-sp-4">
            Live: the real API
          </h2>
          <LiveOrders />
        </section>
      )}

      <section aria-labelledby="variants" className="mb-sp-8">
        <h2 id="variants" className="type-title-2 mb-sp-4">
          Variants
        </h2>
        <div className="grid gap-sp-6 lg:grid-cols-2">
          <Cell id="empty" label="empty: a way forward" variant="empty" title="No orders yet" action={{ label: "Browse listings", href: "/browse" }}>
            Things you buy will show up here with their pickup codes.
          </Cell>
          <Cell id="filtered" label="empty after a filter" variant="filtered" action={{ label: "Clear filters", onClick: noop }} />
          <Cell id="error" label="error: the API's reason and what is safe" variant="error" reason="The server is busy." action={{ label: "Try again", onClick: noop }} />
          <Cell id="error-busy" label="error: trying again" variant="error" reason="The server is busy." action={{ label: "Try again", onClick: noop, busy: true }} />
          <Cell id="offline" label="offline" variant="offline" action={{ label: "Try again", onClick: noop }} />
          <Cell id="not-found" label="not found, with a second way out" variant="not-found" action={{ label: "Browse listings", href: "/browse" }} secondary={{ label: "Go home", href: "/" }} />
          <Cell id="runtime" label="runtime error: the message stays inside Details" variant="runtime" action={{ label: "Try again", onClick: noop }} secondary={{ label: "Go home", href: "/" }} details="TypeError: Cannot read properties of undefined (reading 'items')" />
          <Cell id="long" label="a long heading wraps" variant="empty" title="You have not saved a single listing to come back to later" action={{ label: "Browse listings", href: "/browse" }} />
        </div>
      </section>

      <section aria-labelledby="page" className="mb-sp-8">
        <h2 id="page" className="type-title-2 mb-sp-4">
          Whole page
        </h2>
        <Frame id="page" label="page size: centred in the viewport">
          <StateBlock variant="not-found" size="page" action={{ label: "Browse listings", href: "/browse" }} secondary={{ label: "Go home", href: "/" }} />
        </Frame>
      </section>
    </main>
  );
}
