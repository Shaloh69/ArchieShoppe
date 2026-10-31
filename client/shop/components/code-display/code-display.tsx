"use client";

// Reference: design/references/shop/elements/code-display/
//
// The shop's locker codes (Phase 5D): the buyer's pickup code (an order's personalCode) and the
// seller's drop-off code (an item's sellerCode). A code you carry to the kiosk reads like a
// ticket: notches at a perforation, the code as the biggest thing on it, small-caps labels over
// short values (Apple boarding pass, ref-03); the code bold on its own line under a plain label
// (GOV.UK panel, ref-01); copying answers at the button that did it (Carbon snippet, ref-02); and
// the line under it says what the code does now, where and until when (Apple pickup, ref-04).
// A code is drawn only when the API sent it to this reader: the buyer's never reaches the seller
// (docs/decisions/personal-code-hidden-from-seller.md), the seller's never reaches anyone else.
import { useEffect, useRef, useState, type RefObject } from "react";

import { Button } from "@/components/button/button";
import { Icon } from "@/components/icon/icon";

import "./code-display.css";

/** server/src/utils/codeGenerator.ts: no 0/O, no 1/I, so the code needs no mono face. */
export const CODE_CHARSET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const CODE = new RegExp(`^[${CODE_CHARSET}]{6}$`);

export const isCode = (s: unknown): s is string => typeof s === "string" && CODE.test(s);

const DEADLINE = new Intl.DateTimeFormat("en-PH", {
  weekday: "short",
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
  timeZone: "Asia/Manila",
});

/** "Sun 2 Nov, 3:00 PM", campus time whatever the phone's zone is. */
export function formatDeadline(iso: string) {
  const p = Object.fromEntries(DEADLINE.formatToParts(new Date(iso)).map((x) => [x.type, x.value]));
  return `${p.weekday} ${p.day} ${p.month}, ${p.hour}:${p.minute} ${String(p.dayPeriod).toUpperCase()}`;
}

export type CodeSize = "md" | "lg";

export interface CodeCharsProps {
  code: string;
  size?: CodeSize;
  tone?: "default" | "muted";
  className?: string;
}

/** The six characters in two groups of three. The gap is spacing, so a selection copies "K7Q2MX". */
export function CodeChars({ code, size = "lg", tone = "default", className = "" }: CodeCharsProps) {
  return (
    <span className={`code-chars ${className}`} data-size={size} data-tone={tone} data-code-chars="">
      <span aria-hidden data-code-text="">
        <span className="code-group">{code.slice(0, 3)}</span>
        <span className="code-group">{code.slice(3)}</span>
      </span>
      {/* Heard one character at a time, never as a word. */}
      <span className="sr-only select-none">{code.split("").join(" ")}</span>
    </span>
  );
}

export interface CodeInlineProps {
  code: string;
  label?: string;
  tone?: "default" | "muted";
  className?: string;
}

/** A code in a row of a list ("Code K7Q 2MX"). */
export function CodeInline({ code, label = "Code", tone = "default", className = "" }: CodeInlineProps) {
  return (
    <span className={`code-inline ${className}`} data-tone={tone} data-code-inline="">
      <span className="code-inline-label">{label}</span>
      <CodeChars code={code} size="md" tone={tone} className="code-chars-inline" />
    </span>
  );
}

type CopyState = "idle" | "copied" | "failed";

export interface CopyCodeButtonProps {
  code: string;
  /** The element holding the characters: selected when the browser refuses the clipboard. */
  target?: RefObject<HTMLElement | null>;
  /** Held in a state (the harness). */
  show?: CopyState;
}

const COPIED_FOR = 2000;

/** "Copy code" → "Copied" for 2 s (Carbon, ref-02); refused → the code selected and a hint. */
export function CopyCodeButton({ code, target, show }: CopyCodeButtonProps) {
  const [state, setState] = useState<CopyState>("idle");
  const timer = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => () => clearTimeout(timer.current), []);
  const shown = show ?? state;

  const select = () => {
    const el = target?.current?.querySelector("[data-code-text]");
    const sel = window.getSelection();
    if (!el || !sel) return;
    const range = document.createRange();
    range.selectNodeContents(el);
    sel.removeAllRanges();
    sel.addRange(range);
  };

  const copy = async () => {
    clearTimeout(timer.current);
    try {
      if (!navigator.clipboard?.writeText) throw new Error("no clipboard");
      await navigator.clipboard.writeText(code);
      setState("copied");
      timer.current = setTimeout(() => setState("idle"), COPIED_FOR);
    } catch {
      select();
      setState("failed");
    }
  };

  // A phone has no Ctrl+C: there the selected code is long-pressed.
  const [touch, setTouch] = useState(false);
  useEffect(() => setTouch(!!window.matchMedia?.("(pointer: coarse)").matches), []);
  const hint = touch ? "Long-press the code to copy" : "Press Ctrl+C to copy";
  const label = shown === "copied" ? "Copied" : shown === "failed" ? hint : "Copy code";
  return (
    <>
      <Button
        size="sm"
        variant="outline"
        icon={shown === "copied" ? "success" : "copy"}
        onClick={copy}
        data-copy-state={shown}
        className="code-copy"
      >
        {label}
      </Button>
      <span role="status" className="sr-only" data-copy-status="">
        {shown === "copied" ? "Code copied" : shown === "failed" ? `Could not copy. The code is selected. ${hint}.` : ""}
      </span>
    </>
  );
}

export type CodeRole = "pickup" | "return" | "dropoff";
/** live: opens the locker now · waiting: not yet (a draft) · late: past its deadline, not yet settled · closed: no more. */
export type CodeState = "live" | "waiting" | "late" | "closed";

const LABEL: Record<CodeRole, string> = { pickup: "Pickup code", return: "Return code", dropoff: "Drop-off code" };

export interface CodeTicketProps {
  code: string;
  role: CodeRole;
  state?: CodeState;
  slotId?: string | null;
  /** The pickup deadline (an order's holdEndsAt). */
  until?: string | null;
  /** What the code does now, in words. */
  note: string;
  size?: CodeSize;
  /** Holds the copy button in a state (the harness). */
  copyState?: CopyState;
  className?: string;
  [data: `data-${string}`]: string | undefined;
}

export function CodeTicket({ code, role, state = "live", slotId, until, note, size = "lg", copyState, className = "", ...data }: CodeTicketProps) {
  const chars = useRef<HTMLDivElement>(null);
  const closed = state === "closed";
  const fields: { label: string; value: string; key: string }[] = [];
  if (slotId) fields.push({ key: "locker", label: "Locker", value: slotId });
  if (until && role === "pickup") fields.push({ key: "until", label: state === "late" ? "Pickup ended" : "Open until", value: formatDeadline(until) });

  return (
    <section
      className={`code-ticket ${className}`}
      data-role={role}
      data-state={state}
      data-size={size}
      aria-label={LABEL[role]}
      data-code-ticket={code}
      {...data}
    >
      <div className="code-ticket-top">
        <div ref={chars} className="code-ticket-code">
          <p className="code-ticket-label">
            {LABEL[role]}
            {closed && <span className="code-ticket-flag"> · no longer opens</span>}
          </p>
          <CodeChars code={code} size={size} tone={closed ? "muted" : "default"} />
        </div>
        {!closed && <CopyCodeButton code={code} target={chars} show={copyState} />}
      </div>
      <div className="code-ticket-bottom">
        {fields.length > 0 && (
          <dl className="code-ticket-fields">
            {fields.map((f) => (
              <div key={f.key} data-field={f.key}>
                <dt>{f.label}</dt>
                <dd>{f.value}</dd>
              </div>
            ))}
          </dl>
        )}
        <p className="code-ticket-note" data-note="">
          {state === "late" && <Icon name="warning" size="sm" className="code-ticket-note-icon" />}
          <span>{note}</span>
        </p>
      </div>
    </section>
  );
}

export function CodeTicketSkeleton({ size = "lg" }: { size?: CodeSize }) {
  return (
    <div className="code-ticket" data-size={size} data-skeleton="" aria-hidden>
      <div className="code-ticket-top">
        <div className="code-ticket-code">
          <span className="code-bar" style={{ width: 88, height: 12 }} />
          <span className="code-bar code-bar-chars" />
        </div>
      </div>
      <div className="code-ticket-bottom">
        <span className="code-bar" style={{ width: "60%", height: 14 }} />
      </div>
    </div>
  );
}

// ── from the API ──────────────────────────────────────────────────────────────

type TicketProps = Omit<CodeTicketProps, "size" | "copyState" | "className">;

/**
 * The buyer's ticket for an order: null when the response carries no code (the seller's view of
 * a sale, by design). The code opens the locker while HELD (the pickup) and REFUND_REQUESTED (the
 * return): orderService.verifyPersonalCode.
 */
export function orderTicket(
  order: { personalCode?: string | null; status: string; slotId?: string | null; holdEndsAt?: string | null },
  now: Date = new Date(),
): TicketProps | null {
  const code = order.personalCode;
  if (!isCode(code)) return null;
  const slot = order.slotId ?? "";
  switch (order.status) {
    case "HELD": {
      const late = !!order.holdEndsAt && new Date(order.holdEndsAt) <= now;
      const when = order.holdEndsAt ? formatDeadline(order.holdEndsAt) : "";
      return {
        code,
        role: "pickup",
        state: late ? "late" : "live",
        slotId: slot,
        until: order.holdEndsAt,
        note: late ? `The pickup time ended ${when}.` : `Opens locker ${slot} at the kiosk until ${when}.`,
      };
    }
    case "REFUND_REQUESTED":
      return { code, role: "return", slotId: slot, note: `Opens locker ${slot} at the kiosk so you can put the item back.` };
    case "COMPLETED":
      return { code, role: "pickup", state: "closed", note: "This sale is complete. The code no longer opens a locker." };
    case "REFUNDED":
    case "PARTIAL_REFUND":
      return { code, role: "return", state: "closed", note: "Refunded. The code no longer opens a locker." };
    default:
      return { code, role: "pickup", state: "closed", note: "Cancelled. The code no longer opens a locker." };
  }
}

/**
 * The seller's ticket for their own listing: null without a sellerCode (anyone else's view). The
 * code opens the item's locker only while it is ACTIVE: itemService.verifySellerCode.
 */
export function listingTicket(item: { sellerCode?: string | null; status: string; slotId?: string | null }): TicketProps | null {
  const code = item.sellerCode;
  if (!isCode(code)) return null;
  const slot = item.slotId ?? "";
  switch (item.status) {
    case "DRAFT":
      return { code, role: "dropoff", state: "waiting", slotId: slot, note: "Opens your locker once your listing is live." };
    case "ACTIVE":
      return { code, role: "dropoff", slotId: slot, note: `Opens locker ${slot} at the kiosk while your listing is live.` };
    case "PENDING":
      return { code, role: "dropoff", state: "closed", note: "Sold: the buyer picks it up next. The code no longer opens the locker." };
    case "SOLD":
      return { code, role: "dropoff", state: "closed", note: "Sold. The code no longer opens a locker." };
    default:
      return { code, role: "dropoff", state: "closed", note: "Removed. The code no longer opens a locker." };
  }
}
