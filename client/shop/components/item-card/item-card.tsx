"use client";

// Reference: design/references/components/item-card/
//
// The shop's product card. No box: the photo with rounded corners, a round paper heart at its top
// right, then the text column: the title in two lines at most, the condition and category muted,
// the buyer's price bold, one quiet attribute line (eBay's item tile, ref-01..03). The title is the
// link, stretched over the tile; hover underlines it (eBay, ref-04). Laid on its side for lists:
// photo left, text right (eBay's list view, ref-01; M3's horizontal card, ref-05). Styles in
// item-card.css.
//
// Save is the card's one other action: the heart toggles the real wishlist row, follows the API's
// answer, and says the result in a toast with Undo (components/toast).

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { Icon } from "@/components/icon/icon";
import { ItemPhoto, ItemPhotoFrame, type PhotoState } from "@/components/imagery/item-photo";
import { partsOf, PriceTag } from "@/components/price/price";
import { showToast, toastErrorMessage } from "@/components/toast/toast";
import { wishlistApi, type ApiItem } from "@/lib/api-client";

import "./item-card.css";
import "./save-motion.css";

export type CardItem = Pick<ApiItem, "id" | "title" | "category" | "condition" | "price" | "displayPrice" | "serviceFee" | "imageUrl" | "savedCount" | "isSaved">;

export const CONDITION_WORD: Record<string, string> = { NEW: "New", LIKE_NEW: "Like new", GOOD: "Good", FAIR: "Fair" };
export const conditionWord = (c: string) => CONDITION_WORD[c] ?? c.charAt(0) + c.slice(1).toLowerCase().replace(/_/g, " ");

const savedWord = (n: number) => (n === 1 ? "1 saved" : `${n} saved`);

// ── saving ────────────────────────────────────────────────────────────────────

export interface SaveState {
  saved: boolean;
  count: number;
  busy: boolean;
}

/**
 * The heart's state, from the API: pressing it toggles the row (POST /api/wishlist/:id) and the
 * state follows the answer; a "Saved" toast offers Undo (DELETE). A failure leaves the state as
 * it was and says so in an error toast with Retry.
 */
export function useSave(item: Pick<CardItem, "id" | "title" | "isSaved" | "savedCount">) {
  const [state, setState] = useState<SaveState>({ saved: !!item.isSaved, count: item.savedCount ?? 0, busy: false });
  useEffect(() => {
    setState({ saved: !!item.isSaved, count: item.savedCount ?? 0, busy: false });
  }, [item.id, item.isSaved, item.savedCount]);

  const settle = (saved: boolean) => setState((s) => ({ saved, busy: false, count: Math.max(0, s.count + (saved === s.saved ? 0 : saved ? 1 : -1)) }));

  const toggle = async () => {
    setState((s) => ({ ...s, busy: true }));
    try {
      const { saved } = await wishlistApi.toggle(item.id);
      settle(saved);
      if (saved) {
        showToast({
          tone: "success",
          title: "Saved",
          detail: item.title,
          action: {
            label: "Undo",
            run: async () => {
              await wishlistApi.remove(item.id);
              settle(false);
            },
          },
        });
      } else {
        showToast({ tone: "info", title: "Removed from Saved", detail: item.title });
      }
    } catch (e) {
      setState((s) => ({ ...s, busy: false }));
      showToast({ tone: "error", title: "Couldn't save", detail: toastErrorMessage(e), action: { label: "Retry", run: toggle } });
    }
  };

  return { state, toggle };
}

// ── the heart ─────────────────────────────────────────────────────────────────

export interface SaveButtonProps {
  title: string;
  state: SaveState;
  onToggle: () => void;
  /** Signed out: a link to sign in that comes back to `next`. */
  signInHref?: string;
}

export function SaveButton({ title, state, onToggle, signInHref }: SaveButtonProps) {
  // design/references/motion/wishlist-toggle/: the moment plays only when the saved state changes after the first draw
  // (the API answered), never when a saved card first draws; at rest the attribute is absent.
  const prev = useRef<boolean | null>(null);
  const [motion, setMotion] = useState<"on" | "off" | undefined>(undefined);
  useEffect(() => {
    if (prev.current !== null && prev.current !== state.saved) setMotion(state.saved ? "on" : "off");
    prev.current = state.saved;
  }, [state.saved]);
  if (signInHref) {
    return (
      <Link href={signInHref} className="item-card-save" aria-label={`Sign in to save ${title}`} data-card-save="signed-out">
        <Icon name="saved" size="sm" />
      </Link>
    );
  }
  return (
    <button
      type="button"
      className="item-card-save"
      aria-label={`Save ${title}`}
      aria-pressed={state.saved}
      disabled={state.busy}
      aria-busy={state.busy || undefined}
      onClick={onToggle}
      data-card-save={state.saved ? "saved" : "not-saved"}
      data-save-motion={motion}
    >
      <Icon name="saved" size="sm" selected={state.saved} />
      <span className="ws-dots" aria-hidden />
    </button>
  );
}

// ── the card ──────────────────────────────────────────────────────────────────

export type CardLayout = "tile" | "row";

export interface ItemCardProps {
  item: CardItem;
  layout?: CardLayout;
  /** Signed out: the heart links to sign in and back. */
  signInHref?: string;
  /** Harness frames: a fixed heart state and photo state instead of the live ones. */
  preview?: { save?: Partial<SaveState>; photo?: PhotoState };
  className?: string;
}

export function ItemCard({ item, layout = "tile", signInHref, preview, className = "" }: ItemCardProps) {
  const { state, toggle } = useSave(item);
  const shown: SaveState = { ...state, ...preview?.save };
  const parts = partsOf(item);
  const photo = { src: item.imageUrl ?? null, title: item.title, category: item.category, ratio: layout === "row" ? ("thumb" as const) : ("item" as const) };

  return (
    <article className={`item-card ${className}`} data-layout={layout} data-card={item.id}>
      <div className="item-card-photo">
        {preview?.photo ? <ItemPhotoFrame {...photo} state={preview.photo} /> : <ItemPhoto {...photo} />}
      </div>
      <div className="item-card-text">
        <h3 className="item-card-title">
          <Link href={`/item/${item.id}`} className="item-card-link" data-card-link="">
            {item.title}
          </Link>
        </h3>
        <p className="item-card-meta">
          {conditionWord(item.condition)} · {item.category}
        </p>
        <PriceTag {...parts} size="sm" fee="none" className="item-card-price" />
        <p className="item-card-attr">
          Locker pickup
          {shown.count > 0 && <span data-card-saved={shown.count}> · {savedWord(shown.count)}</span>}
        </p>
      </div>
      <SaveButton title={item.title} state={shown} onToggle={toggle} signInHref={signInHref} />
    </article>
  );
}

/** A card's shape while the list loads. */
export function ItemCardSkeleton({ layout = "tile" }: { layout?: CardLayout }) {
  return (
    <div className="item-card" data-layout={layout} data-card-skeleton="" aria-hidden>
      <div className={`item-card-photo item-card-bone ${layout === "row" ? "aspect-thumb rounded-control" : "aspect-item rounded-card"}`} />
      <div className="item-card-text">
        <span className="item-card-bone block h-4 w-11/12 rounded-tight" />
        <span className="item-card-bone mt-sp-2 block h-3 w-1/2 rounded-tight" />
        <span className="item-card-bone mt-sp-3 block h-5 w-1/3 rounded-tight" />
      </div>
    </div>
  );
}
