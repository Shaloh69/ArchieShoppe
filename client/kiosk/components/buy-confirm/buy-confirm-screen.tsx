"use client";

// Reference: design/references/pages/kiosk-buy-confirm/ (built from gated items: components/screen-header, components/receipt-summary's
// rows that add up, components/stepper's "Pay" step, elements/price, elements/button, components/order-timeline's "what happens next").
//
// /buy/confirm?itemId=: the last look before money moves. The flow's header (step 3 "Pay", Back to the item), the item in one
// row, the wallet as a ledger (before, minus this, after), what happens next in three lines (the pickup code, the locker opens
// only when you press Open locker, the 24-hour hold and refund), and one button that says what it does: "Pay ₱X". A purchase the API
// refuses says why and that nothing was taken.

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import { useAuth } from "@/contexts/auth-context";
import { useArrivalSignIn } from "@/components/buy-login/arrival-sign-in";
import { itemsApi, ordersApi, type ApiItem } from "@/lib/api-client";
import { conditionLabel } from "@/lib/unithrift-mocks";
import { notifySuccess } from "@/lib/unithrift-toast";
import { ScreenHeader } from "@/components/screen-header/screen-header";
import { ItemPhoto } from "@/components/imagery/item-photo";
import { formatPeso } from "@/components/price/format";
import { Icon } from "@/components/icon/icon";
import { SHOP_STEPS } from "@/components/buy-login/buy-login-screen";

import "./buy-confirm.css";

type Load = { state: "loading" } | { state: "ready"; item: ApiItem } | { state: "gone" } | { state: "failed" };

function Content() {
  const router = useRouter();
  const itemId = useSearchParams().get("itemId");
  const { user, loading: authLoading } = useAuth();
  const [load, setLoad] = useState<Load>({ state: "loading" });
  const [paying, setPaying] = useState(false);
  const [refusal, setRefusal] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useArrivalSignIn(authLoading, !!user);

  useEffect(() => {
    if (!user) return;
    if (!itemId) return setLoad({ state: "gone" });
    let alive = true;
    setLoad({ state: "loading" });
    itemsApi
      .getById(itemId)
      .then(({ item }) => alive && setLoad(item.status === "ACTIVE" ? { state: "ready", item } : { state: "gone" }))
      .catch((e: { status?: number }) => alive && setLoad(e.status === 404 ? { state: "gone" } : { state: "failed" }));
    return () => {
      alive = false;
    };
  }, [itemId, user, attempt]);

  const back = () => router.push(itemId ? `/buy/item/${itemId}` : "/buy/browse");
  const header = (title: string) => (
    <ScreenHeader steps={SHOP_STEPS} current={2} title={title} onBack={back} backLabel="Back" onCancel={() => router.push("/welcome")} cancelLabel="Sign out" />
  );

  if (!user) return <div className="bc" data-buy-confirm="signed-out" aria-busy="true" />;

  if (load.state === "loading") {
    return (
      <div className="bc" data-buy-confirm="loading">
        {header("Getting your order ready…")}
        <div className="bc-bone" />
        <div className="bc-bone bc-bone-tall" />
      </div>
    );
  }

  if (load.state === "gone" || load.state === "failed") {
    const gone = load.state === "gone";
    return (
      <div className="bc" data-buy-confirm={load.state}>
        {header(gone ? "This item is not available" : "Could not get your order ready")}
        <div className="bc-state">
          <Icon name={gone ? "locker" : "error"} size="xl" />
          <p className="type-body-lg">{gone ? "It was bought, or the seller took it back. Nothing was taken from your wallet." : "UniThrift did not answer. Nothing was taken from your wallet."}</p>
          <div className="bc-state-actions">
            {!gone && (
              <button type="button" className="bc-quiet type-body-lg" onClick={() => setAttempt((n) => n + 1)}>
                Try again
              </button>
            )}
            <button type="button" className="bc-pay type-title-4" onClick={() => router.push("/buy/browse")}>
              Back to all items
            </button>
          </div>
        </div>
      </div>
    );
  }

  const { item } = load;
  const total = Number(item.displayPrice ?? item.price);
  const balance = Number(user.walletBalance ?? 0);
  const after = balance - total;

  const pay = async () => {
    setPaying(true);
    setRefusal(null);
    try {
      const { order } = await ordersApi.create(item.id);
      notifySuccess({ title: "Payment done, order confirmed", description: `${formatPeso(total)} was taken from your wallet. Your item is in slot ${order.slotId}; keep pickup code ${order.personalCode}.` });
      const params = new URLSearchParams({ orderId: order.id, slot: order.slotId, code: order.personalCode, status: order.status, item: item.title, new: "1" });
      router.push(`/buy/success?${params.toString()}`);
    } catch (e) {
      setRefusal(`${(e as Error).message} Nothing was taken from your wallet.`);
      setPaying(false);
    }
  };

  return (
    <div className="bc" data-buy-confirm="ready" data-item-id={item.id}>
      {header("Check, then pay")}

      <div className="bc-item">
        <ItemPhoto src={item.imageUrl} title={item.title} category={item.category} ratio="thumb" loading="eager" className="bc-photo" />
        <div>
          <p className="type-title-3 bc-title">{item.title}</p>
          <p className="type-body-lg text-paper-11">
            {conditionLabel(item.condition)} · {item.category}
          </p>
          <p className="type-body-lg bc-locker" data-bc-locker={item.slotId ?? ""}>
            <Icon name="locker" size="md" />
            <span>
              Locker <strong>{item.slotId ?? "to be assigned"}</strong>
            </span>
          </p>
        </div>
      </div>

      <dl className="bc-ledger" data-bc-ledger="">
        <div>
          <dt className="type-body-lg text-paper-11">Your wallet now</dt>
          <dd className="type-body-lg">{formatPeso(balance)}</dd>
        </div>
        <div>
          <dt className="type-body-lg text-paper-11">This item (fee included)</dt>
          <dd className="type-body-lg" data-bc-total={total.toFixed(2)}>
            − {formatPeso(total)}
          </dd>
        </div>
        <div className="bc-ledger-after" data-fit={after >= 0 ? "yes" : "no"}>
          <dt className="type-title-4">Wallet after</dt>
          <dd className="type-title-2" data-bc-after={after.toFixed(2)}>
            {formatPeso(after)}
          </dd>
        </div>
      </dl>

      <ol className="bc-next" data-bc-next="">
        <li className="type-body-lg">
          <span className="bc-n">1</span>
          <span>You get a 6-character pickup code on the next screen.</span>
        </li>
        <li className="type-body-lg">
          <span className="bc-n">2</span>
          <span>
            Locker {item.slotId ?? ""} opens only when you press <strong>Open locker</strong>.
          </span>
        </li>
        <li className="type-body-lg">
          <span className="bc-n">3</span>
          <span>Payment is held up to 24 hours. Changed your mind? Return it unused for a refund.</span>
        </li>
      </ol>

      {refusal && (
        <p className="bc-refusal type-body-lg" role="alert" data-bc-refusal="">
          {refusal}
        </p>
      )}

      <div className="bc-actions">
        <button type="button" className="bc-pay type-title-4" disabled={paying || after < 0} data-bc-pay="" onClick={pay}>
          {paying ? "Paying…" : after < 0 ? "Not enough in your wallet" : `Pay ${formatPeso(total)}`}
        </button>
        <button type="button" className="bc-quiet type-body-lg" onClick={back}>
          Back to the item
        </button>
      </div>
    </div>
  );
}

export function BuyConfirmScreen() {
  return (
    <Suspense fallback={<div className="bc" data-buy-confirm="loading" aria-busy="true" />}>
      <Content />
    </Suspense>
  );
}
