import {
  ItemStatus,
  LockerStatus,
  OrderStatus,
  RefundPolicyPreview,
} from "@/lib/unithrift-types";

/**
 * Status chip styling.
 *
 * FIXED IN PHASE 2: every chip in this file previously paired a pale `*-100` tint
 * background with `text-text-inverse` — white text on a near-white background. Every
 * status chip in the admin app was therefore illegible by construction, at roughly 1.2:1.
 * It was not noticeable against the old blue-grey palette's darker tints and became
 * obvious the moment the beige system landed.
 *
 * The design system defines exactly one correct pairing for these: the `*-100` tint with
 * the `*-800` ink of the same hue, contrast-gated at 6.1:1 or better in
 * packages/design-system/build-palette.py. That is what is used here.
 *
 * Do NOT substitute a `-600` for the text. Amber in particular fails AA at 600, which is
 * why the design system splits fill and text steps at all — see docs/DESIGN-SYSTEM.md §2.1.
 */

const baseChip =
  "border px-2 py-0.5 text-[11px] font-semibold tracking-wide uppercase";

/** Tint background + same-hue dark ink. The one pairing the contrast gate signed off. */
const tint = {
  success: `${baseChip} border-sage-200 bg-sage-100 text-sage-800`,
  warning: `${baseChip} border-amber-200 bg-amber-100 text-amber-800`,
  danger: `${baseChip} border-brick-200 bg-brick-100 text-brick-800`,
  info: `${baseChip} border-teal-200 bg-teal-100 text-teal-800`,
  escrow: `${baseChip} border-plum-200 bg-plum-100 text-plum-800`,
  accent: `${baseChip} border-terracotta-200 bg-terracotta-100 text-terracotta-800`,
  neutral: `${baseChip} border-border-strong/40 bg-surface-bg-3 text-text-2`,
} as const;

export const orderStatusClass: Record<OrderStatus, string> = {
  // Held funds are the escrow state — the one thing plum exists for.
  HELD: tint.escrow,
  COMPLETED: tint.success,
  REFUND_REQUESTED: tint.warning,
  REFUNDED: tint.info,
  PARTIAL_REFUND: tint.info,
  CANCELLED: tint.neutral,
};

/** Manual top-up requests (PAYMENT_MODE=MANUAL). Lowercase: these are the stored values. */
export const topUpStatusClass: Record<"pending" | "paid" | "rejected", string> = {
  pending: tint.warning,
  paid: tint.success,
  rejected: tint.danger,
};

export const itemStatusClass: Record<ItemStatus, string> = {
  DRAFT: tint.neutral,
  ACTIVE: tint.success,
  SOLD: tint.info,
  REMOVED: tint.danger,
  PENDING: tint.warning,
};

export const lockerStatusClass: Record<LockerStatus, string> = {
  EMPTY: tint.neutral,
  // Occupied means "holds an item for sale" — the accent, matching the locker-state
  // mapping in packages/design-system/react/status-pill.tsx so the admin app and the
  // shared component cannot disagree about what a colour means.
  OCCUPIED: tint.accent,
  LOCKED: tint.info,
  UNLOCKED: tint.success,
  ERROR: tint.danger,
  // Out of service is an ADMIN ACTION, not a fault — amber, not red. Colouring a
  // deliberate maintenance state the same as a hardware failure makes a fleet with one
  // slot offline look like a fleet with a broken locker.
  OUT_OF_SERVICE: tint.warning,
};

export const refundPreviewClass: Record<RefundPolicyPreview, string> = {
  FULL: tint.success,
  EIGHTY_PERCENT: tint.warning,
  DENY: tint.danger,
};
