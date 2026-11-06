"use client";

// Reference: design/references/components/keypad/ (KioskBoard keyboard + material theme) and, for the code slots, the gated
// shop template design/references/elements/code-display/ (kiosk copy, per-app rule: docs/decisions/one-template-shop-kiosk-revamp.md).
//
// The on-screen keypad for a six-character pickup or drop-off code. Only the code alphabet (server/src/utils/codeGenerator.ts:
// uppercase without I and O, digits 2-9) in alphabetical blocks, faster to scan than QWERTY for a code read off a phone; the
// digits on their own row behind a divider; Backspace and Clear in a quieter tone so a wrong tap is less likely. A USB keyboard
// on the kiosk PC types too. Typed / rejected / accepted motion: design/references/motion/code-entry-feedback/ (keypad.css).

import { useEffect, useRef } from "react";

import "./keypad.css";

export const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const LETTER_ROWS = [CODE_ALPHABET.slice(0, 8), CODE_ALPHABET.slice(8, 16), CODE_ALPHABET.slice(16, 24)];
const DIGIT_ROW = CODE_ALPHABET.slice(24);

/** Keeps only characters a code can contain, upper-cased, at most `max` of them. */
export function cleanCode(raw: string, max = 6): string {
  return raw
    .toUpperCase()
    .split("")
    .filter((c) => CODE_ALPHABET.includes(c))
    .join("")
    .slice(0, max);
}

/** How long a rejected code stays on screen (its shake and red) before it clears (motion/code-entry-feedback). */
export const WRONG_CLEAR_MS = 900;

export type SlotsState = "typing" | "checking" | "wrong" | "accepted";

/** The code as six boxes: filled ones show their character, the next empty one is marked. */
export function CodeSlots({ value, length = 6, state = "typing", label = "Code" }: { value: string; length?: number; state?: SlotsState; label?: string }) {
  return (
    <div className="code-slots" data-code-slots={state} data-code-value={value} role="group" aria-label={`${label}: ${value.length} of ${length} characters`}>
      {Array.from({ length }, (_, i) => {
        const ch = value[i];
        const next = state === "typing" && i === value.length;
        return (
          // Keyed by fill so a slot remounts when it is filled and plays its typed pop (motion/code-entry-feedback).
          <span key={ch ? `f${i}` : `e${i}`} className="code-slot" style={{ ["--slot-i" as string]: i }} data-filled={ch ? "" : undefined} data-next={next ? "" : undefined} aria-hidden>
            {ch ?? ""}
          </span>
        );
      })}
      <span className="sr-only" aria-live="polite">
        {value.split("").join(" ")}
      </span>
    </div>
  );
}

export interface KeypadProps {
  value: string;
  onChange: (next: string) => void;
  maxLength?: number;
  disabled?: boolean;
  /** Called by Enter on a USB keyboard once the code is complete. */
  onSubmit?: () => void;
  /** Listen to the physical keyboard (one keypad per screen). */
  hardwareKeys?: boolean;
}

export function Keypad({ value, onChange, maxLength = 6, disabled = false, onSubmit, hardwareKeys = true }: KeypadProps) {
  const full = value.length >= maxLength;
  const type = (ch: string) => {
    if (disabled || full) return;
    onChange(value + ch);
  };
  const back = () => !disabled && onChange(value.slice(0, -1));
  const clear = () => !disabled && onChange("");

  // Fast typing (a USB keyboard, a scanner acting as one) sends keys faster than React re-renders: each key reads and writes
  // the latest value through this ref, never a value captured by an older render (measured 2026-11-06: "AB" arrived as "B").
  const latest = useRef(value);
  latest.current = value;
  const props = useRef({ disabled, maxLength, onChange, onSubmit });
  props.current = { disabled, maxLength, onChange, onSubmit };

  useEffect(() => {
    if (!hardwareKeys) return;
    const set = (next: string) => {
      latest.current = next;
      props.current.onChange(next);
    };
    const onKey = (e: KeyboardEvent) => {
      const { disabled: off, maxLength: max, onSubmit: submit } = props.current;
      if (off || e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      const now = latest.current;
      if (e.key === "Backspace") {
        e.preventDefault();
        set(now.slice(0, -1));
      } else if (e.key === "Escape") {
        set("");
      } else if (e.key === "Enter") {
        if (now.length >= max && submit) submit();
      } else if (e.key.length === 1) {
        const ch = e.key.toUpperCase();
        if (CODE_ALPHABET.includes(ch) && now.length < max) set(now + ch);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [hardwareKeys]);

  const key = (ch: string) => (
    <button key={ch} type="button" className="keypad-key" data-key={ch} disabled={disabled || full} onClick={() => type(ch)} aria-label={ch}>
      {ch}
    </button>
  );

  return (
    <div className="keypad" data-keypad={disabled ? "disabled" : full ? "full" : "open"}>
      <div className="keypad-block">
        {LETTER_ROWS.map((row) => (
          <div key={row} className="keypad-row">
            {row.split("").map(key)}
          </div>
        ))}
      </div>
      <div className="keypad-block keypad-digits">
        <div className="keypad-row">{DIGIT_ROW.split("").map(key)}</div>
      </div>
      <div className="keypad-actions">
        <button type="button" className="keypad-key keypad-quiet" data-keypad-clear="" disabled={disabled || value.length === 0} onClick={clear}>
          Clear
        </button>
        <button type="button" className="keypad-key keypad-quiet" data-keypad-backspace="" disabled={disabled || value.length === 0} onClick={back} aria-label="Delete the last character">
          <svg viewBox="0 0 24 24" width="40" height="40" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 5h11a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H9l-6-7 6-7Z" />
            <path d="m12 9 6 6m0-6-6 6" />
          </svg>
          <span>Delete</span>
        </button>
      </div>
    </div>
  );
}
