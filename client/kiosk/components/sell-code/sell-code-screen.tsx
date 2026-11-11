"use client";

// Reference: design/references/pages/kiosk-sell-code/ (built from gated items: components/screen-header, components/keypad with
// motion/code-entry-feedback, elements/button; the same composition as /buy, components/code-entry).
//
// /sell/code: the seller code. A seller whose listing an admin approved types the 6-character code from My Listings; the check only
// looks (open: false), the locker opens on the next screen when they press Open locker. An accepted code shows the item, its locker
// and how long the locker is theirs; a refused one says why in words (a new listing works only once an admin approves it).
// Phase 5E E11.22: when the listing's rental ended with the item inside, the same code opens the locker to collect it, and the
// screen says so (no drop-off, no photo).

import NextLink from "next/link";
import { useRouter } from "next/navigation";

import { itemsApi } from "@/lib/api-client";
import { CodeEntry, type CodeFound } from "@/components/code-entry/code-entry";
import { Icon } from "@/components/icon/icon";

export const SELL_CODE_STEPS = ["Your code", "Your locker", "Drop it off"];

/** The API's refusals, said the way a person at the kiosk can act on them. */
export function sellerRefusal(e: unknown): string {
  const status = (e as { status?: number }).status;
  if (status === 404) return "That code is not active. A new listing works only after an admin approves it. Check the 6 characters in My Listings.";
  if (status === 400) return "Type all 6 characters of the code.";
  if (status === undefined || status >= 500) return "Could not reach UniThrift just now. Try again.";
  return (e as Error).message || "That code did not work.";
}

export function SellCodeScreen() {
  const router = useRouter();

  const check = async (code: string): Promise<CodeFound> => {
    let res;
    try {
      res = await itemsApi.verifySellerCode(code, false);
    } catch (e) {
      throw new Error(sellerRefusal(e));
    }
    const { item } = res;
    const days = item.subscriptionPlan?.durationDays;
    const params = new URLSearchParams({ code, slot: item.slotId ?? "", item: item.title, itemId: item.id });
    if (res.collect) {
      params.set("collect", "1");
      return {
        title: `Collect ${item.title} from locker ${item.slotId}`,
        detail: "Your locker rental ended, so it is off sale. Next, go to the locker, press Open and take it out.",
        next: () => router.push(`/sell/slot?${params.toString()}`),
      };
    }
    return {
      title: `${item.title} goes in locker ${item.slotId}`,
      detail: days ? `The locker is yours for ${days} days. Next, go to it and press Open.` : "Next, go to the locker and press Open.",
      next: () => router.push(`/sell/slot?${params.toString()}`),
    };
  };

  return (
    <CodeEntry
      steps={SELL_CODE_STEPS}
      title="Type your seller code"
      description="It is on your listing, under My Listings in UniThrift."
      hint="6 letters and numbers. There is no I or O in a code."
      checkLabel="Check code"
      onCheck={check}
      onCancel={() => router.push("/welcome")}
      footer={
        <>
          <NextLink href="/help" className="ce-link type-body-lg">
            <Icon name="help" size="sm" />
            Where is my code? Help
          </NextLink>
        </>
      }
    />
  );
}
