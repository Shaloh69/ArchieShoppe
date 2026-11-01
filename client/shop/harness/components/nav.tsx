"use client";

// Reference: design/references/shop/components/nav/
//
// Harness for the shop's navigation: the top bar and the phone's bottom bar for every session
// (loading, signed out, a buyer, a seller, an admin), each destination current, the balance at
// ₱0.00, an ordinary one and five digits, the saved count at 0, 3, 120 and unreadable, a long name.
// The bottom bar shows below 768 px only, as on a real page. Live: ?live=1 draws the real SiteNav
// for whoever is signed in (the auth context, GET /api/auth/me, GET /api/wishlist).

import { useEffect, useState, type ReactNode } from "react";

import { SAVED_CHANGED, SiteNav, TabBar, TopBar, type NavSession } from "@/components/nav/nav";
import { useAuth } from "@/contexts/auth-context";

const buyer = (walletBalance: string, fullName = "Ana Reyes"): NavSession => ({
  kind: "in",
  user: { fullName, role: "BUYER", walletBalance },
});
const seller = (walletBalance: string, fullName = "Paolo Lim"): NavSession => ({
  kind: "in",
  user: { fullName, role: "SELLER", walletBalance },
});

const FRAMES: { id: string; label: string; session: NavSession; path: string | null; saved?: number | null }[] = [
  { id: "out", label: "signed out, on Browse", session: { kind: "out" }, path: "/browse" },
  { id: "loading", label: "loading: who is signed in is not known yet", session: { kind: "loading" }, path: "/browse" },
  { id: "buyer-browse", label: "a buyer on Browse, 3 saved", session: buyer("1234.5"), path: "/browse", saved: 3 },
  { id: "buyer-orders", label: "a buyer on a refund (under Orders), nothing saved, ₱0.00", session: buyer("0"), path: "/refunds/new", saved: 0 },
  { id: "buyer-unknown", label: "a buyer, the saved count unreadable: no badge, still a link", session: buyer("250"), path: null, saved: null },
  { id: "seller-sell", label: "a seller on Sell, 120 saved, five-digit balance, a long name", session: seller("12345.67", "Maria Theresa Villanueva-Santos"), path: "/sell", saved: 120 },
  { id: "seller-listings", label: "a seller on Listings", session: seller("480"), path: "/listings", saved: 1 },
  { id: "seller-item", label: "a seller on an item (under Browse)", session: seller("480"), path: "/item/abc", saved: 1 },
  { id: "seller-wallet", label: "on the wallet: the balance is current", session: seller("480"), path: "/wallet", saved: 1 },
  { id: "seller-profile", label: "on the profile: the account is current", session: seller("480"), path: "/profile", saved: 1 },
  { id: "admin-orders", label: "an admin on Orders", session: { kind: "in", user: { fullName: "UniThrift Admin", role: "ADMIN", walletBalance: "0" } }, path: "/history", saved: 0 },
];

function Frame({ label, children, ...data }: { label: string; children: ReactNode; [d: `data-${string}`]: string }) {
  return (
    <div className="flex flex-col gap-sp-2" {...data}>
      <span className="type-caption text-paper-11">{label}</span>
      <div className="rounded-card overflow-visible border border-paper-6 bg-paper-2">
        {children}
      </div>
    </div>
  );
}

function LiveNav() {
  const { user, loading } = useAuth();
  return (
    <section className="flex flex-col gap-sp-3" data-live-nav={loading ? "reading" : user ? "in" : "out"} data-live-role={user?.role ?? ""}>
      <div className="rounded-card border border-paper-6 bg-paper-2">
        <SiteNav placement="inline" />
        <div className="h-sp-7" />
      </div>
      <button
        type="button"
        className="type-body-sm self-start underline"
        data-live-saved-changed=""
        onClick={() => window.dispatchEvent(new Event(SAVED_CHANGED))}
      >
        Saved changed (what the save button sends)
      </button>
    </section>
  );
}

export default function NavHarness() {
  const [live, setLive] = useState(false);
  useEffect(() => {
    setLive(new URLSearchParams(window.location.search).has("live"));
  }, []);

  return (
    <main data-harness-ready className="surface-default min-h-screen px-sp-4 py-sp-8 text-paper-12">
      <header className="mb-sp-7 max-w-3xl">
        <p className="type-body-sm mb-sp-2 font-semibold uppercase tracking-wide text-paper-11">Shop components</p>
        <h1 className="type-title-1 mb-sp-3">Navigation</h1>
        <p className="type-body text-paper-11">
          The top bar on every screen and, on a phone, the bar at the bottom. What it offers follows who is signed in:
          Sell and Listings only for those who can list, the wallet balance and the saved count from the real account.
        </p>
      </header>

      {live && (
        <section aria-labelledby="live" className="mb-sp-8">
          <h2 id="live" className="type-title-2 mb-sp-4">Live: the real API</h2>
          <LiveNav />
        </section>
      )}

      <section aria-labelledby="frames" className="mb-sp-8">
        <h2 id="frames" className="type-title-2 mb-sp-2">Every session</h2>
        <p className="type-body-sm mb-sp-4 max-w-2xl text-paper-11">
          From 768 px the destinations are links in the top bar and the account sits at the far right; below it they move
          to the bottom bar.
        </p>
        <div className="flex flex-col gap-sp-6">
          {FRAMES.map((f) => (
            <Frame key={f.id} label={f.label} data-frame={f.id}>
              <TopBar session={f.session} pathname={f.path} savedCount={f.saved ?? null} placement="inline" />
              <div className="h-sp-5" />
              <TabBar session={f.session} pathname={f.path} placement="inline" />
            </Frame>
          ))}
        </div>
      </section>
    </main>
  );
}
