"use client";

import { useRouter } from "next/navigation";
import NextLink from "next/link";

import { ordersApi } from "@/lib/api-client";
import { notifyError, notifySuccess } from "@/lib/unithrift-toast";
import { CodeEntryScreen } from "@/components/unithrift/code-entry-screen";

/**
 * The primary Buy entry point: a returning buyer who already paid (from the shop app on
 * their own phone, or from an earlier kiosk purchase) enters their pickup code to unlock
 * their locker. "Buy something right now" is the secondary path, since most buyers
 * arriving at the physical kiosk are here to collect something they already bought —
 * see docs/decisions/kiosk-pickup-code-endpoint.md.
 */
export default function KioskBuyPage() {
  const router = useRouter();

  const verifyCode = async (code: string) => {
    try {
      // Check only; the locker opens when the buyer presses "Open locker" on the next screen.
      const res = await ordersApi.verifyPersonalCode(code, false);
      notifySuccess({
        title: "Code accepted",
        description: `Your order is in slot ${res.order.slotId}. Press Open locker when you're at it.`,
      });
      const params = new URLSearchParams({
        orderId: res.order.id,
        slot: res.order.slotId,
        code: res.order.personalCode,
        status: res.order.status,
        item: res.order.item?.title ?? "",
      });
      router.push(`/buy/success?${params.toString()}`);
    } catch (e) {
      notifyError({
        title: "That code didn't work",
        description:
          (e as Error).message ??
          "Check the 6 characters in My Purchases. A code works until the item is picked up.",
      });
      throw e;
    }
  };

  return (
    <CodeEntryScreen
      cancelLabel="Clear"
      description="The 6-character code from your order, for a first pickup or to return an item for a refund."
      eyebrow="Pick up"
      footer={
        <NextLink
          className="rounded-full px-5 py-3 text-lg font-semibold text-brand-primary-700 underline-offset-4 hover:underline active:opacity-60"
          href="/buy/login"
        >
          New here? Buy something right now instead →
        </NextLink>
      }
      submitLabel="Check code"
      title="Enter Your Pickup Code"
      onSubmit={verifyCode}
      steps={["Type your code", "Your locker opens", "Take your item, close the door"]}
    />
  );
}
