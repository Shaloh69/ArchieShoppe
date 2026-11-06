"use client";

// Reference: design/references/pages/kiosk-buy-success/ (built from gated items: motion/success-celebration, components/locker-unlock,
// components/screen-header's finished step, elements/button, theming/*).
//
// /buy/success?orderId&slot&code&status&item&new: the paid order, after Pay or after the pickup code was typed at /buy. The URL
// carries everything (the code path never signs in, so there is no order fetch to make). Three beats: the confirmation (the
// celebration, then the code as six large boxes with the item and its locker), the locker (LockerUnlock: nothing opens until
// Open locker is pressed), then Goodbye after 15 s. A REFUND_REQUESTED order is a return: the same locker, "put it back", then
// Continue to photo.

import { Suspense, useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import { ordersApi } from "@/lib/api-client";
import { useOpenLocker } from "@/hooks/use-open-locker";
import { ScreenHeader } from "@/components/screen-header/screen-header";
import { SuccessCelebration } from "@/components/success-celebration/success-celebration";
import { LockerUnlock } from "@/components/locker-unlock/locker-unlock";
import { Icon } from "@/components/icon/icon";
import { SHOP_STEPS } from "@/components/buy-login/buy-login-screen";

import "./buy-success.css";

const RETURN_DELAY_S = 15;
const GOODBYE_AT_S = 3;

function Content() {
  const router = useRouter();
  const q = useSearchParams();
  const orderId = q.get("orderId") ?? "";
  const slotId = q.get("slot") ?? "";
  const code = q.get("code") ?? "";
  const itemTitle = q.get("item");
  const justBought = q.get("new") === "1";
  const isReturn = q.get("status") === "REFUND_REQUESTED";
  const [secondsLeft, setSecondsLeft] = useState(RETURN_DELAY_S);
  const [asked, setAsked] = useState(false);

  // Nothing opens until the buyer presses Open locker; each press re-checks the pickup code with open: true, which never changes
  // the order. A false answer means the board did not respond (the unreachable state).
  const sendOpen = useCallback(async () => (await ordersApi.verifyPersonalCode(code, true)).unlocked, [code]);
  const locker = useOpenLocker(sendOpen);

  const opened = locker.opens > 0;
  const done = opened && locker.state === "ready" && !isReturn;
  useEffect(() => {
    if (!done) return setSecondsLeft(RETURN_DELAY_S);
    const id = window.setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          window.clearInterval(id);
          router.replace("/welcome");
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [done, router]);

  const header = (title: string, current: number) => (
    <ScreenHeader steps={SHOP_STEPS} current={current} title={title} onCancel={() => router.replace("/welcome")} cancelLabel="Leave" />
  );

  if (!orderId || !code) {
    return (
      <div className="bs" data-buy-success="unavailable">
        {header("We could not find this order", 3)}
        <div className="bs-state">
          <Icon name="error" size="xl" />
          <p className="type-body-lg">The order details did not arrive. Your item and your payment are safe: ask an attendant, or look under My Purchases on the website.</p>
          <button type="button" className="bs-primary type-title-4" onClick={() => router.replace("/welcome")}>
            Back to the start
          </button>
        </div>
      </div>
    );
  }

  const heading = isReturn ? "Ready for your return" : justBought ? "Payment done, order confirmed" : "Your pickup is ready";
  const line = isReturn ? "Put the item back in the same locker." : "Your item is waiting in its locker. Keep the code below.";

  return (
    <div className="bs" data-buy-success={isReturn ? "return" : done ? "done" : opened ? "opened" : "ready"} data-slot={slotId} data-seconds-left={secondsLeft}>
      {header(isReturn ? "Return it" : opened ? "Enjoy your find" : "Open your locker", opened ? 4 : 3)}

      {done && secondsLeft <= GOODBYE_AT_S ? (
        <SuccessCelebration title="" goodbye />
      ) : (
        <SuccessCelebration title={opened && !isReturn ? "Item taken. Enjoy it." : heading} line={opened && !isReturn ? "Close the door behind you." : line} />
      )}

      <section className="bs-order" data-bs-order="">
        <div className="bs-order-top">
          {itemTitle && <p className="type-title-3 bs-item">{itemTitle}</p>}
          <p className="type-body-lg bs-slot">
            <Icon name="locker" size="md" />
            <span>
              Locker <strong data-bs-slot="">{slotId || "to be assigned"}</strong>
            </span>
          </p>
        </div>
        <p className="type-caption bs-label">Pickup code</p>
        <div className="bs-code" data-bs-code={code} role="img" aria-label={`Pickup code ${code}`} data-testid="pickup-code">
          {code.split("").map((ch, i) => (
            <span key={i} className="bs-char type-display">
              {ch}
            </span>
          ))}
        </div>
        <p className="type-body-lg text-paper-11">Keep it. The same code opens this locker again if you return the item for a refund.</p>
      </section>

      {slotId && <LockerUnlock slotId={slotId} locker={locker} whatToDo={isReturn ? "Put the item back inside" : "Take your item"} onHelp={() => setAsked(true)} />}
      {asked && (
        <p className="bs-asked type-body-lg" role="status" data-bs-asked="">
          Please ask an attendant to open locker {slotId}. Show them your pickup code.
        </p>
      )}

      <div className="bs-actions">
        {isReturn && opened && (
          <button
            type="button"
            className="bs-primary type-title-4"
            data-bs-photo=""
            onClick={() => router.push(`/return?orderId=${orderId}&slot=${slotId}&code=${code}&unlocked=true`)}
          >
            Continue to photo
          </button>
        )}
        {done ? (
          <button type="button" className="bs-quiet type-body-lg" data-bs-leave="" onClick={() => router.replace("/welcome")}>
            Done: back to the start ({secondsLeft} s)
          </button>
        ) : (
          !isReturn && (
            <button type="button" className="bs-quiet type-body-lg" data-bs-leave="" onClick={() => router.replace("/welcome")}>
              Leave without opening
            </button>
          )
        )}
      </div>
    </div>
  );
}

export function BuySuccessScreen() {
  return (
    <Suspense fallback={<div className="bs" data-buy-success="loading" aria-busy="true" />}>
      <Content />
    </Suspense>
  );
}
