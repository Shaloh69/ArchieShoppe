"use client";

// Reference: design/references/pages/kiosk-buy/
//
// /buy: the pickup code. A buyer who paid (on their phone or at this kiosk) types the 6-character code; the check only looks
// (open: false), the locker opens on the next screen when they press Open. An accepted code shows its item and locker here
// first; a refused one says why in words. A paid order whose buyer asked for a refund uses the same code to put the item
// back, and goes to the same next screen, which then asks for the return.

import NextLink from "next/link";
import { useRouter } from "next/navigation";

import { ordersApi } from "@/lib/api-client";
import { CodeEntry, type CodeFound } from "@/components/code-entry/code-entry";
import { Icon } from "@/components/icon/icon";

export const BUY_STEPS = ["Your code", "Your locker", "Take it"];

/** The API's refusals, said the way a person at the kiosk can act on them. */
export function pickupRefusal(e: unknown): string {
  const status = (e as { status?: number }).status;
  if (status === 404) return "No order is waiting for that code. Check the 6 characters on your order.";
  if (status === 400) return "Type all 6 characters of the code.";
  if (status === undefined || status >= 500) return "Could not reach UniThrift just now. Try again.";
  return (e as Error).message || "That code did not work.";
}

export function BuyCodeScreen() {
  const router = useRouter();

  const check = async (code: string): Promise<CodeFound> => {
    let res;
    try {
      res = await ordersApi.verifyPersonalCode(code, false);
    } catch (e) {
      throw new Error(pickupRefusal(e));
    }
    const { order } = res;
    const params = new URLSearchParams({
      orderId: order.id,
      slot: order.slotId,
      code: order.personalCode,
      status: order.status,
      item: order.item?.title ?? "",
    });
    const returning = order.status === "REFUND_REQUESTED";
    return {
      title: returning ? `Return to locker ${order.slotId}` : `${order.item?.title ?? "Your order"} is in locker ${order.slotId}`,
      detail: returning ? "You asked for a refund: put the item back in this locker." : "Next, go to the locker and press Open.",
      next: () => router.push(`/buy/success?${params.toString()}`),
    };
  };

  return (
    <CodeEntry
      steps={BUY_STEPS}
      title="Type your pickup code"
      description="It is on your order, under My orders in UniThrift."
      hint="6 letters and numbers. There is no I or O in a code."
      onCheck={check}
      onCancel={() => router.push("/welcome")}
      footer={
        <>
          <NextLink href="/buy/login" className="ce-link type-body-lg" data-buy-signin="">
            <Icon name="person" size="sm" />
            No code? Sign in instead
          </NextLink>
          <NextLink href="/help" className="ce-link type-body-lg">
            <Icon name="help" size="sm" />
            Help
          </NextLink>
        </>
      }
    />
  );
}
