"use client";

// Reference: design/references/pages/shop-seller/ (NEW, 2026-11-14), built from the gated template (CLAUDE.md §1 rule 2a):
// pages/shop-lockers' head, stat strip and raised rows (lockers.css), components/tabs, elements/status-pill, elements/price,
// components/state-block, loading/skeletons, components/nav.
//
// Seller dashboard: the admin's views (overview, lockers and openings, sales, returns, penalties and reports) scoped by the API to
// the signed-in seller's own items, lockers and sales.

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { ButtonLink } from "@/components/button/button";
import { SiteNav } from "@/components/nav/nav";
import { formatPeso } from "@/components/price/price";
import { ListSkeleton } from "@/components/skeleton/skeleton";
import { StateBlock, reasonOf, variantOf } from "@/components/state-block/state-block";
import { StatusPill } from "@/components/status-pill/status-pill";
import { TabPanel, Tabs, useUrlParam } from "@/components/tabs/tabs";
import { useAuth } from "@/contexts/auth-context";
import { sellerApi, type SellerDashboard } from "@/lib/api-client";

import "../shop-lockers/shop-lockers.css";
import "./shop-seller.css";

const TABS = ["overview", "lockers", "sales", "returns"] as const;
const OPENING_WORD: Record<string, string> = {
  SELLER: "You dropped off",
  BUYER: "A buyer collected",
  RETURN: "A return came back",
  ADMIN: "An admin opened it",
  KEYPAD: "Opened at the keypad",
  TEST: "A test opening",
};
const MONTH = (key: string) => new Date(`${key}-15T00:00:00+08:00`).toLocaleDateString("en-PH", { month: "short", timeZone: "Asia/Manila" });
const WHEN = (iso: string) => new Date(iso).toLocaleDateString("en-PH", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Manila" });

function Stat({ id, value, label }: { id: string; value: string | number; label: string }) {
  return (
    <div className="lockers-stat surface-raised" data-stat={id}>
      <span className="type-title-2 tnum">{value}</span>
      <span className="type-body-sm text-paper-11">{label}</span>
    </div>
  );
}

export function EarningsBars({ months }: { months: SellerDashboard["earningsByMonth"] }) {
  const max = Math.max(1, ...months.map((m) => m.amount));
  return (
    <ol className="sd-bars" aria-label="Earned per month, last six months" data-seller-earnings="">
      {months.map((m) => (
        <li key={m.month} className="sd-bar" data-month={m.month}>
          <span className="type-body-sm tnum">{m.amount > 0 ? formatPeso(m.amount) : "·"}</span>
          <span className="sd-bar-fill" style={{ height: `${Math.max(4, (m.amount / max) * 100)}%` }} data-on={m.amount > 0 ? "" : undefined} />
          <span className="type-body-sm text-paper-11">{MONTH(m.month)}</span>
        </li>
      ))}
    </ol>
  );
}

function Empty({ children }: { children: string }) {
  return (
    <p className="type-body text-paper-11 sd-empty" data-seller-empty="">
      {children}
    </p>
  );
}

function Facts({ rows, id }: { rows: readonly (readonly [string, number])[]; id: string }) {
  return (
    <dl className="sd-facts" data-seller-facts={id}>
      {rows.map(([k, v]) => (
        <div key={k}>
          <dt className="type-body-sm text-paper-11">{k}</dt>
          <dd className="type-title-3 tnum">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

export function ShopSeller() {
  const { user, loading: authLoading } = useAuth();
  const [tab, setTab] = useUrlParam("tab", TABS, "overview");
  const [state, setState] = useState<{ kind: "loading" } | { kind: "ready"; data: SellerDashboard } | { kind: "failed"; error: unknown }>({ kind: "loading" });

  const load = useCallback(async () => {
    try {
      setState({ kind: "ready", data: await sellerApi.dashboard() });
    } catch (error) {
      setState({ kind: "failed", error });
    }
  }, []);
  useEffect(() => {
    if (user) void load();
  }, [user, load]);

  const gate = authLoading ? "loading" : !user ? "signed-out" : state.kind;
  const d = state.kind === "ready" ? state.data : null;
  const t = d?.totals;

  return (
    <div className="lockers" data-seller-ready={gate}>
      <SiteNav />
      <main className="lockers-main" id="main">
        <header className="lockers-head">
          <div>
            <h1 className="type-title-1">Seller dashboard</h1>
            <p className="type-body text-paper-11">Your items, lockers and sales in one place. Only yours.</p>
          </div>
          <ButtonLink href="/sell" variant="secondary" data-seller-sell="">
            List an item
          </ButtonLink>
        </header>

        {gate === "signed-out" && (
          <StateBlock variant="empty" title="Log in to see your dashboard" action={{ label: "Log in", href: "/auth/login?next=/seller" }} data-seller-state="signed-out">
            Your sales, lockers and returns are here once you are signed in.
          </StateBlock>
        )}
        {(gate === "loading" || (state.kind === "loading" && user)) && <ListSkeleton thumb="none" />}
        {state.kind === "failed" && user && (
          <StateBlock variant={variantOf(state.error)} title="Your dashboard did not load" reason={reasonOf(state.error)} action={{ label: "Try again", onClick: () => void load() }} data-seller-state="failed" />
        )}

        {d && t && user && (
          <>
            <section className="lockers-stats sd-stats" aria-label="Your numbers">
              <Stat id="earned" value={formatPeso(t.earned)} label="earned, last 6 months" />
              <Stat id="pending" value={formatPeso(t.pendingPayout)} label="paid when collected" />
              <Stat id="live" value={t.items.active} label="for sale now" />
              <Stat id="waiting" value={t.sales.waitingPickup} label="waiting for pickup" />
            </section>

            <Tabs
              label="Dashboard sections"
              idBase="seller"
              value={tab}
              onChange={setTab}
              fit="hug"
              tabs={[
                { key: "overview", label: "Overview" },
                { key: "lockers", label: "Lockers", count: d.lockers.filter((l) => l.status === "ACTIVE").length },
                { key: "sales", label: "Sales", count: d.sales.length },
                { key: "returns", label: "Returns and issues", count: t.sales.openRefunds + t.openPenalties + t.openReports },
              ]}
            />

            <TabPanel idBase="seller" tabKey={tab}>
              {tab === "overview" && (
                <div className="sd-grid">
                  <section className="surface-raised sd-card" aria-labelledby="sd-earn">
                    <h2 id="sd-earn" className="type-title-4">
                      Earned each month
                    </h2>
                    <EarningsBars months={d.earningsByMonth} />
                  </section>
                  <section className="surface-raised sd-card" aria-labelledby="sd-items">
                    <h2 id="sd-items" className="type-title-4">
                      Your items
                    </h2>
                    <Facts
                      id="items"
                      rows={[
                        ["For sale", t.items.active],
                        ["Draft", t.items.draft],
                        ["Awaiting pickup", t.items.pending],
                        ["Sold", t.items.sold],
                        ["Removed", t.items.removed],
                      ]}
                    />
                    <Link href="/listings" className="type-body-sm">
                      Open My listings
                    </Link>
                  </section>
                  <section className="surface-raised sd-card" aria-labelledby="sd-sales">
                    <h2 id="sd-sales" className="type-title-4">
                      Sales so far
                    </h2>
                    <Facts
                      id="sales"
                      rows={[
                        ["Waiting for pickup", t.sales.waitingPickup],
                        ["Collected", t.sales.completed],
                        ["Returned", t.sales.refunded],
                        ["Return asked", t.sales.openRefunds],
                      ]}
                    />
                  </section>
                </div>
              )}

              {tab === "lockers" && (
                <div className="sd-stack">
                  {d.lockers.length === 0 ? (
                    <StateBlock variant="empty" title="No locker rented yet" action={{ label: "Rent a locker", href: "/lockers" }} data-seller-state="no-lockers">
                      Rent a locker to list an item. It shows here with the days left and everything that opened it.
                    </StateBlock>
                  ) : (
                    <ul className="lockers-list" data-seller-lockers={d.lockers.length}>
                      {d.lockers.map((l) => (
                        <li key={l.id} className="locker-row surface-raised" data-status={l.status} data-seller-locker={l.slotId}>
                          <div className="locker-badge">
                            <span className="type-title-2">{l.slotId}</span>
                          </div>
                          <div className="locker-text">
                            <div className="locker-top">
                              <h3 className="type-title-4">{l.plan}</h3>
                              <StatusPill kind="locker" status={l.status} />
                            </div>
                            <p className="type-body-sm text-paper-11">
                              {l.status === "ACTIVE" ? `${l.daysLeft} ${l.daysLeft === 1 ? "day" : "days"} left, until ${WHEN(l.endsAt)}` : `Ended ${WHEN(l.endsAt)}`}
                            </p>
                            <p className="type-body-sm">{l.items.length > 0 ? l.items.map((i) => i.title).join(", ") : "Nothing inside right now"}</p>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                  <section aria-labelledby="sd-open" className="lockers-past">
                    <h2 id="sd-open" className="type-title-4">
                      Recent openings
                    </h2>
                    {d.openings.length === 0 ? (
                      <Empty>Nothing has opened your lockers yet.</Empty>
                    ) : (
                      <ul className="lockers-list" data-seller-openings={d.openings.length}>
                        {d.openings.map((o) => (
                          <li key={o.id} className="sd-line surface-raised">
                            <span className="type-body">
                              {OPENING_WORD[o.role] ?? o.role} · {o.slotId}
                            </span>
                            <span className="type-body-sm text-paper-11">{WHEN(o.unlockedAt)}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>
                </div>
              )}

              {tab === "sales" &&
                (d.sales.length === 0 ? (
                  <StateBlock variant="empty" title="No sales yet" data-seller-state="no-sales">
                    When someone buys one of your items it appears here with its locker and when it was collected.
                  </StateBlock>
                ) : (
                  <ul className="lockers-list" data-seller-sales={d.sales.length}>
                    {d.sales.map((s) => (
                      <li key={s.id} className="sd-line surface-raised" data-seller-sale={s.id}>
                        <span className="sd-line-main">
                          <span className="type-body font-semibold">{s.title}</span>
                          <span className="type-body-sm text-paper-11">
                            {s.buyer} · locker {s.slotId} · {WHEN(s.createdAt)}
                            {s.pickedUpAt ? `, collected ${WHEN(s.pickedUpAt)}` : ""}
                          </span>
                        </span>
                        <span className="sd-line-end">
                          <span className="type-title-4 tnum">{formatPeso(s.amount)}</span>
                          <StatusPill kind="order" status={s.status} viewer="seller" size="sm" />
                        </span>
                      </li>
                    ))}
                  </ul>
                ))}

              {tab === "returns" && (
                <div className="sd-stack">
                  <section aria-labelledby="sd-ref" className="lockers-past">
                    <h2 id="sd-ref" className="type-title-4">
                      Return requests
                    </h2>
                    {d.refunds.length === 0 ? (
                      <Empty>No one has asked to return an item.</Empty>
                    ) : (
                      <ul className="lockers-list" data-seller-refunds={d.refunds.length}>
                        {d.refunds.map((r) => (
                          <li key={r.id} className="sd-line surface-raised">
                            <span className="sd-line-main">
                              <span className="type-body font-semibold">{r.title}</span>
                              <span className="type-body-sm text-paper-11">{r.reason ?? "No reason given"}</span>
                            </span>
                            <span className="sd-line-end">
                              <StatusPill kind="refund" status={r.status} viewer="seller" size="sm" />
                              <Link href="/history?tab=sales" className="type-body-sm">
                                {r.sellerResponse ? "You answered" : "Answer"}
                              </Link>
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>
                  <section aria-labelledby="sd-pen" className="lockers-past">
                    <h2 id="sd-pen" className="type-title-4">
                      Penalties
                    </h2>
                    {d.penalties.length === 0 ? (
                      <Empty>You have no penalties.</Empty>
                    ) : (
                      <ul className="lockers-list" data-seller-penalties={d.penalties.length}>
                        {d.penalties.map((p) => (
                          <li key={p.id} className="sd-line surface-raised">
                            <span className="sd-line-main">
                              <span className="type-body">{p.reason}</span>
                              <span className="type-body-sm text-paper-11">{WHEN(p.createdAt)}</span>
                            </span>
                            <span className="sd-line-end">
                              <span className="type-title-4 tnum">{formatPeso(p.amount)}</span>
                              <StatusPill kind="penalty" status={p.status} size="sm" />
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                    {d.penalties.length > 0 && (
                      <Link href="/penalties" className="type-body-sm">
                        Open My penalties
                      </Link>
                    )}
                  </section>
                  <section aria-labelledby="sd-rep" className="lockers-past">
                    <h2 id="sd-rep" className="type-title-4">
                      Reports about you or your items
                    </h2>
                    {d.reportsOnMe.length === 0 ? (
                      <Empty>No one has reported you or your items.</Empty>
                    ) : (
                      <ul className="lockers-list" data-seller-reports={d.reportsOnMe.length}>
                        {d.reportsOnMe.map((r) => (
                          <li key={r.id} className="sd-line surface-raised">
                            <span className="type-body">{r.target === "USER" ? "About you" : r.target === "LISTING" ? "About a listing" : "About an order"}</span>
                            <span className="type-body-sm text-paper-11">
                              {r.status === "OPEN" ? "Being looked at" : r.status === "ACTIONED" ? "An admin acted on it" : "Dismissed"} · {WHEN(r.createdAt)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>
                </div>
              )}
            </TabPanel>
          </>
        )}
      </main>
    </div>
  );
}
