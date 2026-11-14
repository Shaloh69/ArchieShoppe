"use client";

// Reference: design/references/components/nav/
//
// The shop's navigation: a top bar at every width and, below 768 px, a bottom tab bar. On a wide
// screen the destinations are plain text links after the wordmark, the current one marked by an
// ink bar on the bar's bottom rule (GOV.UK service navigation, ref-05); the account sits alone at
// the far right (Apple's iPad tab bar, ref-03). On a phone they move to the bottom: icon over label,
// the current icon filled on a marigold pill (M3, ref-01), never more than five (Apple, ref-04).
// The saved count rides the heart's corner (M3 badges, ref-02). What a person sees follows who is
// signed in: Sell and Listings only for those who can list, the balance from GET /api/auth/me, the
// saved count from GET /api/wishlist. Styles in nav.css.

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { Avatar } from "@/components/avatar/avatar";
import { ButtonLink } from "@/components/button/button";
import { CountBadge } from "@/components/chip/chip";
import { Icon } from "@/components/icon/icon";
import type { IconName } from "@/components/icon/map";
import { formatPeso } from "@/components/price/price";
import { useAuth } from "@/contexts/auth-context";
import { chatApi, wishlistApi, type ApiUser } from "@/lib/api-client";

import "./nav.css";
import { AccountHoldBanner } from "@/components/hold-banner/hold-banner";

// ── what goes where ───────────────────────────────────────────────────────────

export type Role = ApiUser["role"];

export type NavKey = "browse" | "sell" | "listings" | "orders" | "profile" | "wallet" | "saved" | "messages";

export interface Destination {
  key: NavKey;
  label: string;
  href: string;
  icon: IconName;
  /** Only in the phone's bottom bar (on a wide screen the avatar is this link). */
  barOnly?: boolean;
}

const BROWSE: Destination = { key: "browse", label: "Browse", href: "/browse", icon: "browse" };
const SELL: Destination = { key: "sell", label: "Sell", href: "/sell", icon: "sell" };
// A seller's listings stand in lockers: the locker door, not a generic list.
const LISTINGS: Destination = { key: "listings", label: "Listings", href: "/listings", icon: "locker" };
const ORDERS: Destination = { key: "orders", label: "Orders", href: "/history", icon: "orders" };
const PROFILE: Destination = { key: "profile", label: "Profile", href: "/profile", icon: "account", barOnly: true };

/** Only someone who can list gets Sell and Listings (POST /api/items is for sellers). */
export const canSell = (role: Role | null | undefined) => role === "SELLER" || role === "ADMIN";

/** The destinations a role gets, in order: three for a buyer, five for a seller (ref-04's limit). */
export function destinations(role: Role | null | undefined): Destination[] {
  return canSell(role) ? [BROWSE, SELL, LISTINGS, ORDERS, PROFILE] : [BROWSE, ORDERS, PROFILE];
}

const ROUTES: [string, NavKey][] = [
  ["/browse", "browse"],
  ["/item", "browse"],
  ["/sell", "sell"],
  ["/listings", "listings"],
  ["/seller", "listings"],
  ["/history", "orders"],
  ["/refunds", "orders"],
  ["/profile", "profile"],
  ["/wallet", "wallet"],
  ["/saved", "saved"],
  ["/messages", "messages"],
];

/** Which destination a route belongs to: an item is under Browse, a refund under Orders. */
export function currentKey(pathname: string | null | undefined): NavKey | null {
  if (!pathname) return null;
  for (const [prefix, key] of ROUTES) {
    if (pathname === prefix || pathname.startsWith(`${prefix}/`)) return key;
  }
  return null;
}

export const ROLE_WORD: Record<Role, string> = { BUYER: "Buyer", SELLER: "Seller", ADMIN: "Admin" };

const firstName = (full: string) => full.trim().split(/\s+/)[0] || full;

// ── the session the nav is drawn for ──────────────────────────────────────────

export type NavSession = { kind: "loading" } | { kind: "out" } | { kind: "in"; user: Pick<ApiUser, "fullName" | "role" | "walletBalance" | "avatarUrl"> };

type Placement = "page" | "inline";

const current = (on: boolean) => (on ? { "aria-current": "page" as const } : {});

// ── top bar ───────────────────────────────────────────────────────────────────

export interface TopBarProps {
  session: NavSession;
  /** null: not read yet, or unreadable: the heart is still a link, with no count. */
  savedCount?: number | null;
  /** Unread chat messages (Phase 5E E7.2, GET /api/chat/unread); null: no Messages entry (not read yet, or no conversation). */
  unreadMessages?: number | null;
  pathname?: string | null;
  /** page: sticky at the top. inline: in the flow (the harness). */
  placement?: Placement;
  className?: string;
  [data: `data-${string}`]: string | undefined;
}

export function TopBar({ session, savedCount = null, unreadMessages = null, pathname, placement = "page", className = "", ...data }: TopBarProps) {
  const here = currentKey(pathname);
  const role = session.kind === "in" ? session.user.role : null;
  const links = session.kind === "out" ? [BROWSE] : session.kind === "in" ? destinations(role).filter((d) => !d.barOnly) : [];

  return (
    <header {...data} className={`site-top ${className}`} data-placement={placement} data-session={session.kind}>
      <div className="site-top-inner">
        <Link href="/browse" className="site-wordmark" aria-label="UniThrift, browse the shop">
          <span className="site-wordmark-mark" aria-hidden>
            <Icon name="locker" size="sm" weight="bold" />
          </span>
          <span className="site-wordmark-text" aria-hidden>
            UniThrift
          </span>
        </Link>

        {links.length > 0 && (
          <nav aria-label="Main" className="site-links">
            {links.map((d) => (
              <Link key={d.key} href={d.href} className="site-link" data-nav={d.key} {...current(here === d.key)}>
                {d.label}
              </Link>
            ))}
          </nav>
        )}

        <div className="site-tools">
          {session.kind === "loading" && (
            <span className="site-tools-skeleton" role="status" aria-label="Loading your account" data-nav-skeleton="">
              <span className="nav-skeleton h-[32px] w-[104px] rounded-pill" />
              <span className="nav-skeleton size-[32px] rounded-pill" />
              <span className="nav-skeleton hidden size-[32px] rounded-pill md:block" />
            </span>
          )}

          {session.kind === "out" && (
            <>
              <ButtonLink href="/auth/login" variant="outline" size="sm" data-nav="login">
                Log in
              </ButtonLink>
              <ButtonLink href="/auth/register" size="sm" data-nav="register">
                Sign up
              </ButtonLink>
            </>
          )}

          {session.kind === "in" && (
            <>
              <Link
                href="/wallet"
                className="site-balance"
                data-nav="wallet"
                data-balance={Number(session.user.walletBalance ?? 0).toFixed(2)}
                aria-label={`Wallet, ${formatPeso(Number(session.user.walletBalance ?? 0))}`}
                {...current(here === "wallet")}
              >
                <Icon name="wallet" size="sm" selected={here === "wallet"} />
                <span className="site-balance-amount">{formatPeso(Number(session.user.walletBalance ?? 0))}</span>
              </Link>

              {/* Phase 5E E7.2 (components/chat-thread): conversations about listings, the unread count on the corner like the heart's.
                  Shown once the account has a conversation; until then they start from "Message seller" on an item. */}
              {unreadMessages !== null && (
              <Link
                href="/messages"
                className="site-icon-link"
                data-nav="messages"
                data-unread-messages={String(unreadMessages)}
                aria-label={unreadMessages ? `Messages, ${unreadMessages} unread` : "Messages"}
                {...current(here === "messages")}
              >
                <Icon name="chat" size="md" selected={here === "messages"} />
                <CountBadge count={unreadMessages} className="site-badge" srLabel="" data-messages-badge="" />
              </Link>
              )}

              <Link
                href="/saved"
                className="site-icon-link"
                data-nav="saved"
                data-saved-count={savedCount === null ? "unknown" : String(savedCount)}
                aria-label={savedCount ? `Saved items, ${savedCount}` : "Saved items"}
                {...current(here === "saved")}
              >
                <Icon name="saved" size="md" selected={here === "saved"} />
                {savedCount !== null && <CountBadge count={savedCount} className="site-badge" srLabel="" data-saved-badge="" />}
              </Link>

              <Link
                href="/profile"
                className="site-account"
                data-nav="profile"
                aria-label={`Profile, ${session.user.fullName}, ${ROLE_WORD[session.user.role]}`}
                {...current(here === "profile")}
              >
                <Avatar name={session.user.fullName} src={session.user.avatarUrl} size="sm" self />
                <span className="site-account-text" aria-hidden>
                  <span className="site-account-name">{firstName(session.user.fullName)}</span>
                  <span className="site-account-role" data-role={session.user.role}>
                    {ROLE_WORD[session.user.role]}
                  </span>
                </span>
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

// ── bottom tab bar (phones) ───────────────────────────────────────────────────

export interface TabBarProps {
  session: NavSession;
  pathname?: string | null;
  /** page: fixed to the bottom. inline: in the flow (the harness). */
  placement?: Placement;
  className?: string;
  [data: `data-${string}`]: string | undefined;
}

export function TabBar({ session, pathname, placement = "page", className = "", ...data }: TabBarProps) {
  // Signed out there is one place to go, and the top bar has it.
  if (session.kind === "out") return null;
  const here = currentKey(pathname);

  if (session.kind === "loading") {
    return (
      <div {...data} className={`site-tabs ${className}`} data-placement={placement} data-session="loading" role="status" aria-label="Loading navigation">
        <div className="site-tabs-row" style={{ gridTemplateColumns: "repeat(3, 1fr)" }}>
          {[0, 1, 2].map((i) => (
            <span key={i} className="site-tab" aria-hidden>
              <span className="nav-skeleton h-[32px] w-[56px] rounded-pill" />
              <span className="nav-skeleton h-[10px] w-[40px] rounded-tight" />
            </span>
          ))}
        </div>
      </div>
    );
  }

  const tabs = destinations(session.user.role);
  return (
    <nav {...data} aria-label="Main" className={`site-tabs ${className}`} data-placement={placement} data-session="in" data-tabs={tabs.length}>
      <div className="site-tabs-row" style={{ gridTemplateColumns: `repeat(${tabs.length}, 1fr)` }}>
        {tabs.map((d) => {
          const on = here === d.key;
          return (
            <Link key={d.key} href={d.href} className="site-tab" data-nav={d.key} {...current(on)}>
              <span className="site-tab-pill">
                <Icon name={d.icon} size="md" selected={on} />
              </span>
              <span className="site-tab-label">{d.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

// ── wired ─────────────────────────────────────────────────────────────────────

/** Fired by anything that saves or unsaves an item, so the heart's count follows at once. */
export const SAVED_CHANGED = "unithrift:saved-changed";

/** GET /api/wishlist's length (only ACTIVE items count); null while reading, signed out or failed. */
export function useSavedCount(userId: string | null | undefined, pathname?: string | null) {
  const [count, setCount] = useState<number | null>(null);
  const read = useCallback(async () => {
    if (!userId) return setCount(null);
    try {
      const { items } = await wishlistApi.mine();
      setCount(items.length);
    } catch {
      setCount(null);
    }
  }, [userId]);

  useEffect(() => {
    void read();
  }, [read, pathname]);

  useEffect(() => {
    const on = () => void read();
    window.addEventListener(SAVED_CHANGED, on);
    return () => window.removeEventListener(SAVED_CHANGED, on);
  }, [read]);

  return count;
}

/** Fired by the Messages page after it reads a conversation or one arrives, so the count follows at once. */
export const CHAT_UNREAD_CHANGED = "unithrift:chat-unread-changed";

/**
 * GET /api/chat/unread: the unread count, or null while reading, signed out, failed, or when the account has no conversation yet
 * (the nav then has no Messages entry). Re-read on every page change and on CHAT_UNREAD_CHANGED.
 */
export function useUnreadMessages(userId: string | null | undefined, pathname?: string | null) {
  const [count, setCount] = useState<number | null>(null);
  const read = useCallback(async () => {
    if (!userId) return setCount(null);
    try {
      const { unread, threads } = await chatApi.unread();
      setCount(threads > 0 || unread > 0 ? unread : null);
    } catch {
      setCount(null);
    }
  }, [userId]);
  useEffect(() => {
    void read();
  }, [read, pathname]);
  useEffect(() => {
    const on = () => void read();
    window.addEventListener(CHAT_UNREAD_CHANGED, on);
    return () => window.removeEventListener(CHAT_UNREAD_CHANGED, on);
  }, [read]);
  return count;
}

export function sessionOf(loading: boolean, user: ApiUser | null): NavSession {
  if (loading) return { kind: "loading" };
  return user ? { kind: "in", user } : { kind: "out" };
}

/** The top bar and the phone's bottom bar for whoever is signed in. */
export function SiteNav({ placement = "page" }: { placement?: Placement }) {
  const pathname = usePathname();
  const { user, loading } = useAuth();
  const saved = useSavedCount(user?.id, pathname);
  const unread = useUnreadMessages(user?.id, pathname);
  const session = sessionOf(loading, user);

  return (
    <>
      <TopBar session={session} savedCount={saved} unreadMessages={unread} pathname={pathname} placement={placement} data-site-nav="top" />
      {/* Phase 5E E3.3: owed penalties or a hold on the account (renders nothing otherwise). */}
      {placement === "page" && <AccountHoldBanner />}
      <TabBar session={session} pathname={pathname} placement={placement} data-site-nav="tabs" />
    </>
  );
}
