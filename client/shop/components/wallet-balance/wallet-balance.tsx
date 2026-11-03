"use client";

// Reference: design/references/components/wallet-balance/
//
// The wallet's balance card. The figure is the biggest thing on it, its centavos lighter, a small
// label above (Banking home, ref-03; Financial app, ref-02); the actions sit with it as labelled
// buttons, never glyph-only; what is not yet spendable sits under the figure as small status rows,
// a dot or glyph, a word and an amount (Wallet Balance widget, ref-01). The figure is only what can
// be spent: a top-up waiting for an admin and money held for a pickup never join it, and a balance
// that failed to load is a state block, never ₱0. Styles in wallet-balance.css.

import Link from "next/link";
import { useCallback, useEffect, useId, useRef, useState } from "react";

import { ButtonLink } from "@/components/button/button";
import { Icon } from "@/components/icon/icon";
import { formatPeso } from "@/components/price/price";
import { StateBlock, reasonOf, variantOf } from "@/components/state-block/state-block";
import { ordersApi, walletApi } from "@/lib/api-client";

import "./wallet-balance.css";

export const TOP_UP_HREF = "/wallet/top-up";
export const CASH_OUT_HREF = "/wallet/cashout";
export const ORDERS_HREF = "/history";

export interface WalletRow {
  amount: number;
  count: number;
}

export interface WalletBalanceProps {
  /** The available balance in pesos; ignored while loading or failed. */
  balance?: number;
  /** Top-ups requested and not yet approved by an admin. */
  waiting?: WalletRow;
  /** Paid purchases not yet picked up. */
  held?: WalletRow;
  state?: "ready" | "loading" | "error";
  /** The failed read, for the state block's variant and reason. */
  error?: unknown;
  onRetry?: () => void;
  retrying?: boolean;
  className?: string;
  [data: `data-${string}`]: string | undefined;
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** "₱1,250.00" split into the whole part and its centavos, so the centavos can be lighter. */
function splitPeso(n: number): [string, string] {
  const s = formatPeso(n);
  const at = s.lastIndexOf(".");
  return [s.slice(0, at), s.slice(at)];
}

/** Ticks the shown figure to its new value over 400 ms when the value changes after the first draw. */
function useTicked(value: number | undefined): number | undefined {
  const [shown, setShown] = useState(value);
  const last = useRef(value);
  useEffect(() => {
    const from = last.current;
    last.current = value;
    if (value === undefined || from === undefined || from === value) {
      setShown(value);
      return;
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShown(value);
      return;
    }
    const start = performance.now();
    let raf = 0;
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / 400);
      setShown(from + (value - from) * (1 - (1 - t) ** 3));
      if (t < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return shown;
}

export function WalletBalance({ balance = 0, waiting, held, state = "ready", error, onRetry, retrying, className = "", ...data }: WalletBalanceProps) {
  const shown = useTicked(state === "ready" ? balance : undefined);
  const whyId = useId();

  if (state === "error") {
    return (
      <section className={`wallet-balance ${className}`} data-wallet-balance="error" aria-label="Wallet balance" {...data}>
        <StateBlock
          variant={variantOf(error)}
          title="Your balance did not load"
          reason={reasonOf(error)}
          action={onRetry ? { label: "Try again", onClick: onRetry, busy: retrying } : undefined}
        />
      </section>
    );
  }

  const loading = state === "loading";
  const empty = !loading && balance <= 0;
  const [whole, cents] = splitPeso(shown ?? balance);

  return (
    <section className={`wallet-balance ${className}`} data-wallet-balance={state} aria-label="Wallet balance" aria-busy={loading || undefined} {...data}>
      <div className="wallet-main">
        <p className="type-body-sm wallet-label">Available to spend</p>
        {loading ? (
          <p className="wallet-figure wallet-figure-hold" aria-label="Loading your balance" data-wallet-figure="loading" />
        ) : (
          <p className="wallet-figure" data-wallet-figure="" data-amount={balance.toFixed(2)}>
            <span>{whole}</span>
            <span className="wallet-cents">{cents}</span>
          </p>
        )}
        {!loading && (waiting || held) && (
          <ul className="wallet-rows" data-wallet-rows="">
            {waiting && (
              <li>
                <Link href={TOP_UP_HREF} className="wallet-row" data-wallet-row="waiting">
                  <span className="wallet-dot" aria-hidden />
                  <span className="wallet-row-word">Waiting for approval</span>
                  <span className="wallet-row-amount">
                    {formatPeso(waiting.amount)} <span className="wallet-row-count">({plural(waiting.count, "top-up", "top-ups")})</span>
                  </span>
                </Link>
              </li>
            )}
            {held && (
              <li>
                <Link href={ORDERS_HREF} className="wallet-row" data-wallet-row="held">
                  <Icon name="hold" size="xs" className="wallet-row-glyph" />
                  <span className="wallet-row-word">On hold for pickup</span>
                  <span className="wallet-row-amount">
                    {formatPeso(held.amount)} <span className="wallet-row-count">({plural(held.count, "order", "orders")})</span>
                  </span>
                </Link>
              </li>
            )}
          </ul>
        )}
      </div>
      <div className="wallet-actions">
        <ButtonLink href={TOP_UP_HREF} icon="top-up" data-wallet-action="top-up">
          Top up
        </ButtonLink>
        {empty || loading ? (
          <span className="wallet-cashout-off">
            <span role="link" aria-disabled="true" aria-describedby={loading ? undefined : whyId} tabIndex={0} className="wallet-cashout-btn" data-wallet-action="cash-out">
              Cash out
            </span>
            {!loading && (
              <span id={whyId} className="type-caption wallet-why" data-wallet-why="">
                Nothing to cash out yet
              </span>
            )}
          </span>
        ) : (
          <ButtonLink href={CASH_OUT_HREF} variant="outline" data-wallet-action="cash-out">
            Cash out
          </ButtonLink>
        )}
      </div>
    </section>
  );
}

// ── live ──────────────────────────────────────────────────────────────────────

export interface WalletRead {
  state: "ready" | "loading" | "error";
  balance: number;
  waiting?: WalletRow;
  held?: WalletRow;
  error?: unknown;
  retrying: boolean;
  reload: () => void;
}

/**
 * Reads the signed-in account's wallet: the balance (GET /api/wallet/balance) decides the card's
 * state; the waiting top-ups (GET /api/wallet/payments, status "pending") and the held purchases
 * (GET /api/orders/my/purchases, status HELD) only add rows, so their failure never hides the figure.
 */
export function useWalletBalance(): WalletRead {
  const [state, setState] = useState<WalletRead["state"]>("loading");
  const [balance, setBalance] = useState(0);
  const [waiting, setWaiting] = useState<WalletRow>();
  const [held, setHeld] = useState<WalletRow>();
  const [error, setError] = useState<unknown>();
  const [retrying, setRetrying] = useState(false);

  const load = useCallback(async () => {
    const [bal, pay, buys] = await Promise.allSettled([
      walletApi.balance(),
      walletApi.payments({ limit: "100" }),
      ordersApi.myPurchases({ limit: "100" }),
    ]);
    if (bal.status === "rejected") {
      setError(bal.reason);
      setState("error");
      return;
    }
    const pending = pay.status === "fulfilled" ? pay.value.payments.filter((p) => p.status === "pending") : [];
    const holds = buys.status === "fulfilled" ? buys.value.orders.filter((o) => o.status === "HELD") : [];
    setBalance(Number(bal.value.balance));
    setWaiting(pending.length ? { amount: pending.reduce((s, p) => s + Number(p.amount), 0), count: pending.length } : undefined);
    setHeld(holds.length ? { amount: holds.reduce((s, o) => s + Number(o.amount), 0), count: holds.length } : undefined);
    setError(undefined);
    setState("ready");
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const reload = useCallback(() => {
    setRetrying(true);
    void load().finally(() => setRetrying(false));
  }, [load]);

  return { state, balance, waiting, held, error, retrying, reload };
}
