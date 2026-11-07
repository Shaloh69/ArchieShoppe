// Ported unchanged from client/shop/components/tooltip/tooltip.tsx: the gated template item (owner 2026-11-04, one overall template;
// CLAUDE.md §1 rule 2a). Admin's NEW pages build on it; keep in step with the shop copy.
"use client";

// Reference: design/references/elements/tooltip/
//
// The plain tooltip (M3, refs 01-02): a one-line ink label naming an icon-only control, above it
// and centred. It only ever repeats the control's accessible name, so the bubble is aria-hidden;
// anything a person needs to know goes in a Toggletip. Hover shows it after 400 ms (at once
// within 600 ms of another closing), keyboard focus at once, a 500 ms long-press on touch. It
// stays while the pointer moves onto it (WCAG 1.4.13), and Escape hides it without moving focus.
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";

import { IconButton, type IconButtonProps } from "@/components/icon/icon";

import { followAnchor, placeBubble, type Side } from "./place";
import "./tooltip.css";

const SHOW_DELAY = 400;
const WARM = 600;
const HIDE_GRACE = 120;
const LONG_PRESS = 500;
const TOUCH_LINGER = 1500;
const GAP = 8;
const MARGIN = 8;

// One tooltip at a time, across the page.
let hideCurrent: (() => void) | null = null;
let lastHiddenAt = 0;

/** React 18's types predate the Popover API; the attribute passes through as is. */
export const popoverAttr = (mode: "auto" | "manual") => ({ popover: mode }) as object;

export interface TooltipProps {
  /** Exactly the control's accessible name ("Save", "Filter"). */
  content: string;
  side?: Side;
  /** Forced open (the harness); otherwise hover, focus and long-press drive it. */
  open?: boolean;
  /** One icon-only control. */
  children: ReactNode;
}

export function Tooltip({ content, side = "top", open, children }: TooltipProps) {
  const anchor = useRef<HTMLSpanElement>(null);
  const bubble = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const visible = open ?? shown;

  const hide = useCallback(() => {
    clearTimeout(timer.current);
    setShown((was) => {
      if (was) lastHiddenAt = Date.now();
      return false;
    });
    if (hideCurrent === hide) hideCurrent = null;
  }, []);

  const show = useCallback(() => {
    clearTimeout(timer.current);
    if (hideCurrent && hideCurrent !== hide) hideCurrent();
    hideCurrent = hide;
    setShown(true);
  }, [hide]);

  const later = (fn: () => void, ms: number) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(fn, ms);
  };

  // A disabled control gets no tooltip (its name is still read).
  const control = () => anchor.current?.firstElementChild as HTMLElement | null;
  const usable = () => {
    const c = control();
    return !!c && !c.matches(":disabled, [aria-disabled='true']");
  };

  useEffect(() => () => {
    clearTimeout(timer.current);
    if (hideCurrent === hide) hideCurrent = null;
  }, [hide]);

  // Show or hide the popover, then place it before the frame is painted.
  useLayoutEffect(() => {
    const b = bubble.current;
    const a = anchor.current;
    if (!b || !a) return;
    if (!visible) {
      if (b.matches(":popover-open")) b.hidePopover();
      return;
    }
    if (!b.matches(":popover-open")) b.showPopover();
    const update = () => placeBubble(control() ?? a, b, { side, gap: GAP, margin: MARGIN, flip: open === undefined });
    update();
    return followAnchor(a, b, update);
  }, [visible, side, content]);

  // Escape hides a showing tooltip and is used up, so a dialog or toggletip behind it stays open.
  useEffect(() => {
    if (!shown) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      e.stopPropagation();
      hide();
    };
    document.addEventListener("keydown", onKey, true);
    return () => document.removeEventListener("keydown", onKey, true);
  }, [shown, hide]);

  const isTouch = (e: PointerEvent) => e.pointerType === "touch";

  return (
    <span
      ref={anchor}
      className="tooltip-anchor"
      onPointerEnter={(e) => {
        if (isTouch(e) || open !== undefined || !usable()) return;
        if (shown) return clearTimeout(timer.current);
        later(show, Date.now() - lastHiddenAt < WARM ? 0 : SHOW_DELAY);
      }}
      onPointerLeave={(e) => {
        if (isTouch(e) || open !== undefined) return;
        later(hide, HIDE_GRACE);
      }}
      onPointerDown={(e) => {
        if (open !== undefined) return;
        if (isTouch(e)) {
          if (usable()) later(show, LONG_PRESS);
        } else hide();
      }}
      onPointerUp={(e) => {
        if (!isTouch(e) || open !== undefined) return;
        clearTimeout(timer.current);
        if (shown) later(hide, TOUCH_LINGER);
      }}
      onPointerCancel={(e) => {
        if (isTouch(e)) clearTimeout(timer.current);
      }}
      onFocus={(e) => {
        if (open === undefined && usable() && (e.target as Element).matches(":focus-visible")) show();
      }}
      onBlur={() => {
        if (open === undefined) hide();
      }}
    >
      {children}
      <span ref={bubble} {...popoverAttr("manual")} aria-hidden className="tooltip" data-tooltip="">
        {content}
      </span>
    </span>
  );
}

export interface TooltipIconButtonProps extends IconButtonProps {
  side?: Side;
  /** Forced open (the harness). */
  tooltipOpen?: boolean;
}

/** An icon-only button and its tooltip, named once. */
export function TooltipIconButton({ side, tooltipOpen, ...button }: TooltipIconButtonProps) {
  return (
    <Tooltip content={button.label} side={side} open={tooltipOpen}>
      <IconButton {...button} />
    </Tooltip>
  );
}
