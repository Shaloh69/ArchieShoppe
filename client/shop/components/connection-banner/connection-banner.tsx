"use client";

// Reference: design/references/components/connection-banner/
//
// The shop's connection banner: a full-width block directly under the top bar that pushes the page
// down, never over it, with a round glyph, a line and a detail, and "Try again" at the bottom right
// (Material's offline banner, ref-01); from 768 it is one row inside the page column, at the top
// bar's level with a rule under it (Material's wide banner, ref-02). It tells two failures apart: the
// device is offline (the browser says so), or the device is online but UniThrift is not answering
// (GET /api/health fails twice or is not ok). It says what is safe and what waits, and when the shop
// was last reached. Nothing is drawn while online. Styles in connection-banner.css.

import { CheckCircle, CloudSlash, WifiSlash } from "@phosphor-icons/react";
import { useCallback, useEffect, useRef, useState } from "react";

import { Button } from "@/components/button/button";
import { Icon } from "@/components/icon/icon";
import { API_BASE } from "@/lib/api-client";

import "./connection-banner.css";

export type ConnectionState = "online" | "offline" | "server" | "back";

export interface ConnectionStatus {
  state: ConnectionState;
  /** The last time /api/health answered ok, in this visit. */
  lastReached: Date | null;
  /** A check started by Try again is running. */
  checking: boolean;
  /** Check now (Try again). Resolves when the check is done. */
  retry: () => Promise<void>;
}

export interface UseConnectionOptions {
  /** Poll interval while online (ms). */
  every?: number;
  /** Poll interval while a failure is shown (ms). */
  everyDown?: number;
  /** How long "Back online" stays (ms). */
  backFor?: number;
}

const FAILURES_BEFORE_DOWN = 2;
const TIMEOUT_MS = 5_000;

/** Polls GET /api/health and listens to the browser's offline / online events. */
export function useConnection({ every = 15_000, everyDown = 5_000, backFor = 4_000 }: UseConnectionOptions = {}): ConnectionStatus {
  const [state, setState] = useState<ConnectionState>("online");
  const [lastReached, setLastReached] = useState<Date | null>(null);
  const [checking, setChecking] = useState(false);
  const failures = useRef(0);
  const stateRef = useRef<ConnectionState>("online");
  const pollTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const backTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const alive = useRef(true);

  const set = useCallback(
    (next: ConnectionState) => {
      const was = stateRef.current;
      if (next === "online" && (was === "offline" || was === "server")) next = "back";
      if (next === was) return;
      stateRef.current = next;
      setState(next);
      clearTimeout(backTimer.current);
      if (next === "back") {
        backTimer.current = setTimeout(() => {
          if (!alive.current || stateRef.current !== "back") return;
          stateRef.current = "online";
          setState("online");
        }, backFor);
      }
    },
    [backFor],
  );

  const check = useCallback(async () => {
    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      failures.current = FAILURES_BEFORE_DOWN;
      set("offline");
      return;
    }
    const controller = new AbortController();
    const abort = setTimeout(() => controller.abort(), TIMEOUT_MS);
    let ok = false;
    try {
      const res = await fetch(`${API_BASE}/api/health`, { signal: controller.signal, cache: "no-store" });
      ok = res.ok && ((await res.json().catch(() => null)) as { status?: string } | null)?.status === "ok";
    } catch {
      ok = false;
    } finally {
      clearTimeout(abort);
    }
    if (!alive.current) return;
    if (ok) {
      failures.current = 0;
      setLastReached(new Date());
      set("online");
    } else {
      failures.current += 1;
      if (navigator.onLine === false) set("offline");
      else if (failures.current >= FAILURES_BEFORE_DOWN) set("server");
    }
  }, [set]);

  const schedule = useCallback(() => {
    clearTimeout(pollTimer.current);
    const down = stateRef.current === "offline" || stateRef.current === "server";
    pollTimer.current = setTimeout(async () => {
      await check();
      if (alive.current) schedule();
    }, down ? everyDown : every);
  }, [check, every, everyDown]);

  const retry = useCallback(async () => {
    setChecking(true);
    // A press is a deliberate "check now": one more failure is enough to keep it down.
    await check();
    if (!alive.current) return;
    setChecking(false);
    schedule();
  }, [check, schedule]);

  useEffect(() => {
    alive.current = true;
    const offline = () => {
      failures.current = FAILURES_BEFORE_DOWN;
      set("offline");
      schedule();
    };
    const online = () => {
      failures.current = 0;
      void check().then(() => alive.current && schedule());
    };
    window.addEventListener("offline", offline);
    window.addEventListener("online", online);
    void check().then(() => alive.current && schedule());
    return () => {
      alive.current = false;
      clearTimeout(pollTimer.current);
      clearTimeout(backTimer.current);
      window.removeEventListener("offline", offline);
      window.removeEventListener("online", online);
    };
  }, [check, schedule, set]);

  return { state, lastReached, checking, retry };
}

// ── the banner ────────────────────────────────────────────────────────────────

const COPY = {
  offline: {
    title: "You're offline",
    detail: "Your wallet and listings are unchanged. Buying, top-ups and saving wait until you're back.",
    glyph: WifiSlash,
  },
  server: {
    title: "Can't reach UniThrift",
    detail: "Your connection works, but the shop isn't answering. Nothing on your account was changed.",
    glyph: CloudSlash,
  },
  back: { title: "Back online", detail: "You can carry on.", glyph: CheckCircle },
} as const;

export function formatReached(d: Date): string {
  return d.toLocaleTimeString("en-PH", { hour: "numeric", minute: "2-digit", hour12: true }).toLowerCase();
}

export interface ConnectionBannerProps {
  state: ConnectionState;
  lastReached?: Date | null;
  checking?: boolean;
  onRetry?: () => void;
  /** "page" animates in; "inline" is drawn still (the harness). */
  placement?: "page" | "inline";
  className?: string;
  [data: `data-${string}`]: string | undefined;
}

export function ConnectionBanner({ state, lastReached = null, checking = false, onRetry, placement = "page", className = "", ...data }: ConnectionBannerProps) {
  if (state === "online") return null;
  const copy = COPY[state];
  const down = state !== "back";
  return (
    <section
      {...data}
      className={`connection-banner ${className}`}
      data-connection-banner={state}
      data-placement={placement}
      role={down ? "alert" : "status"}
      aria-label={copy.title}
    >
      <div className="connection-inner">
        <span className="connection-glyph" aria-hidden>
          <Icon glyph={copy.glyph} size="md" weight="fill" />
        </span>
        <div className="connection-text">
          <p className="connection-title">{copy.title}</p>
          <p className="connection-detail">
            {copy.detail}
            {down && lastReached && (
              <>
                {" "}
                <span className="connection-reached" data-connection-reached="">
                  Last reached the shop {formatReached(lastReached)}.
                </span>
              </>
            )}
          </p>
        </div>
        {down && (
          <div className="connection-action">
            <Button variant="outline" size="sm" loading={checking} onClick={onRetry} data-connection-retry="">
              Try again
            </Button>
          </div>
        )}
      </div>
    </section>
  );
}

/** The banner wired to the real connection; drop it right under the top bar. */
export function LiveConnectionBanner(options: UseConnectionOptions & { onStatus?: (s: ConnectionStatus) => void }) {
  const { onStatus, ...rest } = options;
  const status = useConnection(rest);
  useEffect(() => onStatus?.(status), [onStatus, status]);
  return <ConnectionBanner state={status.state} lastReached={status.lastReached} checking={status.checking} onRetry={() => void status.retry()} />;
}
