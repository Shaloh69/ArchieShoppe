// Ported unchanged from client/shop/components/tooltip/place.ts: the gated template item (owner 2026-11-04, one overall template;
// CLAUDE.md §1 rule 2a). Admin's NEW pages build on it; keep in step with the shop copy.
// Reference: design/references/elements/tooltip/
//
// Where a tooltip or a toggletip goes (M3's dynamic placement, ref-04): the preferred side
// first, the other side when the bubble does not fit there and fits better there, then slid
// along so it never leaves the screen (clamped to the gutter), with the caret kept over the
// trigger's centre (Carbon, refs 05-06). Coordinates out are page coordinates: the bubble lives
// in the top layer, positioned absolute against the initial containing block, so it scrolls
// with the page and a full-page capture draws it where it belongs.

export type Side = "top" | "bottom";

export interface Placement {
  side: Side;
  /** Page coordinates of the bubble's top-left corner. */
  x: number;
  y: number;
  /** The caret's centre, from the bubble's left edge. */
  caretX: number;
}

export interface PlaceInput {
  /** The trigger, in viewport coordinates (getBoundingClientRect). */
  anchor: { top: number; bottom: number; left: number; width: number };
  bubble: { width: number; height: number };
  side: Side;
  /** Space between the trigger and the bubble. */
  gap: number;
  /** The nearest the bubble may come to a screen edge. */
  margin: number;
  /** The caret never comes closer than this to the bubble's corners. */
  caretInset?: number;
  /** false: keep `side` whatever the space (a bubble held open in the harness). */
  flip?: boolean;
  viewport: { width: number; height: number };
  scroll: { x: number; y: number };
}

const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), Math.max(lo, hi));

export function place({ anchor, bubble, side, gap, margin, caretInset = 0, flip = true, viewport, scroll }: PlaceInput): Placement {
  const above = anchor.top - gap - margin;
  const below = viewport.height - anchor.bottom - gap - margin;
  let s = side;
  // Only a trigger on screen flips: an off-screen one keeps its side (a capture of the whole
  // page, or a card held open further down, would otherwise flip against the visible window).
  const onScreen = anchor.bottom > 0 && anchor.top < viewport.height;
  if (!flip || !onScreen) s = side;
  else if (s === "top" && bubble.height > above && below > above) s = "bottom";
  else if (s === "bottom" && bubble.height > below && above > below) s = "top";

  const y = s === "top" ? anchor.top - gap - bubble.height : anchor.bottom + gap;
  const centre = anchor.left + anchor.width / 2;
  const x = clamp(centre - bubble.width / 2, margin, viewport.width - margin - bubble.width);

  return {
    side: s,
    x: Math.round(x + scroll.x),
    y: Math.round(y + scroll.y),
    caretX: Math.round(clamp(centre - x, caretInset, bubble.width - caretInset)),
  };
}

/** Measures `anchor` and `bubble` (already shown) and writes the placement onto the bubble. */
export function placeBubble(
  anchor: Element,
  bubble: HTMLElement,
  opts: { side: Side; gap: number; margin: number; caretInset?: number; flip?: boolean },
): Placement {
  const a = anchor.getBoundingClientRect();
  const root = document.documentElement;
  const p = place({
    anchor: a,
    bubble: { width: bubble.offsetWidth, height: bubble.offsetHeight },
    viewport: { width: root.clientWidth, height: window.innerHeight },
    scroll: { x: window.scrollX, y: window.scrollY },
    ...opts,
  });
  bubble.style.left = `${p.x}px`;
  bubble.style.top = `${p.y}px`;
  bubble.style.setProperty("--caret-x", `${p.caretX}px`);
  bubble.dataset.side = p.side;
  return p;
}

/** Re-places a shown bubble when the page resizes, anything scrolls, or either box changes size. */
export function followAnchor(anchor: Element, bubble: HTMLElement, update: () => void): () => void {
  const ro = new ResizeObserver(update);
  ro.observe(anchor);
  ro.observe(bubble);
  window.addEventListener("resize", update);
  window.addEventListener("scroll", update, true);
  return () => {
    ro.disconnect();
    window.removeEventListener("resize", update);
    window.removeEventListener("scroll", update, true);
  };
}
