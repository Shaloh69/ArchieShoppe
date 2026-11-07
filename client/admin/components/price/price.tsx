// Ported unchanged from client/shop/components/price/price.tsx: the gated template item (owner 2026-11-04, one overall template;
// CLAUDE.md §1 rule 2a). Admin's NEW pages build on it; keep in step with the shop copy.
"use client";

// Reference: design/references/elements/price/
//
// The shop's prices (Phase 5D). One bold figure with its centavos in tabular figures (eBay price
// variants, ref-02), under a tile's title a step larger than it (eBay tile anatomy, ref-03), with
// a muted line saying what it includes; and the breakdown as rows that add up to the total, the
// total named for what happens (Apple Pay summary items, ref-01). Every number comes from the API
// (`price`, `serviceFee`, `displayPrice`: server/src/utils/money.ts, whole centavos), never
// recomputed here: the total shown is the total charged.
import type { ReactNode } from "react";

import { Toggletip } from "@/components/tooltip/toggletip";

import "./price.css";

const PESO = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** "₱1,234.50": always the centavos, so a ₱106.92 charge never reads "₱107". */
export const formatPeso = (n: number) => PESO.format(n);

export type PriceSize = "sm" | "md" | "lg";

export interface PriceProps {
  amount: number;
  size?: PriceSize;
  tone?: "default" | "muted";
  /** A word before the figure, e.g. "Paid". */
  label?: string;
  className?: string;
  [data: `data-${string}`]: string | undefined;
}

export function Price({ amount, size = "sm", tone = "default", label, className = "", ...data }: PriceProps) {
  return (
    <span className={`price ${className}`} data-size={size} data-tone={tone} data-amount={amount.toFixed(2)} {...data}>
      {label && <span className="price-label">{label} </span>}
      {formatPeso(amount)}
    </span>
  );
}

/** The three numbers the API serves for an item, as numbers. */
export interface PriceParts {
  /** What the seller listed (the API's `price`, a decimal string). */
  price: number;
  serviceFee: number;
  /** price + serviceFee, to the centavo (the API's `displayPrice`). */
  total: number;
}

/** An `ApiItem`'s price fields as numbers; an item served without a fee is its own price. */
export function partsOf(item: { price: string | number; serviceFee?: number; displayPrice?: number }): PriceParts {
  const price = Number(item.price);
  return { price, serviceFee: item.serviceFee ?? 0, total: item.displayPrice ?? price };
}

export interface PriceBreakdownProps extends PriceParts {
  /** The fee rate in percent, when known ("Service fee, 8 %"). */
  pct?: number;
  /** Who the item price goes to ("Item price, to Ivy T."). */
  seller?: string;
  /** The total's name: what happens with it. */
  payLabel?: string;
  /** The sentence under the rows (inside the fee card); off on a checkout summary. */
  explain?: boolean;
  className?: string;
  [data: `data-${string}`]: string | undefined;
}

/** What a price is made of: the rows, a rule and the total (Apple summary items, ref-01). */
export function PriceBreakdown({ price, serviceFee, total, pct, seller, payLabel = "You pay", explain = false, className = "", ...data }: PriceBreakdownProps) {
  return (
    <span className={`block ${className}`} {...data}>
      <span className="price-rows text-paper-11" data-price-breakdown="">
        <span className="price-row" data-row="price">
          <span>{seller ? `Item price, to ${seller}` : "Item price"}</span>
          <span>{formatPeso(price)}</span>
        </span>
        <span className="price-row" data-row="fee">
          <span>{pct !== undefined ? `Service fee, ${pct} %` : "Service fee"}</span>
          <span>{formatPeso(serviceFee)}</span>
        </span>
        <span className="price-row" data-row="total">
          <span>{payLabel}</span>
          <span>{formatPeso(total)}</span>
        </span>
      </span>
      {explain && (
        <span className="mt-sp-3 block">
          The seller is paid the item price when the sale completes. The fee goes to UniThrift, which runs the lockers
          and the kiosk.
        </span>
      )}
    </span>
  );
}

export interface PriceTagProps extends PriceParts {
  size?: PriceSize;
  /** The fee line: a toggletip that opens the breakdown, plain text (inside a link: a card), or none. */
  fee?: "tip" | "text" | "none";
  pct?: number;
  seller?: string;
  /** Holds the fee card open (the harness). */
  open?: boolean;
  className?: string;
  [data: `data-${string}`]: string | undefined;
}

/** The buyer's price: the total, then what it includes (eBay base unit price, ref-02). */
export function PriceTag({ price, serviceFee, total, size = "md", fee = "tip", pct, seller, open, className = "", ...data }: PriceTagProps) {
  const line: ReactNode = serviceFee > 0 ? `incl. ${formatPeso(serviceFee)} service fee` : "No service fee";
  return (
    <span className={`price-tag ${className}`} data-price-tag="" {...data}>
      <Price amount={total} size={size} data-price-total="" />
      {fee === "text" && (
        <span className="price-fee" data-price-fee="">
          {line}
        </span>
      )}
      {fee === "tip" && (
        <span className="price-fee" data-price-fee="">
          <Toggletip trigger={line} title="What's in this price" open={open}>
            <PriceBreakdown price={price} serviceFee={serviceFee} total={total} pct={pct} seller={seller} explain />
          </Toggletip>
        </span>
      )}
    </span>
  );
}

export interface SellerPriceProps extends PriceParts {
  size?: PriceSize;
  className?: string;
  [data: `data-${string}`]: string | undefined;
}

/** The seller's own listing: what they get, then what buyers pay. */
export function SellerPrice({ price, serviceFee, total, size = "md", className = "", ...data }: SellerPriceProps) {
  return (
    <span className={`price-tag ${className}`} data-seller-price="" {...data}>
      <Price amount={price} size={size} label="You get" data-price-yours="" />
      <span className="price-fee" data-price-buyers="">
        {serviceFee > 0
          ? `Buyers pay ${formatPeso(total)} with the ${formatPeso(serviceFee)} service fee`
          : `Buyers pay ${formatPeso(total)}, no service fee`}
      </span>
    </span>
  );
}

const SKELETON: Record<PriceSize, string> = { sm: "h-[18px] w-[72px]", md: "h-[20px] w-[96px]", lg: "h-[24px] w-[128px]" };
const SKELETON_BOX: Record<PriceSize, string> = { sm: "h-[24px]", md: "h-[24px] md:h-[25px]", lg: "h-[26px] md:h-[30px]" };

/** Loading: the figure's box with a still bar in it, and one for the fee line. */
export function PriceSkeleton({ size = "md", fee = true, className = "" }: { size?: PriceSize; fee?: boolean; className?: string }) {
  return (
    <span className={`price-tag ${className}`} aria-busy="true" aria-label="Loading price" role="status" data-price-skeleton={size}>
      <span className={`flex items-center ${SKELETON_BOX[size]}`}>
        <span className={`price-skeleton ${SKELETON[size]}`} />
      </span>
      {fee && (
        <span className="flex h-[20px] items-center">
          <span className="price-skeleton h-[12px] w-[140px]" />
        </span>
      )}
    </span>
  );
}
