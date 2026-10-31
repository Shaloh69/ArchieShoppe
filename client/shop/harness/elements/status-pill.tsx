"use client";

// Reference: design/references/shop/elements/status-pill/
//
// The shop's status pill on its own (Phase 5D): every status of every kind the API serves, in
// its word, role and glyph (GOV.UK status tags ref-01, Carbon status glyphs ref-02, Primer
// StateLabel ref-03); each size; bold on a detail title; each paper; pills in a list of order rows
// (the row is the link, its hover and focus are the row's); a long label at phone width; an
// unmapped value; a status changing in place. Live cells read the real API: ?live=wallet (top-ups
// and cashouts) and ?live=orders (purchases, sales and listings); the works spec drives both.
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { Button } from "@/components/button/button";
import { STATUS_MAP, StatusPill, type StatusKind, type StatusTone } from "@/components/status-pill/status-pill";
import {
  itemsApi,
  ordersApi,
  silentRefresh,
  walletApi,
  type ApiCashoutRequest,
  type ApiItem,
  type ApiOrder,
  type ApiTopUpPayment,
} from "@/lib/api-client";
import { peso } from "@/lib/unithrift-format";

const KINDS: { kind: StatusKind; title: string }[] = [
  { kind: "order", title: "Order" },
  { kind: "item", title: "Listing" },
  { kind: "refund", title: "Refund" },
  { kind: "topup", title: "Top-up" },
  { kind: "cashout", title: "Cash-out" },
];

// One status per role, for the size, bold and paper rows.
const BY_TONE: { tone: StatusTone; kind: StatusKind; status: string; viewer?: "seller" }[] = [
  { tone: "positive", kind: "order", status: "HELD" },
  { tone: "caution", kind: "topup", status: "pending" },
  { tone: "notice", kind: "refund", status: "PROCESSING" },
  { tone: "critical", kind: "refund", status: "DENIED" },
  { tone: "neutral", kind: "order", status: "COMPLETED" },
];

const PAPERS = [
  ["paper-1", "bg-paper-1"],
  ["paper-2", "bg-paper-2"],
  ["paper-3", "bg-paper-3"],
] as const;

// Frozen order rows for the list cell (the live cell reads the real ones).
const ROWS = [
  { title: "Casio fx-991ES Plus calculator", meta: "Locker S-02 · Oct 30", price: 650, status: "HELD" },
  { title: "Lab gown, size M, barely used", meta: "Oct 28", price: 280, status: "REFUND_REQUESTED" },
  { title: "UCLM PE uniform set (shirt and jogging pants)", meta: "Oct 21", price: 420, status: "COMPLETED" },
  { title: "Nike Court Vision sneakers, size 9", meta: "Oct 12", price: 1500, status: "REFUNDED" },
];

// ── live cells ────────────────────────────────────────────────────────────────

function useSignedIn() {
  const [state, setState] = useState<"signing-in" | "signed-out" | "ready">("signing-in");
  useEffect(() => {
    silentRefresh().then((ok) => setState(ok ? "ready" : "signed-out"));
  }, []);
  return state;
}

function LiveWallet() {
  const auth = useSignedIn();
  const [payments, setPayments] = useState<ApiTopUpPayment[]>([]);
  const [cashouts, setCashouts] = useState<ApiCashoutRequest[]>([]);
  const [reads, setReads] = useState(0);

  const read = useCallback(async () => {
    const [p, c] = await Promise.all([walletApi.payments({ limit: "10" }), walletApi.myCashouts({ limit: "10" })]);
    setPayments(p.payments);
    setCashouts(c.requests);
    setReads((n) => n + 1);
  }, []);

  useEffect(() => {
    if (auth === "ready") read();
  }, [auth, read]);

  return (
    <section className="surface-raised rounded-card flex flex-col gap-sp-4 p-sp-5" data-live-wallet={auth === "ready" && reads > 0 ? "ready" : auth} data-live-reads={reads}>
      <div className="flex items-center justify-between gap-sp-3">
        <h3 className="type-title-3">Top-ups</h3>
        <Button size="sm" variant="outline" onClick={read} data-live-reread="">
          Check again
        </Button>
      </div>
      <ul className="divide-y divide-paper-5">
        {payments.map((p) => (
          <li key={p.id} className="flex items-center justify-between gap-sp-3 py-sp-2" data-live-topup={p.id}>
            <span className="type-body-sm tabular-nums">{peso(Number(p.amount))}</span>
            <StatusPill kind="topup" status={p.status} />
          </li>
        ))}
      </ul>
      <h3 className="type-title-3">Cash-outs</h3>
      <ul className="divide-y divide-paper-5">
        {cashouts.map((c) => (
          <li key={c.id} className="flex items-center justify-between gap-sp-3 py-sp-2" data-live-cashout={c.id}>
            <span className="type-body-sm tabular-nums">{peso(Number(c.amount))}</span>
            <StatusPill kind="cashout" status={c.status} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function LiveOrders() {
  const auth = useSignedIn();
  const [purchases, setPurchases] = useState<ApiOrder[]>([]);
  const [sales, setSales] = useState<ApiOrder[]>([]);
  const [listings, setListings] = useState<ApiItem[]>([]);
  const [reads, setReads] = useState(0);

  const read = useCallback(async () => {
    const [p, s, l] = await Promise.all([ordersApi.myPurchases({ limit: "10" }), ordersApi.mySales({ limit: "10" }), itemsApi.myListings({ limit: "10" })]);
    setPurchases(p.orders);
    setSales(s.orders);
    setListings(l.items);
    setReads((n) => n + 1);
  }, []);

  useEffect(() => {
    if (auth === "ready") read();
  }, [auth, read]);

  return (
    <section className="surface-raised rounded-card flex flex-col gap-sp-4 p-sp-5" data-live-orders={auth === "ready" && reads > 0 ? "ready" : auth} data-live-reads={reads}>
      <div className="flex items-center justify-between gap-sp-3">
        <h3 className="type-title-3">Purchases</h3>
        <Button size="sm" variant="outline" onClick={read} data-live-reread="">
          Check again
        </Button>
      </div>
      <ul className="divide-y divide-paper-5">
        {purchases.map((o) => (
          <li key={o.id} className="flex flex-wrap items-center justify-between gap-sp-2 py-sp-2" data-live-purchase={o.id}>
            <span className="type-body-sm">{o.item?.title ?? o.itemId}</span>
            <span className="flex flex-wrap items-center gap-sp-2">
              <StatusPill kind="order" status={o.status} viewer="buyer" data-live-pill="order" />
              {o.refund && (
                <span className="type-caption inline-flex items-center gap-sp-1 text-paper-11">
                  Refund <StatusPill kind="refund" status={o.refund.status} size="sm" data-live-pill="refund" />
                </span>
              )}
            </span>
          </li>
        ))}
      </ul>
      <h3 className="type-title-3">Sales</h3>
      <ul className="divide-y divide-paper-5">
        {sales.map((o) => (
          <li key={o.id} className="flex items-center justify-between gap-sp-2 py-sp-2" data-live-sale={o.id}>
            <span className="type-body-sm">{o.item?.title ?? o.itemId}</span>
            <StatusPill kind="order" status={o.status} viewer="seller" />
          </li>
        ))}
      </ul>
      <h3 className="type-title-3">Listings</h3>
      <ul className="divide-y divide-paper-5">
        {listings.map((i) => (
          <li key={i.id} className="flex items-center justify-between gap-sp-2 py-sp-2" data-live-listing={i.id}>
            <span className="type-body-sm">{i.title}</span>
            <StatusPill kind="item" status={i.status} />
          </li>
        ))}
      </ul>
    </section>
  );
}

// ── the harness ───────────────────────────────────────────────────────────────

function ChangingInPlace() {
  const [status, setStatus] = useState("pending");
  return (
    <div className="flex flex-wrap items-center gap-sp-3" data-cell="change">
      <span className="type-body-sm tabular-nums">{peso(500)}</span>
      <StatusPill kind="topup" status={status} data-rest="change" />
      <Button size="sm" variant="outline" onClick={() => setStatus((s) => (s === "pending" ? "paid" : "pending"))}>
        {status === "pending" ? "Approve (demo)" : "Back to waiting"}
      </Button>
    </div>
  );
}

export default function StatusPillHarness() {
  const [live, setLive] = useState<string | null>(null);
  useEffect(() => setLive(new URLSearchParams(window.location.search).get("live")), []);

  return (
    <main data-harness-ready className="surface-default min-h-screen px-sp-4 py-sp-8 text-paper-12">
      <header className="mb-sp-7 max-w-3xl">
        <p className="type-body-sm mb-sp-2 font-semibold uppercase tracking-wide text-paper-11">Shop elements</p>
        <h1 className="type-title-1 mb-sp-3">Status pills</h1>
        <p className="type-body text-paper-11">
          Where an order, a listing, a refund or your money stands, in words, with a glyph. Colour marks
          what is ready, waiting or refused; what is finished and fine stays quiet.
        </p>
      </header>

      {live && (
        <section aria-labelledby="live" className="mb-sp-8 max-w-2xl">
          <h2 id="live" className="type-title-2 mb-sp-4">Live: the real API</h2>
          {live === "wallet" && <LiveWallet />}
          {live === "orders" && <LiveOrders />}
        </section>
      )}

      <section aria-labelledby="every" className="mb-sp-8">
        <h2 id="every" className="type-title-2 mb-sp-4">Every status</h2>
        <div className="grid gap-sp-4 md:grid-cols-2 lg:grid-cols-3">
          {KINDS.map(({ kind, title }) => (
            <div key={kind} className="surface-raised rounded-card p-sp-5" data-kind={kind}>
              <h3 className="type-title-3 mb-sp-3">{title}</h3>
              <dl className="flex flex-col gap-sp-2">
                {Object.keys(STATUS_MAP[kind]).map((status) => (
                  <div key={status} className="flex items-center justify-between gap-sp-3">
                    <dt className="type-caption font-mono text-paper-11">{status}</dt>
                    <dd>
                      <StatusPill kind={kind} status={status} data-pill={`${kind}-${status}`} />
                    </dd>
                  </div>
                ))}
                {kind === "order" && (
                  <div className="flex items-center justify-between gap-sp-3">
                    <dt className="type-caption font-mono text-paper-11">HELD, to its seller</dt>
                    <dd>
                      <StatusPill kind="order" status="HELD" viewer="seller" data-pill="order-HELD-seller" />
                    </dd>
                  </div>
                )}
                {kind === "order" && (
                  <div className="flex items-center justify-between gap-sp-3">
                    <dt className="type-caption font-mono text-paper-11">ON_HOLD (unmapped)</dt>
                    <dd>
                      <StatusPill kind="order" status="ON_HOLD" data-pill="order-unknown" />
                    </dd>
                  </div>
                )}
              </dl>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="sizes" className="mb-sp-8">
        <h2 id="sizes" className="type-title-2 mb-sp-4">Sizes and emphasis</h2>
        <div className="surface-raised rounded-card flex flex-col gap-sp-4 p-sp-5">
          {BY_TONE.map(({ tone, kind, status }) => (
            <div key={tone} className="flex flex-wrap items-center gap-sp-3" data-tone-row={tone}>
              <span className="type-caption w-16 text-paper-11">{tone}</span>
              <StatusPill kind={kind} status={status} size="sm" />
              <StatusPill kind={kind} status={status} />
              <StatusPill kind={kind} status={status} size="lg" />
              <StatusPill kind={kind} status={status} size="lg" emphasis="bold" data-bold={tone} />
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="list" className="mb-sp-8">
        <h2 id="list" className="type-title-2 mb-sp-4">In a list</h2>
        <ul className="surface-raised rounded-card max-w-2xl divide-y divide-paper-5 overflow-hidden" data-cell="list">
          {ROWS.map((r, i) => (
            <li key={r.title}>
              <Link
                href="#list"
                scroll={false}
                // The row is the link: its hover and press are paper steps, its ring inset (the card clips).
                className="flex flex-wrap items-center justify-between gap-x-sp-4 gap-y-sp-2 px-sp-5 py-sp-3 text-paper-12 no-underline outline-none hover:bg-paper-2 focus-visible:outline-2 focus-visible:outline-solid focus-visible:-outline-offset-2 focus-visible:outline-paper-12 active:bg-paper-3"
                data-rest={i === 0 ? "row" : undefined}
              >
                <span className="flex min-w-0 flex-col">
                  <span className="type-body font-medium">{r.title}</span>
                  <span className="type-caption text-paper-11">
                    {r.meta} · {peso(r.price)}
                  </span>
                </span>
                <StatusPill kind="order" status={r.status} />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="detail" className="mb-sp-8">
        <h2 id="detail" className="type-title-2 mb-sp-4">On a detail title</h2>
        <div className="surface-raised rounded-card flex max-w-2xl flex-col gap-sp-2 p-sp-5" data-cell="detail">
          <div className="flex flex-wrap items-center gap-sp-3">
            <h3 className="type-title-2">Order for the Casio calculator</h3>
            <StatusPill kind="order" status="HELD" size="lg" emphasis="bold" />
          </div>
          <p className="type-body-sm text-paper-11">Pick it up from locker S-02 before Nov 1, 12:00 pm, with your 6-character code.</p>
        </div>
      </section>

      <section aria-labelledby="change" className="mb-sp-8">
        <h2 id="change" className="type-title-2 mb-sp-4">Changing in place</h2>
        <div className="surface-raised rounded-card max-w-2xl p-sp-5">
          <ChangingInPlace />
        </div>
      </section>

      <section aria-labelledby="papers" className="mb-sp-8">
        <h2 id="papers" className="type-title-2 mb-sp-4">On every paper</h2>
        <div className="grid gap-sp-3 md:grid-cols-3">
          {PAPERS.map(([paper, bg]) => (
            <div key={paper} className={`${bg} rounded-card flex flex-col gap-sp-3 border border-paper-5 p-sp-4`} data-paper={paper}>
              <span className="type-caption text-paper-11">{paper}</span>
              <div className="flex flex-wrap gap-sp-2">
                {BY_TONE.map(({ tone, kind, status }) => (
                  <StatusPill key={tone} kind={kind} status={status} data-paper-pill={tone} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
