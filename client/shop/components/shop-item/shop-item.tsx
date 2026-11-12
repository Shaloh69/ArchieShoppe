"use client";

// Reference: design/references/pages/shop-item-id/ (reuses the shop-home pair, owner 2026-11-05) and the gated template items
// components/item-card, price, modal, review-card, rating, avatar, state-block, loading/skeletons, media-gallery (E11.3).
//
// Item detail: one story column instead of a photo + buy-box split: the photo, the title and price, the pickup plan with the
// buyer's real balance, what the item is, who sells it and what buyers say, more in the same category, and a buy bar that is
// always on screen. Buying is a confirm dialog that shows the price breakdown; the API's refusal is said inside it.

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { Avatar } from "@/components/avatar/avatar";
import { Button, ButtonLink } from "@/components/button/button";
import { Icon } from "@/components/icon/icon";
import { ItemCard, SaveButton, conditionWord, useSave } from "@/components/item-card/item-card";
import { MediaGallery, photosOfItem } from "@/components/media-gallery/media-gallery";
import { ConfirmDialog } from "@/components/modal/modal";
import { SiteNav } from "@/components/nav/nav";
import { PriceBreakdown, PriceTag, formatPeso, partsOf } from "@/components/price/price";
import { RatingSummary } from "@/components/rating/rating";
import { LiveReviews, LiveWriteReview } from "@/components/review-card/review-card";
import { DetailSkeleton } from "@/components/skeleton/skeleton";
import { StateBlock, reasonOf, variantOf } from "@/components/state-block/state-block";
import { showToast } from "@/components/toast/toast";
import { ReportProblem } from "@/components/report-problem/report-problem";
import { useAuth } from "@/contexts/auth-context";
import { chatApi, configApi, itemsApi, ordersApi, reviewsApi, type ApiItem } from "@/lib/api-client";

import "./shop-item.css";

type Load = { kind: "loading" } | { kind: "ready"; item: ApiItem } | { kind: "notfound" } | { kind: "failed"; error: unknown };

const dateOf = (iso: string) => new Date(iso).toLocaleDateString("en-PH", { year: "numeric", month: "short", day: "numeric", timeZone: "Asia/Manila" });

function useItem(id: string, enabled: boolean) {
  const [state, setState] = useState<Load>({ kind: "loading" });
  const load = useCallback(() => {
    setState({ kind: "loading" });
    itemsApi.getById(id).then(
      ({ item }) => setState(item.status === "ACTIVE" ? { kind: "ready", item } : { kind: "notfound" }),
      (error) => setState((error as { status?: number }).status === 404 ? { kind: "notfound" } : { kind: "failed", error }),
    );
  }, [id]);
  useEffect(() => {
    if (enabled) load();
  }, [enabled, load]);
  return { state, retry: load };
}

function Plan({ item, balance, signedIn }: { item: ApiItem; balance: number | null; signedIn: boolean }) {
  const total = partsOf(item).total;
  const left = balance === null ? null : balance - total;
  return (
    <section className="item-block" aria-labelledby="item-plan" data-item-plan="">
      <h2 id="item-plan" className="type-title-3">
        How you get it
      </h2>
      <ol className="item-plan">
        <li className="item-plan-step surface-raised">
          <span className="item-plan-n tnum">1</span>
          <span className="type-body font-semibold">Pay from your wallet</span>
          <span className="type-body-sm text-paper-11" data-plan-balance={signedIn && balance !== null ? left?.toFixed(2) : undefined}>
            {signedIn && balance !== null
              ? left !== null && left >= 0
                ? `You have ${formatPeso(balance)}; ${formatPeso(left)} left after.`
                : `You have ${formatPeso(balance)}; you need ${formatPeso(-(left ?? 0))} more.`
              : "Log in to see your balance."}
          </span>
        </li>
        <li className="item-plan-step surface-raised">
          <span className="item-plan-n tnum">2</span>
          <span className="type-body font-semibold">Get your pickup code</span>
          <span className="type-body-sm text-paper-11">Six characters, on your order the moment you pay.</span>
        </li>
        <li className="item-plan-step surface-raised">
          <span className="item-plan-n tnum">3</span>
          <span className="type-body font-semibold">Open {item.slotId ? `locker ${item.slotId}` : "the locker"}</span>
          <span className="type-body-sm text-paper-11">Type the code at the kiosk on campus. The door opens.</span>
        </li>
      </ol>
    </section>
  );
}

function MoreLike({ item }: { item: ApiItem }) {
  const { user } = useAuth();
  const [items, setItems] = useState<ApiItem[] | null>(null);
  useEffect(() => {
    let live = true;
    itemsApi.browse({ category: item.category, limit: "5" }).then(
      (r) => live && setItems(r.items.filter((i) => i.id !== item.id).slice(0, 4)),
      () => live && setItems([]),
    );
    return () => {
      live = false;
    };
  }, [item.id, item.category]);
  if (!items || items.length === 0) return null;
  return (
    <section className="item-block" aria-labelledby="item-more" data-item-more={items.length}>
      <div className="item-more-head">
        <h2 id="item-more" className="type-title-3">
          More in {item.category}
        </h2>
        <Link href={`/browse?category=${encodeURIComponent(item.category)}`} className="type-body-sm item-link">
          See all
        </Link>
      </div>
      <div className="item-more">
        {items.map((i) => (
          <ItemCard key={i.id} item={i} signInHref={user ? undefined : `/auth/login?next=${encodeURIComponent(`/item/${i.id}`)}`} />
        ))}
      </div>
    </section>
  );
}

export function ShopItem({ id }: { id: string }) {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const { state, retry } = useItem(id, !authLoading);
  const [feePct, setFeePct] = useState<number | undefined>();
  const [rating, setRating] = useState<{ avg: number; count: number } | null>(null);
  const [reviewable, setReviewable] = useState<string | null>(null);
  const [confirm, setConfirm] = useState(false);
  // Phase 5E E5: how many units, for a stocked listing (docs/decisions/locker-stock.md).
  const [qty, setQty] = useState(1);
  const item = state.kind === "ready" ? state.item : null;
  const left = item?.stock ?? null;

  useEffect(() => {
    configApi.platformFee().then((f) => setFeePct(f.feePct), () => {});
  }, []);
  useEffect(() => {
    if (!item?.seller?.id) return;
    let live = true;
    reviewsApi.bySeller(item.seller.id).then((r) => live && setRating({ avg: r.avgRating, count: r.totalReviews }), () => {});
    return () => {
      live = false;
    };
  }, [item?.seller?.id]);
  useEffect(() => {
    if (!user || !item) return;
    let live = true;
    ordersApi.myPurchases().then(
      (r) => live && setReviewable(r.orders.find((o) => o.item?.id === item.id && o.status === "COMPLETED" && !o.review)?.id ?? null),
      () => {},
    );
    return () => {
      live = false;
    };
  }, [user, item]);

  const balance = user ? Number(user.walletBalance) : null;
  const back = `/item/${id}`;

  return (
    <div className="item" data-item-ready={state.kind}>
      <SiteNav />
      <main className="item-main" id="main">
        <Link href="/browse" className="item-back type-body-sm">
          <Icon name="back" size="sm" /> Browse
        </Link>

        {state.kind === "loading" && <DetailSkeleton />}
        {state.kind === "notfound" && (
          <StateBlock variant="not-found" title="This item is not listed any more" action={{ label: "Browse items", href: "/browse" }} data-item-state="notfound">
            It may have been sold or taken down by its seller.
          </StateBlock>
        )}
        {state.kind === "failed" && (
          <StateBlock variant={variantOf(state.error)} title="The item did not load" reason={reasonOf(state.error)} action={{ label: "Try again", onClick: retry }} data-item-state="failed" />
        )}

        {item && <Detail item={item} user={user} balance={balance} feePct={feePct} rating={rating} reviewable={reviewable} back={back} onBuy={() => setConfirm(true)} />}

        {item && (
          <ConfirmDialog
            open={confirm}
            onClose={() => setConfirm(false)}
            title={`Buy ${item.title}?`}
            confirmLabel={`Pay ${formatPeso(partsOf(item).total * qty)}`}
            data-item-confirm=""
            onConfirm={async () => {
              const { order } = await ordersApi.create(item.id, left !== null ? qty : undefined);
              showToast({ tone: "success", title: "Order placed", detail: `Pickup code ${order.personalCode}${order.slotId ? ` for locker ${order.slotId}` : ""}` });
              router.push("/history");
            }}
          >
            {left !== null && left > 1 && (
              <div className="item-qty" data-item-qty={qty}>
                <span className="type-body-sm font-semibold">How many?</span>
                <div className="item-qty-step">
                  <Button size="sm" variant="outline" onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={qty <= 1} aria-label="One fewer" data-item-qty-less="">
                    −
                  </Button>
                  <span className="type-title-4 tnum" aria-live="polite" data-item-qty-value="">
                    {qty}
                  </span>
                  <Button size="sm" variant="outline" onClick={() => setQty((q) => Math.min(left, 99, q + 1))} disabled={qty >= Math.min(left, 99)} aria-label="One more" data-item-qty-more="">
                    +
                  </Button>
                </div>
                <span className="type-body-sm text-paper-11">
                  {left} in stock · {formatPeso(partsOf(item).total)} each
                </span>
              </div>
            )}
            <PriceBreakdown {...partsOf(item)} pct={feePct} seller={item.seller?.fullName} payLabel="You pay now" />
            {qty > 1 && (
              <p className="type-body-sm font-semibold mt-sp-2" data-item-qty-total="">
                {qty} × {formatPeso(partsOf(item).total)} = {formatPeso(partsOf(item).total * qty)}
              </p>
            )}
            <span className="block mt-sp-3">The amount leaves your wallet now and you get a pickup code. If the item is not what was listed, you can ask for a refund.</span>
          </ConfirmDialog>
        )}
      </main>
    </div>
  );
}

function Detail({
  item,
  user,
  balance,
  feePct,
  rating,
  reviewable,
  back,
  onBuy,
}: {
  item: ApiItem;
  user: ReturnType<typeof useAuth>["user"];
  balance: number | null;
  feePct?: number;
  rating: { avg: number; count: number } | null;
  reviewable: string | null;
  back: string;
  onBuy: () => void;
}) {
  const { state: save, toggle } = useSave(item);
  const parts = partsOf(item);
  const own = !!user && user.id === item.sellerId;
  const short = balance !== null && balance < parts.total;

  return (
    <>
      <article className="item-hero" data-item-id={item.id}>
        {/* Phase 5E E11.3: every photo and the optional video, in one gallery the buyer shuffles through. */}
        <div className="item-photo" data-item-gallery="">
          <MediaGallery photos={photosOfItem(item)} videoUrl={item.videoUrl} title={item.title} category={item.category} />
        </div>
        <div className="item-head">
          <p className="type-body-sm text-paper-11 item-kicker">
            {conditionWord(item.condition)} · {item.category}
          </p>
          <div className="item-title-row">
            <h1 className="type-title-1" data-item-title="">
              {item.title}
            </h1>
            <SaveButton title={item.title} state={save} onToggle={toggle} signInHref={user ? undefined : `/auth/login?next=${encodeURIComponent(back)}`} />
          </div>
          <PriceTag {...parts} size="lg" fee="tip" pct={feePct} seller={item.seller?.fullName} />
          {item.stock !== null && item.stock !== undefined && (
            <p className="type-body-sm font-semibold item-stock" data-item-stock={item.stock}>
              {item.stock > 0 ? `${item.stock} in stock` : "None left right now"}
            </p>
          )}
          {item.verifiedOnPlacement && (
            <p className="item-photographed type-body-sm" data-item-photographed="">
              <Icon name="photographed" size="sm" />
              <span>
                <strong>Photographed on drop-off.</strong> Our camera recorded this item when the seller placed it in the locker.
              </span>
            </p>
          )}
        </div>
      </article>

      <Plan item={item} balance={balance} signedIn={!!user} />

      <section className="item-block" aria-labelledby="item-about" data-item-about="">
        <h2 id="item-about" className="type-title-3">
          About this item
        </h2>
        {item.description && <p className="type-body item-desc">{item.description}</p>}
        <dl className="item-facts surface-raised">
          <div>
            <dt>Condition</dt>
            <dd>{conditionWord(item.condition)}</dd>
          </div>
          <div>
            <dt>Category</dt>
            <dd>{item.category}</dd>
          </div>
          <div>
            <dt>Locker</dt>
            <dd data-fact-locker="">{item.slotId ?? "Not assigned"}</dd>
          </div>
          <div>
            <dt>Listed</dt>
            <dd>{dateOf(item.createdAt)}</dd>
          </div>
          <div>
            <dt>Saved by</dt>
            <dd className="tnum">{save.count} {save.count === 1 ? "student" : "students"}</dd>
          </div>
        </dl>
      </section>

      {item.seller && (
        <section className="item-block" aria-labelledby="item-seller" data-item-seller="">
          <h2 id="item-seller" className="type-title-3">
            The seller
          </h2>
          <div className="item-seller surface-raised">
            <Avatar name={item.seller.fullName} src={item.seller.avatarUrl} size="lg" />
            <div className="item-seller-text">
              <span className="type-body font-semibold">{item.seller.fullName}</span>
              {rating ? <RatingSummary avg={rating.avg} count={rating.count} /> : <span className="type-body-sm text-paper-11">Loading reviews…</span>}
            </div>
            {!own && <MessageSeller itemId={item.id} signedIn={!!user} back={back} />}
          </div>
          {!own && user && (
            <div className="item-report" data-item-report="">
              <ReportProblem kind="listing" itemId={item.id} subject={item.title} label="Report this listing" />
              <ReportProblem kind="user" userId={item.seller.id} subject={item.seller.fullName} label="Report this seller" />
            </div>
          )}
          <LiveReviews sellerId={item.seller.id} />
          {reviewable && (
            <div className="item-review-write" data-item-review-write="">
              <h3 className="type-title-3">Rate this seller</h3>
              <LiveWriteReview orderId={reviewable} />
            </div>
          )}
        </section>
      )}

      <MoreLike item={item} />

      <div className="item-buybar" data-item-buybar="">
        <div className="item-buybar-inner">
          <div className="item-buybar-price">
            <span className="type-body-sm text-paper-11">You pay</span>
            <span className="type-title-3 tnum">{formatPeso(parts.total)}</span>
          </div>
          {!user ? (
            <ButtonLink href={`/auth/login?next=${encodeURIComponent(back)}`} size="lg" data-item-buy="login">
              Log in to buy
            </ButtonLink>
          ) : own ? (
            <Button size="lg" disabled data-item-buy="own">
              This is your listing
            </Button>
          ) : short ? (
            <ButtonLink href="/wallet" size="lg" variant="secondary" data-item-buy="topup">
              Top up your wallet
            </ButtonLink>
          ) : (
            <Button size="lg" onClick={onBuy} data-item-buy="buy">
              Buy now
            </Button>
          )}
        </div>
      </div>
    </>
  );
}

/**
 * Phase 5E E7.2 (components/chat-thread, pages/shop-messages): ask the seller about this listing. Opens (or reuses) the one
 * conversation per listing and buyer, then goes to it. Signed out, it leads to log in and back.
 */
function MessageSeller({ itemId, signedIn, back }: { itemId: string; signedIn: boolean; back: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  if (!signedIn) {
    return (
      <ButtonLink href={`/auth/login?next=${encodeURIComponent(back)}`} variant="secondary" size="sm" className="item-seller-message" data-item-message="signed-out">
        Message seller
      </ButtonLink>
    );
  }
  return (
    <Button
      variant="secondary"
      size="sm"
      loading={busy}
      className="item-seller-message"
      data-item-message=""
      onClick={async () => {
        setBusy(true);
        try {
          const { thread } = await chatApi.open(itemId);
          router.push(`/messages?thread=${thread.id}`);
        } catch (e) {
          showToast({ tone: "error", title: (e as Error).message || "The conversation could not be opened" });
          setBusy(false);
        }
      }}
    >
      Message seller
    </Button>
  );
}
