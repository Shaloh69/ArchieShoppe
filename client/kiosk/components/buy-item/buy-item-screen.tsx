"use client";

// Reference: design/references/pages/kiosk-buy-item-id/ (built from gated items: components/screen-header, theming/imagery's
// item frame, elements/price (the breakdown that adds up), elements/rating-stars (summary form), elements/status-pill, the
// shop's pages/shop-item-id order of facts), components/media-gallery (Phase 5E E11.3: every photo and the video, kiosk copy).
//
// /buy/item/[id]: one listing, for a signed-in buyer. The flow's header (Back to the list, Sign out), the photo large, then
// the facts in the order a buyer checks them: what it is and its condition, the price as rows that add up (the seller's
// price, the service fee, what you pay) beside the wallet before and after, where it is (the locker) and that it was
// photographed on drop-off, who sells it and how they are rated, what the seller wrote; one Buy button. Not for sale any
// more (sold, withdrawn): says so and goes back.

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { useAuth } from "@/contexts/auth-context";
import { useArrivalSignIn } from "@/components/buy-login/arrival-sign-in";
import { itemsApi, reviewsApi, type ApiItem } from "@/lib/api-client";
import { conditionLabel } from "@/lib/unithrift-mocks";
import { ScreenHeader } from "@/components/screen-header/screen-header";
import { MediaGallery, photosOfItem } from "@/components/media-gallery/media-gallery";
import { formatPeso } from "@/components/price/format";
import { Icon } from "@/components/icon/icon";
import { SHOP_STEPS } from "@/components/buy-login/buy-login-screen";

import "./buy-item.css";

type Load = { state: "loading" } | { state: "ready"; item: ApiItem } | { state: "gone" } | { state: "failed" };

const dateOf = (iso: string) => new Intl.DateTimeFormat("en-PH", { month: "long", day: "numeric", timeZone: "Asia/Manila" }).format(new Date(iso));

export function BuyItemScreen({ id }: { id: string }) {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [load, setLoad] = useState<Load>({ state: "loading" });
  const [rating, setRating] = useState<{ avg: number; total: number } | null>(null);
  const [attempt, setAttempt] = useState(0);

  // Signed out on arrival (a reload, an expired session): sign in first. Only on arrival: a session that ends while this
  // screen is shown was ended by a move elsewhere (Sign out, the idle guard), which goes to /welcome; redirecting here too
  // raced it and left the next person on a sign-in form (measured 2026-11-07, kiosk-idle-timeout.spec.ts).
  useArrivalSignIn(authLoading, !!user);

  useEffect(() => {
    if (!user) return;
    let alive = true;
    setLoad({ state: "loading" });
    itemsApi
      .getById(id)
      .then(({ item }) => alive && setLoad(item.status === "ACTIVE" ? { state: "ready", item } : { state: "gone" }))
      .catch((e: { status?: number }) => alive && setLoad(e.status === 404 ? { state: "gone" } : { state: "failed" }));
    return () => {
      alive = false;
    };
  }, [id, user, attempt]);

  const sellerId = load.state === "ready" ? load.item.sellerId : null;
  useEffect(() => {
    if (!sellerId) return;
    reviewsApi
      .forSeller(sellerId)
      .then((r) => setRating({ avg: r.avgRating, total: r.totalReviews }))
      .catch(() => setRating(null));
  }, [sellerId]);

  const header = (title: string) => (
    <ScreenHeader steps={SHOP_STEPS} current={1} title={title} onBack={() => router.push("/buy/browse")} backLabel="All items" onCancel={() => router.push("/welcome")} cancelLabel="Sign out" />
  );

  if (!user) return <div className="bi" data-buy-item="signed-out" aria-busy="true" />;

  if (load.state === "loading") {
    return (
      <div className="bi" data-buy-item="loading">
        {header("Loading…")}
        <div className="bi-bone bi-bone-photo" />
        <div className="bi-bone bi-bone-line" />
        <div className="bi-bone bi-bone-line" />
      </div>
    );
  }

  if (load.state === "gone" || load.state === "failed") {
    const gone = load.state === "gone";
    return (
      <div className="bi" data-buy-item={load.state}>
        {header(gone ? "Not for sale any more" : "Could not load this item")}
        <div className="bi-state">
          <Icon name={gone ? "locker" : "error"} size="xl" />
          <p className="type-body-lg text-paper-11">
            {gone ? "Someone bought it, or the seller took it back. Everything else is still in the list." : "UniThrift did not answer. Your wallet and orders are fine."}
          </p>
          <div className="bi-state-actions">
            {!gone && (
              <button type="button" className="bi-quiet type-body-lg" onClick={() => setAttempt((n) => n + 1)}>
                Try again
              </button>
            )}
            <button type="button" className="bi-buy type-title-4" onClick={() => router.push("/buy/browse")}>
              Back to all items
            </button>
          </div>
        </div>
      </div>
    );
  }

  const { item } = load;
  const price = Number(item.price);
  const fee = Number(item.serviceFee ?? 0);
  const total = Number(item.displayPrice ?? price);
  const balance = Number(user.walletBalance ?? 0);
  const after = balance - total;

  return (
    <div className="bi" data-buy-item="ready" data-item-id={item.id}>
      {header(item.title)}

      <div className="bi-top">
        <div className="bi-photo" data-bi-gallery="">
          <MediaGallery photos={photosOfItem(item)} videoUrl={item.videoUrl} title={item.title} category={item.category} ratio="thumb" />
        </div>
        <div className="bi-facts">
          <p className="bi-cond type-body-lg">
            <span className="bi-pill">{conditionLabel(item.condition)}</span>
            <span className="text-paper-11">{item.category}</span>
          </p>
          <dl className="bi-sum" data-bi-sum="">
            <div>
              <dt className="type-body text-paper-11">Seller&apos;s price</dt>
              <dd className="type-body">{formatPeso(price)}</dd>
            </div>
            <div>
              <dt className="type-body text-paper-11">Service fee</dt>
              <dd className="type-body">{fee > 0 ? formatPeso(fee) : "None"}</dd>
            </div>
            <div className="bi-sum-total">
              <dt className="type-title-4">You pay</dt>
              <dd className="type-title-2" data-bi-total={total.toFixed(2)}>
                {formatPeso(total)}
              </dd>
            </div>
          </dl>
          <p className="bi-wallet type-body" data-bi-after={after.toFixed(2)} data-fit={after >= 0 ? "yes" : "no"}>
            {after >= 0 ? (
              <>
                Wallet {formatPeso(balance)}, after this <strong>{formatPeso(after)}</strong>
              </>
            ) : (
              <>
                Your wallet has {formatPeso(balance)}: <strong>{formatPeso(-after)} short</strong>. Top up on the UniThrift website.
              </>
            )}
          </p>
        </div>
      </div>

      <ul className="bi-where">
        {item.slotId && (
          <li className="type-body-lg">
            <Icon name="locker" size="md" />
            <span>
              In locker <strong>{item.slotId}</strong>, here at this kiosk
            </span>
          </li>
        )}
        {item.verifiedOnPlacement && (
          <li className="type-body-lg" data-bi-photographed="">
            <Icon name="photographed" size="md" />
            <span>Photographed on drop-off{item.verifiedAt ? `, ${dateOf(item.verifiedAt)}` : ""}</span>
          </li>
        )}
        {item.seller && (
          <li className="type-body-lg" data-bi-seller="">
            <Icon name="person" size="md" />
            <span>
              Sold by <strong>{item.seller.fullName}</strong>
              {rating && (
                <span className="text-paper-11" data-bi-rating={rating.total ? rating.avg.toFixed(1) : "none"}>
                  {" · "}
                  {rating.total ? (
                    <>
                      <Icon name="star" size="xs" className="bi-star" /> {rating.avg.toFixed(1)} from {rating.total} {rating.total === 1 ? "review" : "reviews"}
                    </>
                  ) : (
                    "no reviews yet"
                  )}
                </span>
              )}
            </span>
          </li>
        )}
        {!!item.savedCount && (
          <li className="type-body-lg" data-bi-saved={item.savedCount}>
            <Icon name="saved" size="md" />
            <span>
              Saved by {item.savedCount} {item.savedCount === 1 ? "student" : "students"}
            </span>
          </li>
        )}
      </ul>

      {item.description && (
        <section className="bi-desc" aria-labelledby="bi-desc">
          <h2 id="bi-desc" className="type-title-4">
            From the seller
          </h2>
          <p className="type-body-lg">{item.description}</p>
        </section>
      )}

      <div className="bi-actions">
        <button type="button" className="bi-buy type-title-4" disabled={after < 0} data-bi-buy="" onClick={() => router.push(`/buy/confirm?itemId=${item.id}`)}>
          {after < 0 ? "Not enough in your wallet" : `Buy for ${formatPeso(total)}`}
        </button>
      </div>
    </div>
  );
}
