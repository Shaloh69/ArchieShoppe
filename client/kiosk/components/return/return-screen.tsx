"use client";

// Reference: design/references/pages/kiosk-return/ (built from gated items: components/screen-header, components/keypad with
// motion/code-entry-feedback via components/code-entry, components/locker-unlock with motion/unlock-countdown,
// components/camera-capture with motion/capture-countdown, motion/success-celebration, theming/imagery's item photo).
//
// /return: bringing a bought item back for its refund. Four beats on one route, top to bottom each time (the flow's header names
// them): 1 the pickup code (the check only looks, open: false; a code with no refund request says how to ask for one), 2 the item
// and what comes back to the wallet (the refund's own amount and policy from the API), then the locker (nothing opens until Open
// locker is pressed), 3 the return photo (the locker camera when the browser has none), 4 done: the refund now waits for an admin,
// said as the three steps it goes through. The end calls POST /api/orders/kiosk-return, so the system knows the item is back even
// without a photo (docs/decisions/kiosk-return-process.md).
//
// Deep link from /buy/success (a return opened there): ?orderId&slot&code&unlocked=true starts at the photo.

import NextLink from "next/link";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import { ordersApi, type ApiKioskRefund } from "@/lib/api-client";
import { useOpenLocker } from "@/hooks/use-open-locker";
import { CodeEntry, type CodeFound } from "@/components/code-entry/code-entry";
import { ScreenHeader } from "@/components/screen-header/screen-header";
import { LockerUnlock } from "@/components/locker-unlock/locker-unlock";
import { CameraCapture } from "@/components/camera-capture/camera-capture";
import { SuccessCelebration } from "@/components/success-celebration/success-celebration";
import { ItemPhoto } from "@/components/imagery/item-photo";
import { Icon } from "@/components/icon/icon";
import { formatPeso } from "@/components/price/format";

import "./return.css";

export const RETURN_FLOW_STEPS = ["Your code", "Put it back", "Photo"];
const HOME_AFTER_S = 20;

type Stage = "code" | "unlock" | "photo" | "done";

interface Found {
  code: string;
  slotId: string;
  itemTitle: string;
  imageUrl?: string | null;
  category?: string | null;
  refund?: ApiKioskRefund;
}

/** The API's refusals and a code with nothing to return, said the way a person at the kiosk can act on them. */
export function returnRefusal(e: unknown): string {
  const status = (e as { status?: number }).status;
  if (status === 404) return "That code does not match an order. Check the 6 characters under My Purchases in UniThrift.";
  if (status === 400) return "Type all 6 characters of the code.";
  if (status === undefined || status >= 500) return "Could not reach UniThrift just now. Try again.";
  return (e as Error).message || "That code did not work.";
}

export const NOT_A_RETURN =
  "This order has no refund request yet. In UniThrift, open My Purchases, press Request refund, then come back with this code.";

/** "₱200.00 back to your wallet" plus the policy in words. */
export function refundWords(refund?: ApiKioskRefund): { amount: string; policy: string } | null {
  if (!refund) return null;
  const amount = formatPeso(Number(refund.buyerRefundAmount));
  const policy =
    refund.policy === "FULL"
      ? "Full refund: you asked within 12 hours of buying."
      : refund.policy === "PARTIAL"
        ? "75% refund: you asked between 12 and 24 hours after buying."
        : "Past the 24-hour refund window.";
  return { amount, policy };
}

function Content() {
  const router = useRouter();
  const q = useSearchParams();
  const deepCode = q.get("code") ?? "";
  const deepSlot = q.get("slot") ?? "";
  const deepUnlocked = q.get("unlocked") === "true" && Boolean(deepCode && deepSlot);

  const [stage, setStage] = useState<Stage>(deepUnlocked ? "photo" : "code");
  const [found, setFound] = useState<Found | null>(
    deepUnlocked ? { code: deepCode, slotId: deepSlot, itemTitle: q.get("item") ?? "Your item" } : null,
  );
  const [photo, setPhoto] = useState<boolean | null>(null);
  const [saved, setSaved] = useState<"saving" | "saved" | "unsaved">("saving");
  const [refundAfter, setRefundAfter] = useState<ApiKioskRefund | undefined>(undefined);
  const [asked, setAsked] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(HOME_AFTER_S);
  const leave = useCallback(() => router.replace("/welcome"), [router]);

  // The deep link carries no refund details: look them up (the check only looks, it never opens).
  const looked = useRef(false);
  useEffect(() => {
    if (!deepUnlocked || looked.current) return;
    looked.current = true;
    ordersApi
      .verifyPersonalCode(deepCode, false)
      .then((r) =>
        setFound((f) => ({
          ...(f as Found),
          itemTitle: r.order.item?.title ?? (f as Found).itemTitle,
          imageUrl: r.order.item?.imageUrl,
          refund: r.refund,
        })),
      )
      .catch(() => {});
  }, [deepCode, deepUnlocked]);

  const sendOpen = useCallback(async () => (found ? (await ordersApi.verifyPersonalCode(found.code, true)).unlocked : false), [found]);
  const locker = useOpenLocker(sendOpen);

  // Done: tell the API the item is back (idempotent; a return photo already did it), then home after HOME_AFTER_S.
  useEffect(() => {
    if (stage !== "done" || !found) return;
    let live = true;
    ordersApi
      .kioskReturn(found.code)
      .then((r) => {
        if (!live) return;
        setRefundAfter(r.refund);
        setSaved("saved");
      })
      .catch(() => live && setSaved("unsaved"));
    return () => {
      live = false;
    };
  }, [stage, found]);

  useEffect(() => {
    if (stage !== "done" || saved === "saving") return;
    const id = window.setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          window.clearInterval(id);
          leave();
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [stage, saved, leave]);

  const check = async (code: string): Promise<CodeFound> => {
    let res;
    try {
      res = await ordersApi.verifyPersonalCode(code, false);
    } catch (e) {
      throw new Error(returnRefusal(e));
    }
    if (res.order.status !== "REFUND_REQUESTED") throw new Error(NOT_A_RETURN);
    const next: Found = {
      code: res.order.personalCode || code,
      slotId: res.order.slotId,
      itemTitle: res.order.item?.title ?? "Your item",
      imageUrl: res.order.item?.imageUrl,
      category: res.order.item?.category,
      refund: res.refund,
    };
    const words = refundWords(res.refund);
    return {
      title: `${next.itemTitle} goes back in locker ${next.slotId}`,
      detail: words ? `${words.amount} comes back to your wallet once an admin checks it.` : "Next, go to the locker and press Open.",
      next: () => {
        setFound(next);
        setStage("unlock");
      },
    };
  };

  if (stage === "code" || !found) {
    return (
      <CodeEntry
        steps={RETURN_FLOW_STEPS}
        title="Type your pickup code"
        description="The same code that opened the locker when you picked the item up. It is under My Purchases."
        hint="6 letters and numbers. There is no I or O in a code."
        checkLabel="Check code"
        onCheck={check}
        onCancel={leave}
        footer={
          <NextLink href="/help" className="ce-link type-body-lg">
            <Icon name="help" size="sm" />
            How do refunds work? Help
          </NextLink>
        }
      />
    );
  }

  const words = refundWords(refundAfter ?? found.refund);
  const itemCard = (
    <section className="rt-item" data-rt-item="">
      <div className="rt-photo">
        <ItemPhoto src={found.imageUrl} title={found.itemTitle} category={found.category} ratio="thumb" loading="eager" />
      </div>
      <div className="rt-item-text">
        <p className="type-title-3 rt-title">{found.itemTitle}</p>
        <p className="type-body-lg rt-slot">
          <Icon name="locker" size="md" />
          <span>
            Back in locker <strong data-rt-slot="">{found.slotId}</strong>
          </span>
        </p>
        {words && (
          <p className="rt-amount" data-rt-amount={words.amount}>
            <span className="type-title-2">{words.amount}</span>
            <span className="type-body text-paper-11">back to your wallet. {words.policy}</span>
          </p>
        )}
      </div>
    </section>
  );

  if (stage === "unlock") {
    const opened = locker.opens > 0;
    return (
      <div className="rt" data-return="unlock" data-slot={found.slotId}>
        <ScreenHeader steps={RETURN_FLOW_STEPS} current={1} title="Put the item back" onCancel={leave} />
        {itemCard}
        <LockerUnlock slotId={found.slotId} locker={locker} whatToDo="Put the item back inside" onHelp={() => setAsked(true)} />
        {asked && (
          <p className="rt-asked type-body-lg" role="status" data-rt-asked="">
            Please ask an attendant to open locker {found.slotId}. Show them your pickup code.
          </p>
        )}
        <div className="rt-actions">
          <button type="button" className="rt-primary type-title-4" data-rt-photo="" disabled={!opened} onClick={() => setStage("photo")}>
            {opened ? "It is inside: take the photo" : "Open the locker first"}
          </button>
        </div>
      </div>
    );
  }

  if (stage === "photo") {
    return (
      <div className="rt" data-return="photo" data-slot={found.slotId}>
        <ScreenHeader
          steps={RETURN_FLOW_STEPS}
          current={2}
          title="Photograph the return"
          description="An admin compares it with the photo taken when it was dropped off."
          onCancel={leave}
        />
        <CameraCapture
          slotId={found.slotId}
          code={found.code}
          captureType="RETURN"
          onDone={({ skipped }) => {
            setPhoto(!skipped);
            setStage("done");
          }}
        />
      </div>
    );
  }

  const waiting = saved === "saving";
  return (
    <div className="rt" data-return={waiting ? "saving" : saved === "saved" ? "done" : "unsaved"} data-seconds-left={secondsLeft}>
      <ScreenHeader steps={RETURN_FLOW_STEPS} current={3} title="Return received" onCancel={leave} cancelLabel="Leave" />
      <SuccessCelebration
        title={saved === "unsaved" ? "Item back in the locker" : "Thanks, your return is in"}
        line={saved === "unsaved" ? "We could not save it just now: please tell an attendant your return is done." : "Close the locker door."}
      />
      {itemCard}
      <ol className="rt-steps" aria-label="What happens next" data-rt-steps="">
        <li className="rt-step" data-done="">
          <Icon name="success" size="md" />
          <div>
            <p className="type-title-4">Item back in locker {found.slotId}</p>
            <p className="type-body text-paper-11">{photo ? "Photographed just now." : "No photo: an attendant takes it."}</p>
          </div>
        </li>
        <li className="rt-step" data-now="">
          <span className="rt-dot" aria-hidden />
          <div>
            <p className="type-title-4">An admin checks it</p>
            <p className="type-body text-paper-11">Against the photo from the drop-off. Usually within a day.</p>
          </div>
        </li>
        <li className="rt-step">
          <span className="rt-dot rt-dot-later" aria-hidden />
          <div>
            <p className="type-title-4">{words ? `${words.amount} to your wallet` : "The refund to your wallet"}</p>
            <p className="type-body text-paper-11">You see the decision under My Purchases in UniThrift.</p>
          </div>
        </li>
      </ol>
      <div className="rt-actions">
        <button type="button" className="rt-quiet type-body-lg" data-rt-leave="" onClick={leave} disabled={waiting}>
          {waiting ? "Saving your return…" : `Done: back to the start (${secondsLeft} s)`}
        </button>
      </div>
    </div>
  );
}

export function ReturnScreen() {
  return (
    <Suspense fallback={null}>
      <Content />
    </Suspense>
  );
}
