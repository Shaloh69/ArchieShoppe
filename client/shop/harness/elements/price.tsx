"use client";

// Reference: design/references/shop/elements/price/
//
// The shop's prices on their own (Phase 5D): the three sizes, the buyer's tag with its fee line
// (as text in a card, as a toggletip that opens the breakdown, or none), the breakdown's rows
// (Apple summary items, ref-01), the seller's view of their own listing, loading, and a price in
// its tile (eBay, refs 02-03). Live cells read the real API: ?live=item&item=<id> (one item's tag,
// breakdown and seller view, "Check again" re-reads) and ?live=list (every listing browse serves).
import { useCallback, useEffect, useState, type ReactNode } from "react";

import { Button } from "@/components/button/button";
import { ItemPhoto } from "@/components/imagery/item-photo";
import {
  formatPeso,
  partsOf,
  Price,
  PriceBreakdown,
  PriceSkeleton,
  PriceTag,
  SellerPrice,
  type PriceParts,
} from "@/components/price/price";
import { configApi, itemsApi, type ApiItem } from "@/lib/api-client";

// Frozen, shaped like the API's numbers at 8 % (server/src/utils/money.ts).
const LAMP: PriceParts = { price: 750, serviceFee: 60, total: 810 }; // the local DB's "Desk Lamp with Clamp"
const CENTS: PriceParts = { price: 99, serviceFee: 7.92, total: 106.92 };
const MOST: PriceParts = { price: 100000, serviceFee: 8000, total: 108000 }; // the most a listing may ask
const NO_FEE: PriceParts = { price: 400, serviceFee: 0, total: 400 };

const FORMATS = [0, 0.5, 7.92, 106.92, 1234.5, 108000];

// ── live cells ────────────────────────────────────────────────────────────────

function LiveItem({ itemId }: { itemId: string }) {
  const [state, setState] = useState<{ item: ApiItem; feePct: number } | null>(null);
  const [reads, setReads] = useState(0);

  const read = useCallback(async () => {
    const [{ item }, { feePct }] = await Promise.all([itemsApi.getById(itemId), configApi.platformFee()]);
    setState({ item, feePct });
    setReads((n) => n + 1);
  }, [itemId]);

  useEffect(() => {
    read();
  }, [read]);

  const item = state?.item;
  const parts = item ? partsOf(item) : null;
  return (
    <section className="surface-raised rounded-card flex flex-col gap-sp-4 p-sp-5" data-live-item={item ? "ready" : "reading"} data-live-reads={reads}>
      {!item || !parts || !state ? (
        <PriceSkeleton size="lg" />
      ) : (
        <>
          <p className="type-body-sm text-paper-11">{item.title}</p>
          <PriceTag {...parts} size="lg" pct={state.feePct} seller={item.seller?.fullName} data-live-tag="" />
          <PriceBreakdown {...parts} pct={state.feePct} seller={item.seller?.fullName} className="type-body-sm max-w-sm" data-live-rows="" />
          <SellerPrice {...parts} size="sm" data-live-seller="" />
          <div>
            <Button size="sm" variant="outline" onClick={read} data-live-reread="">
              Check again
            </Button>
          </div>
        </>
      )}
    </section>
  );
}

function LiveList() {
  const [items, setItems] = useState<ApiItem[] | null>(null);
  useEffect(() => {
    itemsApi.browse({ limit: "100" }).then(({ items }) => setItems(items));
  }, []);
  return (
    <ul className="grid gap-sp-3 sm:grid-cols-2 lg:grid-cols-4" data-live-list={items ? String(items.length) : "reading"}>
      {items?.map((item) => (
        <li key={item.id} className="surface-raised rounded-card flex flex-col gap-sp-1 p-sp-4" data-live-entry={item.id}>
          <span className="type-body-sm line-clamp-1">{item.title}</span>
          <PriceTag {...partsOf(item)} fee="text" />
        </li>
      ))}
    </ul>
  );
}

// ── the harness ───────────────────────────────────────────────────────────────

function Section({ id, title, intro, children }: { id: string; title: string; intro?: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="mb-sp-8">
      <h2 id={id} className="type-title-2 mb-sp-2">
        {title}
      </h2>
      {intro && <p className="type-body-sm mb-sp-4 max-w-2xl text-paper-11">{intro}</p>}
      {children}
    </section>
  );
}

function Cell({ label, children, className = "", ...data }: { label: string; children: ReactNode; className?: string; [d: `data-${string}`]: string }) {
  return (
    <div className={`surface-raised rounded-card flex flex-col gap-sp-2 p-sp-4 ${className}`} {...data}>
      <span className="type-caption text-paper-11">{label}</span>
      {children}
    </div>
  );
}

export default function PriceHarness() {
  const [live, setLive] = useState<{ kind: string | null; item: string | null }>({ kind: null, item: null });
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    setLive({ kind: q.get("live"), item: q.get("item") });
  }, []);

  return (
    <main data-harness-ready className="surface-default min-h-screen px-sp-4 py-sp-8 text-paper-12">
      <header className="mb-sp-7 max-w-3xl">
        <p className="type-body-sm mb-sp-2 font-semibold uppercase tracking-wide text-paper-11">Shop elements</p>
        <h1 className="type-title-1 mb-sp-3">Prices</h1>
        <p className="type-body text-paper-11">
          One price, to the centavo: what you pay, with the service fee already in it and named under it. Tap the fee to
          see where every peso goes.
        </p>
      </header>

      {live.kind && (
        <section aria-labelledby="live" className="mb-sp-8">
          <h2 id="live" className="type-title-2 mb-sp-4">Live: the real API</h2>
          {live.kind === "item" && live.item && (
            <div className="max-w-2xl">
              <LiveItem itemId={live.item} />
            </div>
          )}
          {live.kind === "list" && <LiveList />}
        </section>
      )}

      <Section id="sizes" title="Sizes" intro="Figtree in tabular figures; the ₱ and the centavos at the figure's size.">
        <div className="grid gap-sp-3 md:grid-cols-3">
          <Cell label="sm: a row, a summary (16 / 600)" data-cell="sm">
            <Price amount={LAMP.total} size="sm" />
          </Cell>
          <Cell label="md: a card (19 / 700)" data-cell="md">
            <Price amount={LAMP.total} size="md" />
          </Cell>
          <Cell label="lg: the item page (21 / 24, 700)" data-cell="lg">
            <Price amount={LAMP.total} size="lg" />
          </Cell>
          <Cell label="muted, with a label: an order" data-cell="paid">
            <Price amount={LAMP.total} size="sm" label="Paid" tone="muted" />
          </Cell>
          <Cell label="the most a listing can cost" data-cell="most">
            <Price amount={MOST.total} size="lg" />
          </Cell>
          <Cell label="formatted" data-cell="formats">
            <ul className="type-body-sm flex flex-wrap gap-x-sp-4 gap-y-sp-1 tabular-nums">
              {FORMATS.map((n) => (
                <li key={n} data-format={String(n)}>
                  {formatPeso(n)}
                </li>
              ))}
            </ul>
          </Cell>
        </div>
      </Section>

      <Section id="tags" title="The buyer's price" intro="The total, then what it includes. In a card the line is text (the card is the link); on a page it opens the breakdown.">
        <div className="grid gap-sp-3 md:grid-cols-3">
          <Cell label="fee as text (a card)" data-cell="tag-text">
            <PriceTag {...LAMP} size="md" fee="text" />
          </Cell>
          <Cell label="fee as a toggletip (a page)" data-cell="tag-tip">
            <PriceTag {...LAMP} size="lg" pct={8} seller="Ivy T." data-rest="tip" />
          </Cell>
          <Cell label="no fee line" data-cell="tag-none">
            <PriceTag {...LAMP} size="md" fee="none" />
          </Cell>
          <Cell label="centavos" data-cell="tag-cents">
            <PriceTag {...CENTS} size="md" fee="text" />
          </Cell>
          <Cell label="the fee at 0 %" data-cell="tag-zero">
            <PriceTag {...NO_FEE} size="md" fee="text" />
          </Cell>
          <Cell label="the most a listing can cost" data-cell="tag-most">
            <PriceTag {...MOST} size="lg" fee="text" />
          </Cell>
        </div>
        <div className="mt-sp-3 grid gap-sp-3 md:grid-cols-2">
          <Cell label="the fee card, held open" className="min-h-[330px]" data-cell="tag-open">
            <PriceTag {...LAMP} size="lg" pct={8} seller="Ivy T." open />
          </Cell>
        </div>
      </Section>

      <Section id="rows" title="The breakdown" intro="Rows, label left and amount right, a rule, and the total named for what happens. The rows add up to the headline.">
        <div className="grid gap-sp-3 md:grid-cols-2 lg:grid-cols-4">
          <Cell label="before buying" data-cell="rows-buy">
            <PriceBreakdown {...LAMP} pct={8} seller="Ivy T." className="type-body-sm" />
          </Cell>
          <Cell label="centavos" data-cell="rows-cents">
            <PriceBreakdown {...CENTS} pct={8} className="type-body-sm" />
          </Cell>
          <Cell label="the fee at 0 %" data-cell="rows-zero">
            <PriceBreakdown {...NO_FEE} pct={0} className="type-body-sm" />
          </Cell>
          <Cell label="an order, paid" data-cell="rows-paid">
            <PriceBreakdown {...LAMP} payLabel="Paid" className="type-body-sm" />
          </Cell>
        </div>
      </Section>

      <Section id="seller" title="The seller's view" intro="On their own listing a seller sees what they get first, then what buyers pay.">
        <div className="grid gap-sp-3 md:grid-cols-2">
          <Cell label="a listing" data-cell="seller">
            <SellerPrice {...LAMP} />
          </Cell>
          <Cell label="the fee at 0 %" data-cell="seller-zero">
            <SellerPrice {...NO_FEE} />
          </Cell>
        </div>
      </Section>

      <Section id="loading" title="Loading" intro="The figure's own box with a still bar, so nothing moves when the price arrives.">
        <div className="grid gap-sp-3 md:grid-cols-3">
          {(["sm", "md", "lg"] as const).map((size) => (
            <Cell key={size} label={size} data-cell={`loading-${size}`}>
              <PriceSkeleton size={size} />
            </Cell>
          ))}
        </div>
      </Section>

      <Section id="tile" title="In its tile" intro="Under the title and its condition, a step larger than the title.">
        <div className="grid max-w-xl grid-cols-2 gap-sp-3" data-cell="tiles">
          <article className="flex flex-col gap-sp-2">
            <ItemPhoto src={null} title="Desk Lamp with Clamp" category="Electronics" ratio="item" />
            <div className="flex flex-col gap-sp-1">
              <h3 className="type-body line-clamp-2 font-medium">Desk Lamp with Clamp</h3>
              <span className="type-body-sm text-paper-11">Good</span>
              <PriceTag {...LAMP} size="md" fee="text" />
            </div>
          </article>
          <article className="flex flex-col gap-sp-2">
            <ItemPhoto src={null} title="Scientific Calculator fx-991ES" category="School Supplies" ratio="item" />
            <div className="flex flex-col gap-sp-1">
              <h3 className="type-body line-clamp-2 font-medium">Scientific Calculator fx-991ES</h3>
              <span className="type-body-sm text-paper-11">Like new</span>
              <PriceTag {...CENTS} size="md" fee="text" />
            </div>
          </article>
        </div>
      </Section>
    </main>
  );
}
