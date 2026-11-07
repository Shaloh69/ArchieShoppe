// Ported unchanged from client/shop/components/tooltip/toggletip.tsx: the gated template item (owner 2026-11-04, one overall template;
// CLAUDE.md §1 rule 2a). Admin's NEW pages build on it; keep in step with the shop copy.
"use client";

// Reference: design/references/elements/tooltip/
//
// The toggletip (Carbon, refs 05-06, with M3's rich tooltip content, refs 01 and 03): an ⓘ, or a
// line of text, that opens a paper card on a click or a tap. The card has an optional title, two
// or three sentences and at most one link, and a caret pointing back at its trigger. It is a
// popover="auto" whose popovertarget is the trigger, so the browser does the toggling, Escape, a
// click elsewhere, one open at a time and focus going back to the trigger. It prefers below,
// flips above when it does not fit, and slides along the 16 px gutter (M3 placement, ref-04).
import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";

import { Icon } from "@/components/icon/icon";

import { followAnchor, placeBubble, type Side } from "./place";
import { popoverAttr } from "./tooltip";
import "./tooltip.css";

const GAP = 10;
const MARGIN = 16;
// The caret (a 12 px square turned 45°, 8.5 px either side of its centre) may reach into the card's
// 14 px corner: at a screen edge the ⓘ sits 12 px in from the card (16 px gutter + half of 24 px).
const CARET_INSET = 12;

export interface ToggletipProps {
  /** The ⓘ trigger's accessible name ("About the service fee"). Not used with a text trigger. */
  label?: string;
  title?: string;
  children: ReactNode;
  /** At most one link. */
  action?: { label: string; href: string };
  /** Visible text for the trigger ("incl. ₱16.00 service fee"); an ⓘ follows it. */
  trigger?: ReactNode;
  side?: Side;
  /** Forced open (the harness); otherwise the trigger opens it. */
  open?: boolean;
  className?: string;
  [data: `data-${string}`]: string | undefined;
}

export function Toggletip({ label, title, children, action, trigger, side = "bottom", open, className = "", ...data }: ToggletipProps) {
  const id = useId();
  const cardId = `toggletip-${id}`;
  const titleId = `${cardId}-title`;
  const button = useRef<HTMLButtonElement>(null);
  const card = useRef<HTMLSpanElement>(null);
  const [expanded, setExpanded] = useState(false);
  const forced = open !== undefined;

  // The trigger invokes the card natively; its state comes back through the toggle events.
  useEffect(() => {
    const b = button.current;
    const c = card.current;
    if (!b || !c || forced) return;
    b.setAttribute("popovertarget", cardId);
    const update = () => placeBubble(b, c, { side, gap: GAP, margin: MARGIN, caretInset: CARET_INSET });
    let unfollow: (() => void) | undefined;
    const before = (e: Event) => {
      // Shown before the next paint: place it in that frame, never at the UA's centred default.
      if ((e as ToggleEvent).newState === "open") requestAnimationFrame(update);
    };
    const toggle = (e: Event) => {
      const isOpen = (e as ToggleEvent).newState === "open";
      setExpanded(isOpen);
      unfollow?.();
      unfollow = isOpen ? followAnchor(b, c, update) : undefined;
      if (isOpen) update();
      // data-side marks a card placed for this opening; a closed one has none.
      else delete c.dataset.side;
    };
    c.addEventListener("beforetoggle", before);
    c.addEventListener("toggle", toggle);
    return () => {
      c.removeEventListener("beforetoggle", before);
      c.removeEventListener("toggle", toggle);
      b.removeAttribute("popovertarget");
      unfollow?.();
    };
  }, [cardId, side, forced]);

  // The harness's forced-open cards.
  useLayoutEffect(() => {
    const b = button.current;
    const c = card.current;
    if (!b || !c || !forced) return;
    if (!open) {
      if (c.matches(":popover-open")) c.hidePopover();
      return;
    }
    if (!c.matches(":popover-open")) c.showPopover();
    const update = () => placeBubble(b, c, { side, gap: GAP, margin: MARGIN, caretInset: CARET_INSET, flip: false });
    update();
    return followAnchor(b, c, update);
  }, [forced, open, side]);

  const isOpen = forced ? !!open : expanded;

  return (
    <span className={`toggletip-anchor ${className}`} {...data}>
      <button
        ref={button}
        type="button"
        className="toggletip-trigger"
        data-variant={trigger ? "text" : "icon"}
        data-open={isOpen ? "" : undefined}
        aria-label={trigger ? undefined : label}
        aria-expanded={isOpen}
        aria-controls={cardId}
      >
        {trigger && <span className="toggletip-text">{trigger}</span>}
        <span className="toggletip-icon" aria-hidden>
          <Icon name="info" size="sm" weight={isOpen ? "fill" : "regular"} />
        </span>
      </button>
      {/* Spans shown as blocks: a toggletip may sit inside a sentence (a price line in a <p>). */}
      <span
        ref={card}
        id={cardId}
        {...popoverAttr(forced ? "manual" : "auto")}
        className="toggletip"
        role={title ? "group" : undefined}
        aria-labelledby={title ? titleId : undefined}
        data-toggletip=""
      >
        <span className="toggletip-caret" aria-hidden />
        {title && (
          <span id={titleId} className="toggletip-title">
            {title}
          </span>
        )}
        <span className="toggletip-body">{children}</span>
        {action && (
          <a className="toggletip-action" href={action.href}>
            {action.label}
          </a>
        )}
      </span>
    </span>
  );
}
