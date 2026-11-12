"use client";

// Reference: design/references/elements/status-pill/
//
// A status in the reader's words: a glyph then a word on a tinted ground (GOV.UK status tags,
// ref-01; Primer StateLabel, ref-03), never colour alone (Carbon's status glyphs, ref-02).
// Colour marks what is live, waiting or refused; finished-and-fine is neutral with a check, so in
// a list of 40 completed orders the one ready for pickup is the one in colour. Not a control:
// tight corners, never a chip's pill. One map for every order, item, refund, top-up and cashout
// status the API serves (Prisma enums, and the top-up strings in paymongo_payments).
// Styles in status-pill.css.
import { useEffect, useRef, useState } from "react";

import { Icon } from "@/components/icon/icon";
import type { IconName } from "@/components/icon/map";

import "./status-pill.css";

export type StatusKind = "order" | "item" | "refund" | "topup" | "cashout" | "locker" | "penalty" | "opening" | "proof" | "slot" | "account";
export type StatusTone = "positive" | "caution" | "critical" | "notice" | "neutral";
export type StatusViewer = "buyer" | "seller";

export interface StatusMeta {
  label: string;
  tone: StatusTone;
  icon: IconName;
}

const m = (label: string, tone: StatusTone, icon: IconName): StatusMeta => ({ label, tone, icon });

const MAP: Record<StatusKind, Record<string, StatusMeta>> = {
  order: {
    // HELD is a 24 h hold: paid, the item in its locker, a pickup code. Its seller reads it from
    // the other side (statusMeta). COMPLETED is never "Picked up": a hold can simply run out.
    HELD: m("Ready for pickup", "positive", "locker"),
    COMPLETED: m("Completed", "neutral", "success"),
    REFUND_REQUESTED: m("Refund requested", "caution", "refund"),
    REFUNDED: m("Refunded", "neutral", "refund"),
    PARTIAL_REFUND: m("Part refunded", "neutral", "refund"),
    CANCELLED: m("Cancelled", "neutral", "cancelled"),
  },
  item: {
    DRAFT: m("Draft", "neutral", "draft"),
    ACTIVE: m("For sale", "positive", "sell"),
    // Bought: the order claimed it and the buyer has not collected yet.
    PENDING: m("Awaiting pickup", "caution", "hold"),
    SOLD: m("Sold", "neutral", "success"),
    REMOVED: m("Removed", "neutral", "cancelled"),
  },
  // Phase 5E E4: a locker opening's review (LockerOpening.closedConfirmed: null = to review).
  opening: {
    PENDING: m("To review", "caution", "hold"),
    CLOSED: m("Closed properly", "positive", "success"),
    LEFT_OPEN: m("Left open", "critical", "warning"),
  },
  // Phase 5E E6: a GCash payment proof (PaymentProof.status); kept in step with admin's copy.
  proof: {
    SUBMITTED: m("Being checked", "caution", "hold"),
    ACCEPTED: m("Accepted", "neutral", "success"),
    REJECTED: m("Not accepted", "critical", "error"),
  },
  // Phase 5E E3: a penalty (Penalty.status).
  penalty: {
    OPEN: m("Owed", "caution", "hold"),
    PAID: m("Paid", "neutral", "success"),
    WAIVED: m("Waived", "neutral", "cancelled"),
  },
  // Phase 5E E8.3: an account, admin /users (verification, E3's hold, an admin's deactivation).
  account: {
    VERIFIED: m("Verified", "neutral", "success"),
    UNVERIFIED: m("Not verified", "caution", "hold"),
    ON_HOLD: m("On hold", "caution", "warning"),
    DEACTIVATED: m("Deactivated", "critical", "cancelled"),
    DELETED: m("Deleted", "neutral", "cancelled"),
  },
  // Phase 5E E8.2: a locker's physical state (LockerSlot.status), admin /lockers.
  slot: {
    EMPTY: m("Empty", "neutral", "locker"),
    OCCUPIED: m("Holding an item", "positive", "locker"),
    LOCKED: m("Locked", "neutral", "locker"),
    UNLOCKED: m("Unlocked", "caution", "locker-open"),
    ERROR: m("Fault", "critical", "error"),
    OUT_OF_SERVICE: m("Out of service", "caution", "cancelled"),
  },
  // Phase 5E E2: a locker rental (LockerSubscription.status).
  locker: {
    ACTIVE: m("Rented", "positive", "locker"),
    EXPIRED: m("Expired", "neutral", "hold"),
    ENDED: m("Ended", "neutral", "cancelled"),
  },
  refund: {
    REQUESTED: m("Requested", "caution", "hold"),
    PROCESSING: m("Being checked", "notice", "in-progress"),
    APPROVED: m("Approved", "neutral", "success"),
    PARTIAL_APPROVED: m("Part approved", "neutral", "success"),
    DENIED: m("Denied", "critical", "error"),
  },
  topup: {
    pending: m("Awaiting approval", "caution", "hold"),
    // PayMongo-era rows still in the DB (docs/decisions/manual-money-only.md).
    review: m("Awaiting approval", "caution", "hold"),
    paid: m("Added", "neutral", "success"),
    rejected: m("Rejected", "critical", "error"),
    failed: m("Failed", "critical", "error"),
    expired: m("Expired", "neutral", "cancelled"),
  },
  cashout: {
    PENDING: m("Requested", "caution", "hold"),
    PROCESSING: m("Sending", "notice", "in-progress"),
    PAID: m("Sent", "neutral", "success"),
    DENIED: m("Denied", "critical", "error"),
  },
};

/** Every status a kind maps, for a page's filter and for the spec that checks the map is whole. */
export const STATUS_MAP = MAP;

/** "ON_HOLD" → "On hold": an unmapped value is still said in words, never blank. */
function words(raw: string) {
  const s = raw.replace(/[_-]+/g, " ").trim().toLowerCase();
  return s ? s[0].toUpperCase() + s.slice(1) : "Unknown";
}

/** The word, role and glyph for one status, as the given reader sees it. */
export function statusMeta(kind: StatusKind, status: string, viewer: StatusViewer = "buyer"): StatusMeta {
  // Phase 5E E11.15: PICKED_UP is not an API status but the shop's word for a HELD order with pickedUpAt (the 24 h window to
  // report a problem), the same for both sides. Outside STATUS_MAP so the gated harness, which lists the map, is unchanged.
  if (kind === "order" && status === "PICKED_UP") return m("Picked up", "notice", "success");
  // Phase 5E E11.22: AWAITING_COLLECTION is the shop's word for a listing off sale whose item is still in its locker (the rental
  // ended): the seller should collect it. Same rule: outside STATUS_MAP.
  // Phase 5E E11.25: a top-up the person withdrew before an admin approved it (status "cancelled"). Same rule: outside STATUS_MAP.
  if (kind === "topup" && status === "cancelled") return m("Withdrawn", "neutral", "cancelled");
  if (kind === "item" && status === "AWAITING_COLLECTION") return m("Collect it", "caution", "locker");
  if (kind === "order" && status === "HELD" && viewer === "seller") return m("Awaiting pickup", "caution", "hold");
  return MAP[kind][status] ?? m(words(status), "neutral", "unknown");
}

export interface StatusPillProps {
  kind: StatusKind;
  /** The API's raw value: "HELD", "paid". */
  status: string;
  /** Orders read differently to their buyer and their seller. */
  viewer?: StatusViewer;
  /** sm in dense rows, md by default, lg on a detail page's title. */
  size?: "sm" | "md" | "lg";
  /** subtle: tinted ground. bold: solid fill, for a detail page's title. */
  emphasis?: "subtle" | "bold";
  className?: string;
  [data: `data-${string}`]: string | undefined;
}

export function StatusPill({ kind, status, viewer = "buyer", size = "md", emphasis = "subtle", className = "", ...data }: StatusPillProps) {
  const meta = statusMeta(kind, status, viewer);
  // Fade in only when the status changes in place (a live list re-read the API), never on load.
  const previous = useRef(meta.label);
  const [changes, setChanges] = useState(0);
  useEffect(() => {
    if (previous.current !== meta.label) setChanges((c) => c + 1);
    previous.current = meta.label;
  }, [meta.label]);

  return (
    <span
      key={changes}
      {...data}
      data-status={status}
      data-tone={meta.tone}
      data-size={size}
      data-emphasis={emphasis}
      data-changed={changes > 0 ? "" : undefined}
      className={`status-pill ${className}`}
    >
      <span aria-hidden className="status-pill-icon">
        <Icon name={meta.icon} size="xs" />
      </span>
      <span className="status-pill-label">{meta.label}</span>
    </span>
  );
}
