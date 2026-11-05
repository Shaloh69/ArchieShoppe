"use client";

// Reference: design/references/loading/boot-loader/
//
// The shop's first load: shown only while the shop really cannot draw yet (the API's /api/health has not answered
// and the session read has not finished). While it waits it shows the shop, not a spinner: "Opening the shop…" and
// one category drawing at a time with its name rolling up into the next (ref-01, about 1.1 s each). When ready it
// goes at once with a 200 ms fade and the page draws behind it (ref-02). Slow after 8 s says so; an unreachable API
// or a lost connection says that, with Try again. No fake minimum time, no invented numbers. Styles in boot-loader.css.

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

import { Button } from "@/components/button/button";
import { Icon } from "@/components/icon/icon";
import type { AnyIconName } from "@/components/icon/set";
import { useAuth } from "@/contexts/auth-context";
import { API_BASE } from "@/lib/api-client";

import "./boot-loader.css";

export type BootState = "opening" | "slow" | "unreachable" | "offline" | "ready";

export const BOOT_SLOW_MS = 8000;
const RETRY_MS = 1500;

export const BOOT_CATEGORIES: { icon: AnyIconName; name: string }[] = [
  { icon: "clothing", name: "Clothing" },
  { icon: "books", name: "Books" },
  { icon: "shoes", name: "Shoes" },
  { icon: "gadgets", name: "Gadgets" },
  { icon: "supplies", name: "School supplies" },
  { icon: "bags", name: "Bags" },
];

export interface BootLoaderViewProps {
  state: Exclude<BootState, "ready">;
  onRetry?: () => void;
  busy?: boolean;
  /** "screen" fills the viewport (the real use); "inline" sits in a box (the harness frames). */
  placement?: "screen" | "inline";
  leaving?: boolean;
}

export function BootLoaderView({ state, onRetry, busy, placement = "screen", leaving }: BootLoaderViewProps) {
  const stopped = state === "unreachable" || state === "offline";
  return (
    <div className="boot-loader" data-boot={state} data-placement={placement} data-leaving={leaving ? "" : undefined} role="status" aria-live="polite">
      <p className="boot-wordmark type-title-2">UniThrift</p>

      {stopped ? (
        <div className="boot-problem">
          <span className="boot-still" aria-hidden>
            <Icon name="bags" size="xl" weight="duotone" />
          </span>
          <h1 className="type-title-3">{state === "offline" ? "You are offline" : "Can't reach the shop"}</h1>
          <p className="type-body-sm text-paper-11">
            {state === "offline" ? "Check your connection. " : "The shop server is not answering. "}Your wallet and listings are safe.
          </p>
          <Button variant="primary" onClick={onRetry} loading={busy} data-boot-retry="">
            Try again
          </Button>
        </div>
      ) : (
        <>
          <p className="boot-line type-body-sm text-paper-11">
            Opening the shop<span className="boot-ellipsis" aria-hidden />
          </p>
          <div className="boot-roll" aria-hidden>
            {BOOT_CATEGORIES.map((c, i) => (
              <div key={c.name} className="boot-roll-item" style={{ ["--i" as string]: i }} data-boot-category={c.icon}>
                <Icon name={c.icon} size="xl" weight="duotone" />
                <span className="type-title-3">{c.name}</span>
              </div>
            ))}
            <span className="boot-bar" />
          </div>
          <p className="boot-slow type-body-sm text-paper-11" data-boot-slow={state === "slow" ? "" : undefined} hidden={state !== "slow"}>
            Still opening. The shop server may be waking up.
          </p>
        </>
      )}
    </div>
  );
}

async function healthOk(signal: AbortSignal): Promise<boolean> {
  const res = await fetch(`${API_BASE}/api/health`, { signal, cache: "no-store" });
  if (!res.ok) return false;
  const body = (await res.json().catch(() => null)) as { status?: string } | null;
  return body?.status === "ok";
}

/** The first-load state: the API answering /api/health and the session read finished. */
export function useBoot() {
  const { loading } = useAuth();
  const [health, setHealth] = useState<"waiting" | "ok" | "down" | "offline">("waiting");
  const [slow, setSlow] = useState(false);
  const [busy, setBusy] = useState(false);
  const run = useRef(0);

  const check = useCallback(async () => {
    const mine = ++run.current;
    const ctl = new AbortController();
    setBusy(true);
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        if (await healthOk(ctl.signal)) {
          if (mine === run.current) setHealth("ok");
          setBusy(false);
          return;
        }
      } catch {
        /* a network failure: retried once, then reported */
      }
      if (attempt === 0) await new Promise((r) => setTimeout(r, RETRY_MS));
    }
    if (mine === run.current) setHealth(typeof navigator !== "undefined" && navigator.onLine === false ? "offline" : "down");
    setBusy(false);
  }, []);

  useEffect(() => {
    void check();
    const t = setTimeout(() => setSlow(true), BOOT_SLOW_MS);
    const online = () => void check();
    window.addEventListener("online", online);
    return () => {
      clearTimeout(t);
      window.removeEventListener("online", online);
    };
  }, [check]);

  const state: BootState =
    health === "offline" ? "offline" : health === "down" ? "unreachable" : health === "ok" && !loading ? "ready" : slow ? "slow" : "opening";
  return { state, retry: () => void check(), busy };
}

/** Holds the page back only while the shop really cannot draw; then hands off with a 200 ms fade. */
export function BootGate({ children }: { children: ReactNode }) {
  const { state, retry, busy } = useBoot();
  const [gone, setGone] = useState(false);
  useEffect(() => {
    if (state !== "ready") return setGone(false);
    const t = setTimeout(() => setGone(true), 200);
    return () => clearTimeout(t);
  }, [state]);

  if (state !== "ready") return <BootLoaderView state={state} onRetry={retry} busy={busy} />;
  return (
    <>
      {children}
      {!gone && <BootLoaderView state="opening" leaving />}
    </>
  );
}
