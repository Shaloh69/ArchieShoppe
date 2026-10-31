"use client";

// Reference: design/references/shop/elements/tooltip/
//
// The shop's tooltips and toggletips on their own (Phase 5D): icon-only buttons with their ink
// labels (M3 plain, refs 01-02), held open above, below, wrapping and slid in from both edges;
// the ⓘ and text triggers (Carbon, refs 05-06); paper cards with a title, text and a link, the fee
// breakdown, text only above its trigger, and slid against both edges with the caret still on its
// trigger (M3 rich and placement, refs 01, 03, 04). "Try it" holds live ones for the works spec.
// Live cells read the real API: ?live=fee&item=<id> (the price, the fee and what the seller gets)
// and ?live=save&item=<id> (a signed-in buyer saving an item).
import { useCallback, useEffect, useState, type ReactNode } from "react";

import { Avatar } from "@/components/avatar/avatar";
import { Button } from "@/components/button/button";
import { Toggletip } from "@/components/tooltip/toggletip";
import { Tooltip, TooltipIconButton } from "@/components/tooltip/tooltip";
import { configApi, itemsApi, silentRefresh, wishlistApi, type ApiItem } from "@/lib/api-client";

const PESO = new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP" });
const peso = (n: number) => PESO.format(n);

// Frozen, shaped like the local DB's "Desk Lamp with Clamp" (₱750 at 8 %).
const LAMP = { price: 750, fee: 60, pct: 8, total: 810, seller: "Ivy T." };

/** What a price is made of: the seller's price, the fee and the total, then where each goes. */
function FeeBreakdown({ price, fee, pct, total, seller }: typeof LAMP) {
  const row = "flex items-baseline justify-between gap-sp-3 tabular-nums";
  return (
    <>
      <span className="mb-sp-3 flex flex-col gap-sp-1 text-paper-12">
        <span className={row} data-fee-row="price">
          <span>Item price, to {seller}</span>
          <span>{peso(price)}</span>
        </span>
        <span className={row} data-fee-row="fee">
          <span>Service fee, {pct} %</span>
          <span>{peso(fee)}</span>
        </span>
        <span className={`${row} mt-sp-1 border-t border-paper-6 pt-sp-2 font-semibold`} data-fee-row="total">
          <span>You pay</span>
          <span>{peso(total)}</span>
        </span>
      </span>
      <span className="block">
        The seller is paid the item price when the sale completes. The fee goes to UniThrift, which runs the lockers
        and the kiosk.
      </span>
    </>
  );
}

// ── live cells ────────────────────────────────────────────────────────────────

function useSignedIn() {
  const [state, setState] = useState<"signing-in" | "signed-out" | "ready">("signing-in");
  useEffect(() => {
    silentRefresh().then((ok) => setState(ok ? "ready" : "signed-out"));
  }, []);
  return state;
}

function LiveFee({ itemId }: { itemId: string }) {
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
  return (
    <section className="surface-raised rounded-card flex flex-col gap-sp-3 p-sp-5" data-live-fee={item ? "ready" : "reading"} data-live-reads={reads}>
      {item && state && (
        <>
          <p className="type-body-sm text-paper-11">{item.title}</p>
          <p className="type-title-2 tabular-nums" data-live-total="">
            {peso(item.displayPrice ?? Number(item.price))}
          </p>
          <p className="type-body-sm">
            <Toggletip trigger={`incl. ${peso(item.serviceFee ?? 0)} service fee`} title="What's in this price" data-live-tip="">
              <FeeBreakdown
                price={Number(item.price)}
                fee={item.serviceFee ?? 0}
                pct={state.feePct}
                total={item.displayPrice ?? Number(item.price)}
                seller={item.seller?.fullName ?? "the seller"}
              />
            </Toggletip>
          </p>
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

function LiveSave({ itemId }: { itemId: string }) {
  const auth = useSignedIn();
  const [saved, setSaved] = useState<boolean | null>(null);
  const [posts, setPosts] = useState(0);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (auth !== "ready") return;
    itemsApi.getById(itemId).then(({ item }) => setSaved(!!item.isSaved));
  }, [auth, itemId]);

  const flip = async () => {
    setBusy(true);
    setPosts((n) => n + 1);
    try {
      const res = saved ? await wishlistApi.remove(itemId) : await wishlistApi.toggle(itemId);
      setSaved(res.saved);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section
      className="surface-raised rounded-card flex items-center gap-sp-3 p-sp-5"
      data-live-save={auth === "ready" && saved !== null ? "ready" : auth}
      data-live-posts={posts}
    >
      {saved !== null && (
        <>
          <TooltipIconButton
            name="saved"
            label={saved ? "Remove from saved" : "Save"}
            pressed={saved}
            disabled={busy}
            onClick={flip}
            data-live-button=""
          />
          <span className="type-body-sm text-paper-11" data-live-saved={saved ? "yes" : "no"}>
            {saved ? "Saved" : "Not saved"}
          </span>
        </>
      )}
    </section>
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

/** A box that keeps room for its held-open bubble, so no two overlap and none covers a control. */
function Stage({ label, room, children, ...data }: { label: string; room: string; children: ReactNode; [d: `data-${string}`]: string }) {
  return (
    <div className="surface-raised rounded-card flex flex-col gap-sp-2 p-sp-4" {...data}>
      <span className="type-caption text-paper-11">{label}</span>
      <div className={`flex flex-col gap-sp-2 ${room}`}>{children}</div>
    </div>
  );
}

const HOLD = "Pick it up at the kiosk within 24 hours of buying. After that the sale completes and the seller is paid.";
const PHOTO = "The locker's camera took this photo when the seller put the item in. Compare it with the item when you pick it up.";

export default function TooltipHarness() {
  const [live, setLive] = useState<{ kind: string | null; item: string | null }>({ kind: null, item: null });
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    setLive({ kind: q.get("live"), item: q.get("item") });
  }, []);

  return (
    <main data-harness-ready className="surface-default min-h-screen px-sp-4 py-sp-8 text-paper-12">
      <header className="mb-sp-7 max-w-3xl">
        <p className="type-body-sm mb-sp-2 font-semibold uppercase tracking-wide text-paper-11">Shop elements</p>
        <h1 className="type-title-1 mb-sp-3">Tooltips and toggletips</h1>
        <p className="type-body text-paper-11">
          A tooltip only names a button that has no words. Anything worth knowing opens with a tap on an ⓘ, stays until
          you close it, and points back at what it explains.
        </p>
      </header>

      {live.kind && live.item && (
        <section aria-labelledby="live" className="mb-sp-8 max-w-2xl">
          <h2 id="live" className="type-title-2 mb-sp-4">Live: the real API</h2>
          {live.kind === "fee" && <LiveFee itemId={live.item} />}
          {live.kind === "save" && <LiveSave itemId={live.item} />}
        </section>
      )}

      <Section id="try" title="Try it" intro="Hover or Tab to a button for its name. Tap an ⓘ to read more; Escape, a tap elsewhere or the ⓘ again closes it.">
        <div className="surface-raised rounded-card flex flex-col gap-sp-5 p-sp-5">
          <div className="flex flex-wrap items-center gap-sp-1" data-cell="toolbar">
            <TooltipIconButton name="saved" label="Save" data-rest="save" />
            <TooltipIconButton name="filter" label="Filter" />
            <TooltipIconButton name="sort" label="Sort" />
            <TooltipIconButton name="notifications" label="Notifications" />
            <TooltipIconButton name="close" label="Close" />
            <TooltipIconButton name="saved" label="Save" disabled data-disabled-save="" />
            <Tooltip content="Your account">
              <button
                type="button"
                aria-label="Your account"
                className="inline-flex size-11 items-center justify-center rounded-pill outline-none hover:bg-paper-3 focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-paper-12 active:bg-paper-4"
              >
                <Avatar name="Shem Joshua M. Dumpor" size="sm" self />
              </button>
            </Tooltip>
          </div>
          <p className="type-body-sm flex flex-wrap items-center gap-x-sp-4 gap-y-sp-3" data-cell="toggletips">
            <span className="inline-flex items-center gap-sp-1">
              Service fee
              <Toggletip label="About the service fee" title="What's in this price" data-try="fee">
                <FeeBreakdown {...LAMP} />
              </Toggletip>
            </span>
            <span className="inline-flex items-center gap-sp-1">
              Held for you
              <Toggletip label="About the 24-hour hold" data-try="hold">
                {HOLD}
              </Toggletip>
            </span>
            <Toggletip
              trigger="Photographed on drop-off"
              title="Photographed on drop-off"
              action={{ label: "How lockers work", href: "#how-lockers-work" }}
              data-try="photo"
            >
              {PHOTO}
            </Toggletip>
          </p>
        </div>
        <div className="mt-sp-3 flex items-center justify-between" data-cell="edges">
          <TooltipIconButton name="filter" label="Filter" data-edge="tooltip-left" />
          <Toggletip label="About the 24-hour hold, at the left" data-edge="tip-left">
            {HOLD}
          </Toggletip>
          <Toggletip label="About the 24-hour hold, at the right" data-edge="tip-right">
            {HOLD}
          </Toggletip>
          <TooltipIconButton name="sort" label="Sort" data-edge="tooltip-right" />
        </div>
      </Section>

      <Section id="tooltips" title="Tooltips, held open" intro="Ink, one line, 8 px off the button: above, below when asked or when there is no room, slid in at the screen's edges.">
        <div className="grid gap-sp-3 md:grid-cols-3">
          <Stage label="above (the default)" room="pt-sp-8" data-stage="above">
            <div className="flex justify-center">
              <TooltipIconButton name="saved" label="Save" tooltipOpen />
            </div>
          </Stage>
          <Stage label="below" room="pb-sp-8" data-stage="below">
            <div className="flex justify-center">
              <TooltipIconButton name="notifications" label="Notifications" side="bottom" tooltipOpen />
            </div>
          </Stage>
          <Stage label="a long name wraps at 240 px" room="pt-[64px]" data-stage="long">
            <div className="flex justify-center pt-sp-2">
              <TooltipIconButton name="close" label="Remove Desk Lamp with Clamp from saved" tooltipOpen />
            </div>
          </Stage>
        </div>
        <div className="mt-sp-3 flex items-end justify-between pt-sp-8" data-stage="edges">
          <TooltipIconButton name="filter" label="Filter" tooltipOpen />
          <TooltipIconButton name="sort" label="Sort by newest" tooltipOpen />
        </div>
      </Section>

      <Section id="triggers" title="Toggletip triggers" intro="An ⓘ in a 24 px circle with a 44 px target, or a dotted-underlined line of text. Open: ink.">
        <div className="surface-raised rounded-card flex flex-wrap items-center gap-sp-6 p-sp-5">
          <span className="type-body-sm inline-flex items-center gap-sp-1">
            Service fee <Toggletip label="About the service fee" data-rest="info">{HOLD}</Toggletip>
          </span>
          <span className="type-body-sm">
            <Toggletip trigger="incl. ₱60.00 service fee" title="What's in this price" data-rest="text">
              <FeeBreakdown {...LAMP} />
            </Toggletip>
          </span>
        </div>
      </Section>

      <Section id="cards" title="Toggletips, held open" intro="A paper card with a caret on its trigger: a title, two or three sentences, at most one link.">
        <div className="grid gap-sp-3 md:grid-cols-2">
          <Stage label="title, text and a link" room="min-h-[230px]" data-stage="photo">
            <p className="type-body-sm">
              <Toggletip
                trigger="Photographed on drop-off"
                title="Photographed on drop-off"
                action={{ label: "How lockers work", href: "#how-lockers-work" }}
                open
              >
                {PHOTO}
              </Toggletip>
            </p>
          </Stage>
          <Stage label="the price, broken down" room="min-h-[300px]" data-stage="fee">
            <p className="type-title-2 tabular-nums">{peso(LAMP.total)}</p>
            <p className="type-body-sm">
              <Toggletip trigger={`incl. ${peso(LAMP.fee)} service fee`} title="What's in this price" open>
                <FeeBreakdown {...LAMP} />
              </Toggletip>
            </p>
          </Stage>
          <Stage label="text only, above its ⓘ" room="min-h-[150px] justify-end" data-stage="hold">
            <span className="type-body-sm inline-flex items-center gap-sp-1">
              Held for you
              <Toggletip label="About the 24-hour hold" side="top" open>
                {HOLD}
              </Toggletip>
            </span>
          </Stage>
        </div>
        {/* One per row: two cards held open side by side would cover each other on a phone. */}
        <div className="mt-sp-3 flex min-h-[200px] items-start justify-start" data-stage="card-left">
          <Toggletip label="About the 24-hour hold, at the left edge" open>
            {HOLD}
          </Toggletip>
        </div>
        <div className="flex min-h-[200px] items-start justify-end" data-stage="card-right">
          <Toggletip label="About the 24-hour hold, at the right edge" open>
            {HOLD}
          </Toggletip>
        </div>
      </Section>
    </main>
  );
}
