"use client";

// Reference: design/references/shop/components/toast/
//
// The shop's toast: the result of something the person just did. A paper card with a status
// glyph at the left, the text in ink, at most one action and always a close (Fluent's intents,
// ref-01); a title and a detail line, the action moving under them (Fluent, ref-02). On a phone it
// spans the column just above the bottom tab bar (M3's snackbar, ref-03); from 768 it sits at the
// bottom right. A failure offers its retry in the toast (M3, ref-04). Styles in toast.css.
//
// Toasts are queued from anywhere with showToast() (no hook: the pages' old notify* calls keep
// that shape) and drawn by one <Toaster /> per layout.

import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";

import { Button } from "@/components/button/button";
import { Icon, IconButton } from "@/components/icon/icon";
import type { IconName } from "@/components/icon/map";
import { modalErrorMessage } from "@/components/modal/modal";

import "./toast.css";

export type ToastTone = "success" | "error" | "warning" | "info";

export interface ToastAction {
  label: string;
  /** Runs once per press; a rejection turns the toast into an error that offers "Retry". */
  run: () => unknown;
}

export interface ToastInput {
  tone: ToastTone;
  title: string;
  detail?: string;
  action?: ToastAction;
  /** Milliseconds; Infinity stays until closed. Default 5 s, 8 s with an action or for an error. */
  duration?: number;
}

export interface ToastRecord extends ToastInput {
  id: string;
  /** What had focus when the toast was shown: focus goes back there if the toast takes it away. */
  returnTo: HTMLElement | null;
}

/** An API error in words, the same as the modal's. */
export const toastErrorMessage = modalErrorMessage;

const ICON: Record<ToastTone, IconName> = { success: "success", error: "error", warning: "warning", info: "info" };
const MAX = 3;

export function toastDuration(t: Pick<ToastInput, "tone" | "action" | "duration">) {
  if (t.duration !== undefined) return t.duration;
  return t.action || t.tone === "error" ? 8000 : 5000;
}

// ── the queue ─────────────────────────────────────────────────────────────────

let toasts: ToastRecord[] = [];
const listeners = new Set<() => void>();
let seq = 0;

function emit() {
  listeners.forEach((l) => l());
}

/** Queues a toast; returns its id. At most three show: a fourth pushes the oldest out. */
export function showToast(input: ToastInput): string {
  const id = `toast-${++seq}`;
  const returnTo = typeof document !== "undefined" ? (document.activeElement as HTMLElement | null) : null;
  toasts = [...toasts, { ...input, id, returnTo }].slice(-MAX);
  emit();
  return id;
}

export function dismissToast(id: string) {
  if (!toasts.some((t) => t.id === id)) return;
  toasts = toasts.filter((t) => t.id !== id);
  emit();
}

/** Replaces a toast's content in place (an action that failed becomes an error). */
function replaceToast(id: string, next: Partial<ToastInput>) {
  toasts = toasts.map((t) => (t.id === id ? { ...t, ...next } : t));
  emit();
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}
const snapshot = () => toasts;
const NONE: ToastRecord[] = [];
const serverSnapshot = () => NONE;

// ── one toast ─────────────────────────────────────────────────────────────────

export interface ToastPreview {
  /** The action running: its spinner, the close disabled. */
  busy?: boolean;
}

export interface ToastProps {
  toast: Omit<ToastRecord, "returnTo"> & { returnTo?: HTMLElement | null };
  /** "inline" draws it in place with no timer: the harness's frames. */
  placement?: "region" | "inline";
  preview?: ToastPreview;
  /** Region only: the timer is held while the pointer or focus is in the region. */
  paused?: boolean;
  onDismiss?: (id: string) => void;
}

export function Toast({ toast, placement = "region", preview, paused, onDismiss }: ToastProps) {
  const ref = useRef<HTMLLIElement>(null);
  const [busy, setBusy] = useState(false);
  const isBusy = busy || !!preview?.busy;
  const live = placement === "region";

  const close = useCallback(() => {
    if (!live) return;
    // A toast that holds focus hands it back to what had it before; otherwise focus is not touched.
    const hadFocus = ref.current?.contains(document.activeElement) ?? false;
    (onDismiss ?? dismissToast)(toast.id);
    if (hadFocus && toast.returnTo?.isConnected) toast.returnTo.focus();
  }, [live, onDismiss, toast.id, toast.returnTo]);

  // The timer: counts only while nothing holds it, and restarts its remainder after a pause.
  const remaining = useRef(toastDuration(toast));
  useEffect(() => {
    remaining.current = toastDuration(toast);
  }, [toast.id, toast.tone, toast.title, toast.detail, toast.action, toast.duration]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!live || paused || isBusy || !Number.isFinite(remaining.current)) return;
    const started = Date.now();
    const timer = window.setTimeout(close, remaining.current);
    return () => {
      window.clearTimeout(timer);
      remaining.current = Math.max(0, remaining.current - (Date.now() - started));
    };
  }, [live, paused, isBusy, close, toast.id, toast.tone, toast.title]);

  const act = async () => {
    if (!toast.action || isBusy) return;
    setBusy(true);
    try {
      await toast.action.run();
      setBusy(false);
      close();
    } catch (e) {
      setBusy(false);
      const failed = toast.action;
      replaceToast(toast.id, {
        tone: "error",
        title: `${failed.label} failed`,
        detail: toastErrorMessage(e),
        action: { label: "Retry", run: failed.run },
      });
    }
  };

  const stacked = !!toast.detail;
  return (
    <li
      ref={ref}
      className="toast"
      data-tone={toast.tone}
      data-layout={stacked ? "stacked" : "line"}
      data-toast={toast.id}
      data-busy={isBusy ? "" : undefined}
      onKeyDown={(e) => {
        if (e.key === "Escape" && !isBusy) {
          e.stopPropagation();
          close();
        }
      }}
    >
      <span className="toast-glyph">
        <Icon name={ICON[toast.tone]} size="md" weight="fill" />
      </span>
      <div className="toast-text">
        <p className="toast-title">{toast.title}</p>
        {toast.detail && <p className="toast-detail">{toast.detail}</p>}
      </div>
      {toast.action && (
        <div className="toast-action">
          <Button variant="ghost" size="sm" loading={isBusy} onClick={act} data-toast-action="">
            {toast.action.label}
          </Button>
        </div>
      )}
      <IconButton name="close" label="Dismiss" size="sm" className="toast-close" disabled={isBusy} onClick={close} data-toast-close="" />
    </li>
  );
}

// ── the region ────────────────────────────────────────────────────────────────

/** Announces each toast once: polite for results, assertive for errors. Both regions exist before any text. */
function useAnnouncer(list: ToastRecord[]) {
  const [polite, setPolite] = useState("");
  const [assertive, setAssertive] = useState("");
  const said = useRef(new Map<string, string>());
  useEffect(() => {
    for (const t of list) {
      const text = [t.title, t.detail].filter(Boolean).join(". ");
      if (said.current.get(t.id) === text) continue;
      said.current.set(t.id, text);
      if (t.tone === "error") setAssertive(text);
      else setPolite(text);
    }
    said.current.forEach((_, id) => {
      if (!list.some((t) => t.id === id)) said.current.delete(id);
    });
  }, [list]);
  return { polite, assertive };
}

export function Toaster() {
  const list = useSyncExternalStore(subscribe, snapshot, serverSnapshot);
  const { polite, assertive } = useAnnouncer(list);
  const [hover, setHover] = useState(false);
  const [focus, setFocus] = useState(false);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    const onVisibility = () => setHidden(document.visibilityState === "hidden");
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  return (
    <>
      <section
        className="toast-region"
        aria-label="Notifications"
        data-toaster=""
        onPointerEnter={() => setHover(true)}
        onPointerLeave={() => setHover(false)}
        onFocus={() => setFocus(true)}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocus(false);
        }}
      >
        <ol className="toast-list">
          {list.map((t) => (
            <Toast key={t.id} toast={t} paused={hover || focus || hidden} />
          ))}
        </ol>
      </section>
      <div className="sr-only" role="status" aria-live="polite" data-toast-announce="polite">
        {polite}
      </div>
      <div className="sr-only" role="alert" aria-live="assertive" data-toast-announce="assertive">
        {assertive}
      </div>
    </>
  );
}

/** A frame of toasts drawn in place, for the harness. */
export function ToastStack({ children }: { children: ReactNode }) {
  return <ol className="toast-list" data-placement="inline">{children}</ol>;
}
