"use client";

import { StatusChip as SharedStatusChip } from "@unithrift/design-system/react";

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

/**
 * Thin per-app wrapper around the shared `<StatusChip/>` render shell
 * (`packages/design-system/react/status-chip.tsx`) — this file's only job is resolving
 * admin's own status enums to a colour className, which is real product data, not UI, so
 * it stays local rather than collapsing into the design system too. See
 * `docs/decisions/phase-5b-shared-component-duplication.md`.
 */
export function StatusChip({ kind, value }: StatusChipProps) {
  const className =
    kind === "order"
      ? orderStatusClass[value as OrderStatus]
      : kind === "item"
        ? itemStatusClass[value as ItemStatus]
        : kind === "locker"
          ? lockerStatusClass[value as LockerStatus]
          : refundPreviewClass[value as RefundPolicyPreview];

  return <SharedStatusChip className={className} value={String(value)} />;
}
