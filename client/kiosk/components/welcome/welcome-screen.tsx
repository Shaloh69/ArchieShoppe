"use client";

// Reference: design/references/pages/kiosk-welcome/ (built from the gated template and kiosk items in its gate.json
// "reuses": motion/attract-loop's resting screen that, on a touch, brings the choices up (SimpleBank ATM idle, Yu-Hsin kiosk
// attract), sprites/attract-art and instruction-art, elements/qr-code, components/overlay, theming/* and sprites/icon-set).
//
// Two views of one screen. IDLE: the brand and Help at the top, the attract loop (the admin's messages) in the middle, the
// six lockers' live state at the bottom. A touch anywhere but Help brings up CHOOSE: what would you like to do, four large
// tasks each saying what you need for it, the shop's QR, How it works. CHOOSE goes back to IDLE after
// 30 s without a touch (the idle guard skips /welcome). Arriving here always signs the last person out (shared device).

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import NextLink from "next/link";

import { useAuth } from "@/contexts/auth-context";
import { itemsApi, kioskAdSlidesApi, lockersApi, type ApiItem, type ApiKioskAdSlide, type ApiLockerSlot } from "@/lib/api-client";
import { AttractLoop } from "@/components/attract-loop/attract-loop";
import { HowItWorks } from "@/components/overlay/overlay";
import { QrBlock } from "@/components/qr-code/qr-code";
import { Icon } from "@/components/icon/icon";

import { FALLBACK_SLIDES, SHOP_URL, slidesFromAdmin } from "./slides";
import "./welcome.css";

export type WelcomeView = "idle" | "choose";

/** CHOOSE returns to IDLE after this long without a touch. */
export const CHOOSE_IDLE_MS = 30_000;

type Load<T> = { state: "loading" } | { state: "ready"; data: T } | { state: "failed" };

export const TASKS = [
  { key: "pickup", href: "/buy", icon: "locker", title: "Pick up an order", line: "Your locker opens with your pickup code.", need: "The 6-character pickup code from your order" },
  { key: "dropoff", href: "/sell/code", icon: "sell", title: "Drop off an item", line: "Put what you listed into its locker.", need: "Your seller code, under My listings on the website" },
  { key: "return", href: "/return", icon: "refund", title: "Return an item", line: "After you ask for a refund on the website.", need: "The pickup code of the order you are returning" },
  { key: "shop", href: "/buy/login", icon: "browse", title: "Shop right here", line: "Browse what is in the lockers and pay.", need: "Your UniThrift email and password" },
] as const;

/** The six slots as a person reads them: free, in use, open right now, or closed. */
export function lockerWord(status: string): { word: string; tone: "free" | "used" | "open" | "closed" } {
  switch (status) {
    case "EMPTY":
      return { word: "Free", tone: "free" };
    case "UNLOCKED":
      return { word: "Open now", tone: "open" };
    case "ERROR":
    case "OUT_OF_SERVICE":
      return { word: "Closed", tone: "closed" };
    default:
      return { word: "In use", tone: "used" };
  }
}

export function LockerStrip({ lockers }: { lockers: Load<ApiLockerSlot[]> }) {
  const slots = lockers.state === "ready" ? lockers.data : [];
  const free = slots.filter((s) => s.status === "EMPTY").length;
  return (
    <section className="wl-lockers" data-lockers={lockers.state} aria-labelledby="wl-lockers-title">
      <div className="wl-lockers-head">
        <h2 id="wl-lockers-title" className="type-title-4">
          Lockers right now
        </h2>
        {lockers.state === "ready" && slots.length > 0 && (
          <p className="type-body text-paper-11" data-lockers-free={free}>
            {free} of {slots.length} free
          </p>
        )}
      </div>
      {lockers.state === "loading" && (
        <ol className="wl-locker-row" aria-busy="true">
          {Array.from({ length: 6 }, (_, i) => (
            <li key={i} className="wl-locker" data-tone="bone" />
          ))}
        </ol>
      )}
      {lockers.state === "failed" && <p className="wl-lockers-note type-body text-paper-11">Locker status is not available right now. Every task still works.</p>}
      {lockers.state === "ready" && slots.length === 0 && <p className="wl-lockers-note type-body text-paper-11">No lockers are set up yet.</p>}
      {lockers.state === "ready" && slots.length > 0 && (
        <ol className="wl-locker-row">
          {slots.map((s) => {
            const { word, tone } = lockerWord(s.status);
            return (
              <li key={s.slotId} className="wl-locker" data-tone={tone} data-locker={s.slotId}>
                <span className="wl-locker-id type-title-4">{s.slotId}</span>
                <span className="wl-locker-word type-body-sm">
                  <span className="wl-locker-dot" aria-hidden />
                  {word}
                </span>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}

function TopBar() {
  return (
    <header className="wl-top">
      <span className="wl-brand type-title-3">
        <Icon name="locker" size="md" />
        UniThrift
      </span>
      <NextLink href="/help" className="wl-help type-body-lg" data-no-wake="">
        <Icon name="help" size="sm" />
        Help
      </NextLink>
    </header>
  );
}

export interface WelcomeScreenProps {
  /** Start on this view (the harness and its captures). */
  initialView?: WelcomeView;
}

export function WelcomeScreen({ initialView = "idle" }: WelcomeScreenProps) {
  const { user, logout } = useAuth();
  const [view, setView] = useState<WelcomeView>(initialView);
  const [tour, setTour] = useState(false);
  const [lockers, setLockers] = useState<Load<ApiLockerSlot[]>>({ state: "loading" });
  const [rows, setRows] = useState<ApiKioskAdSlide[]>(FALLBACK_SLIDES);
  const [recent, setRecent] = useState<{ items: ApiItem[]; total: number } | null>(null);
  const root = useRef<HTMLDivElement>(null);

  // Shared public device: this screen is the checkpoint that always signs the last person out. Not only on arrival: after
  // a full reload the refresh cookie restores the last session a moment after mount (the old screen checked once, at
  // mount, and missed it), so any session that appears while this screen is shown is ended, cookie and all.
  useEffect(() => {
    if (user) logout().catch(() => {});
  }, [user, logout]);

  useEffect(() => {
    let alive = true;
    lockersApi
      .all()
      .then((r) => alive && setLockers({ state: "ready", data: r.slots }))
      .catch(() => alive && setLockers({ state: "failed" }));
    kioskAdSlidesApi
      .active()
      .then((r) => alive && r.slides.length > 0 && setRows(r.slides))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  const recentLimit = Number((rows.find((r) => r.kind === "RECENT_ITEMS")?.content?.limit as number | undefined) ?? 4);
  useEffect(() => {
    let alive = true;
    itemsApi
      .browse({ sortBy: "newest", limit: String(recentLimit) })
      .then((r) => alive && setRecent({ items: r.items, total: r.total }))
      .catch(() => alive && setRecent(null));
    return () => {
      alive = false;
    };
  }, [recentLimit]);

  const slides = useMemo(() => slidesFromAdmin(rows, recent), [rows, recent]);

  // CHOOSE: back to IDLE after CHOOSE_IDLE_MS with no touch (re-armed by any pointer or key).
  const [touchedAt, setTouchedAt] = useState(0);
  useEffect(() => {
    if (view !== "choose" || tour) return;
    const t = window.setTimeout(() => setView("idle"), CHOOSE_IDLE_MS);
    return () => window.clearTimeout(t);
  }, [view, tour, touchedAt]);

  const wake = useCallback(() => setView("choose"), []);

  return (
    <div
      ref={root}
      className="wl"
      data-welcome={view}
      data-welcome-ready={lockers.state === "loading" ? undefined : lockers.state}
      onPointerDown={(e) => {
        setTouchedAt(Date.now());
        if (view !== "idle") return;
        const t = e.target as HTMLElement;
        // The loop draws its own lift-away before it calls wake; Help is a link of its own.
        if (t.closest(".aloop") || t.closest("[data-no-wake]")) return;
        wake();
      }}
      onKeyDown={() => setTouchedAt(Date.now())}
    >
      <TopBar />

      {view === "idle" ? (
        <>
          <div className="wl-loop">{slides.length > 0 && <AttractLoop slides={slides} onWake={wake} />}</div>
          <LockerStrip lockers={lockers} />
        </>
      ) : (
        <div className="wl-choose">
          <div className="wl-choose-head">
            <p className="type-body-lg text-paper-11">Welcome</p>
            <h1 className="type-title-1">What would you like to do?</h1>
          </div>

          <ul className="wl-tasks" aria-label="Tasks">
            {TASKS.map((t) => (
              <li key={t.key}>
                <NextLink href={t.href} className="wl-task" data-task={t.key}>
                  <span className="wl-task-head">
                    <span className="wl-task-icon">
                      <Icon name={t.icon} size="lg" />
                    </span>
                    <span className="wl-task-title type-title-3">{t.title}</span>
                  </span>
                  <span className="wl-task-line type-body text-paper-11">{t.line}</span>
                  <span className="wl-task-need type-body-sm">
                    <span className="wl-task-need-label">You need</span>
                    {t.need}
                  </span>
                </NextLink>
              </li>
            ))}
          </ul>

          <section className="wl-qr" aria-labelledby="wl-qr-title">
            <QrBlock value={SHOP_URL} label="Scan to open the shop" size="md" />
            <div className="wl-qr-words">
              <h2 id="wl-qr-title" className="type-title-3">
                Shop on your phone
              </h2>
              <p className="type-body text-paper-11">
                Browse everything for sale, save what you like and pay from your wallet. Come back here to pick it up.
              </p>
            </div>
          </section>

          <div className="wl-foot">
            <button type="button" className="wl-quiet type-body-lg" onClick={() => setTour(true)}>
              <Icon name="help" size="sm" />
              How it works
            </button>
            <button type="button" className="wl-quiet type-body-lg" data-welcome-back="" onClick={() => setView("idle")}>
              Back to the start
            </button>
          </div>
          <p className="wl-foot-note type-body-sm text-paper-11">This screen returns to the start after 30 seconds without a touch.</p>
        </div>
      )}

      <HowItWorks open={tour} onClose={() => setTour(false)} />
    </div>
  );
}
