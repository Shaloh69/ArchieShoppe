"use client";

// Reference: design/references/loading/inline-loading/
//
// What a short action says in place. The control says it is working where it is (the gated Button's loading), then the
// result is said in the same place (ref-01: "Submitting…" then a check), and the button goes back to itself; an error
// is shown on the control that failed, with the API's reason, and it can be pressed again (ref-02). No success before
// the API said so, no double press. Styles in inline-loading.css.

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

import { Button, type ButtonSize, type ButtonVariant } from "@/components/button/button";
import { Icon } from "@/components/icon/icon";
import { isOffline } from "@/components/state-block/state-block";
import { toastErrorMessage } from "@/components/toast/toast";

import "./inline-loading.css";

export type AsyncState = "idle" | "busy" | "done" | "failed";
export const DONE_HOLD_MS = 1200;

export function reasonFor(e: unknown): string {
  if (isOffline(e)) return "You're offline. Nothing was changed.";
  return toastErrorMessage(e);
}

/** Runs one request at a time; holds "done" for 1.2 s, keeps the reason on failure. */
export function useAsyncAction<T>(run: () => Promise<T>, onDone?: (value: T) => void) {
  const [state, setState] = useState<AsyncState>("idle");
  const [reason, setReason] = useState<string | null>(null);
  const busy = useRef(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const trigger = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    window.clearTimeout(timer.current);
    setReason(null);
    setState("busy");
    try {
      const value = await run();
      setState("done");
      onDone?.(value);
      timer.current = window.setTimeout(() => setState("idle"), DONE_HOLD_MS);
    } catch (e) {
      setReason(reasonFor(e));
      setState("failed");
    } finally {
      busy.current = false;
    }
  }, [run, onDone]);

  return { state, reason, trigger };
}

export interface InlineStatusProps {
  state: AsyncState;
  reason?: string | null;
  saving?: string;
  saved?: string;
  className?: string;
}

/** One line that says working / done / why it failed; it keeps its height in every state. */
export function InlineStatus({ state, reason, saving = "Saving", saved = "Saved", className = "" }: InlineStatusProps) {
  return (
    <p className={`inline-status type-body-sm ${className}`} data-inline-status={state} aria-live="polite">
      {state === "busy" && (
        <>
          <span className="inline-status-dot" aria-hidden />
          {saving}…
        </>
      )}
      {state === "done" && (
        <>
          <Icon name="success" size="sm" className="text-positive-11" />
          {saved}
        </>
      )}
      {state === "failed" && (
        <>
          <Icon name="warning" size="sm" className="text-critical-11" />
          <span data-inline-reason="">{reason}</span>
        </>
      )}
    </p>
  );
}

export interface AsyncButtonProps<T> {
  run: () => Promise<T>;
  children: ReactNode;
  /** Said on the button for 1.2 s after it worked: "Saved". */
  doneLabel: string;
  onDone?: (value: T) => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
  /** Harness frames only: draw one state still. */
  preview?: { state: AsyncState; reason?: string };
  [data: `data-${string}`]: string | undefined;
}

export function AsyncButton<T>({ run, children, doneLabel, onDone, variant = "primary", size = "md", className = "", preview, ...data }: AsyncButtonProps<T>) {
  const live = useAsyncAction(run, onDone);
  const state = preview?.state ?? live.state;
  const reason = preview ? (preview.reason ?? null) : live.reason;
  const trigger = live.trigger;
  return (
    <span className={`async-button ${className}`} data-async-state={state}>
      <Button {...data} variant={variant} size={size} loading={state === "busy"} onClick={() => void trigger()}>
        {state === "done" ? (
          <span className="async-button-done">
            <Icon name="success" size="sm" />
            {doneLabel}
          </span>
        ) : (
          children
        )}
      </Button>
      <span className="sr-only" aria-live="polite">
        {state === "busy" ? "Working" : state === "done" ? doneLabel : ""}
      </span>
      {state === "failed" && <InlineStatus state="failed" reason={reason} />}
    </span>
  );
}
