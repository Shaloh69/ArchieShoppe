"use client";

import { Chip } from "@heroui/chip";

import {
  itemStatusClass,
  lockerStatusClass,
  orderStatusClass,
  refundPreviewClass,
} from "@/lib/unithrift-status";
import {
  ItemStatus,
  LockerStatus,
  OrderStatus,
  RefundPolicyPreview,
} from "@/lib/unithrift-types";

type ChipKind = "order" | "item" | "locker" | "refund-preview";

interface StatusChipProps {
  kind: ChipKind;
  value: OrderStatus | ItemStatus | LockerStatus | RefundPolicyPreview | string;
}

export function StatusChip({ kind, value }: StatusChipProps) {
  const className =
    kind === "order"
      ? orderStatusClass[value as OrderStatus]
      : kind === "item"
        ? itemStatusClass[value as ItemStatus]
        : kind === "locker"
          ? lockerStatusClass[value as LockerStatus]
          : refundPreviewClass[value as RefundPolicyPreview];

  return (
    // Phase 3 §3.3: a status change (EMPTY -> LOCKED -> OCCUPIED, etc.) should animate
    // colour, not snap. The className swap alone doesn't get that for free — it's a
    // straight Tailwind utility-class swap between re-renders, which only animates if
    // something on the element declares a transition for the properties that change.
    <Chip
      className={`transition-colors duration-150 ${className}`}
      radius="sm"
      size="sm"
      variant="flat"
    >
      {/* replace() swaps only the FIRST match, so OUT_OF_SERVICE rendered
          as "OUT OF_SERVICE". Every multi-word enum in the schema hit this. */}
      {String(value).replace(/_/g, " ")}
    </Chip>
  );
}
