// Ported unchanged from client/shop/components/icon/set.ts: the gated template item (owner 2026-11-04, one overall template;
// CLAUDE.md §1 rule 2a). Admin's NEW pages build on it; keep in step with the shop copy.
"use client";

// Reference: design/references/sprites/icon-set/
//
// The whole icon set of the system: the gated map (map.ts, theming/iconography) plus the meanings the
// pages still to be built need. New meanings are families of a base already in the set (ref-02: bell
// and bell-off, clock and clock-history), drawn by the same library at the same weight, never a new
// style. The catalogue groups every meaning by domain, as ref-01 lays out one sheet per domain.
import type { Icon } from "@phosphor-icons/react";
import {
  ArrowClockwise,
  ArrowSquareOut,
  ArrowUUpLeft,
  BellSlash,
  CalendarBlank,
  Clock,
  ClockCounterClockwise,
  EnvelopeSimple,
  Eye,
  EyeSlash,
  GearSix,
  HandCoins,
  Headset,
  House,
  Lifebuoy,
  LockSimple,
  MapPin,
  PencilSimple,
  Plus,
  QrCode,
  SignOut,
  Star,
  Trash,
  UploadSimple,
} from "@phosphor-icons/react";

import { ICONS, type IconName } from "./map";

export const SET_ICONS = {
  home: House,
  "sign-out": SignOut,
  settings: GearSix,
  external: ArrowSquareOut,
  add: Plus,
  edit: PencilSimple,
  delete: Trash,
  withdraw: ArrowUUpLeft,
  upload: UploadSimple,
  "try-again": ArrowClockwise,
  show: Eye,
  hide: EyeSlash,
  email: EnvelopeSimple,
  password: LockSimple,
  calendar: CalendarBlank,
  time: Clock,
  history: ClockCounterClockwise,
  "notifications-off": BellSlash,
  "cash-out": HandCoins,
  star: Star,
  help: Lifebuoy,
  attendant: Headset,
  qr: QrCode,
  location: MapPin,
} satisfies Record<string, Icon>;

export type SetIconName = keyof typeof SET_ICONS;
export type AnyIconName = IconName | SetIconName;

export const ALL_ICONS: Record<AnyIconName, Icon> = { ...ICONS, ...SET_ICONS };

export interface IconEntry {
  name: AnyIconName;
  /** Where the system uses it: what the search matches besides the name. */
  use: string;
}

export interface IconGroup {
  id: string;
  title: string;
  icons: IconEntry[];
}

export const ICON_GROUPS: IconGroup[] = [
  {
    id: "navigate",
    title: "Navigate",
    icons: [
      { name: "home", use: "Nav: home" },
      { name: "browse", use: "Nav: browse the shop" },
      { name: "search", use: "Search field, browse" },
      { name: "menu", use: "Phone nav: more" },
      { name: "back", use: "Back, previous step" },
      { name: "next", use: "Next step, open a row" },
      { name: "expand", use: "Select, disclosure" },
      { name: "close", use: "Close a modal, a banner" },
      { name: "external", use: "Opens somewhere else (GCash)" },
    ],
  },
  {
    id: "shop",
    title: "Shop",
    icons: [
      { name: "bag", use: "An order, the buyer's bag" },
      { name: "saved", use: "Saved items, wishlist" },
      { name: "sell", use: "Sell an item, listings" },
      { name: "orders", use: "Orders, receipts, history" },
      { name: "star", use: "Seller reviews and rating" },
      { name: "photographed", use: "Photographed on drop-off" },
      { name: "filter", use: "Filters" },
      { name: "sort", use: "Sort order" },
    ],
  },
  {
    id: "money",
    title: "Money",
    icons: [
      { name: "wallet", use: "Wallet balance" },
      { name: "top-up", use: "Top up by GCash" },
      { name: "cash-out", use: "Cash out to GCash" },
      { name: "refund", use: "Refund request" },
      { name: "hold", use: "Money held until pickup" },
    ],
  },
  {
    id: "locker",
    title: "Locker and kiosk",
    icons: [
      { name: "locker", use: "A locker slot" },
      { name: "locker-open", use: "Locker opened, item inside" },
      { name: "kiosk", use: "The kiosk" },
      { name: "pickup-code", use: "Pickup and seller codes" },
      { name: "qr", use: "Kiosk: scan a code" },
      { name: "location", use: "Where the locker bank is" },
      { name: "calendar", use: "Locker plan ends, dates" },
      { name: "time", use: "Hold ends, time left" },
      { name: "history", use: "Order and locker history" },
    ],
  },
  {
    id: "status",
    title: "Status",
    icons: [
      { name: "success", use: "Done, approved" },
      { name: "in-progress", use: "In progress, pending" },
      { name: "warning", use: "Needs attention" },
      { name: "error", use: "Failed, rejected" },
      { name: "cancelled", use: "Cancelled, withdrawn" },
      { name: "draft", use: "Draft listing" },
      { name: "info", use: "Information" },
      { name: "unknown", use: "Unknown status" },
    ],
  },
  {
    id: "actions",
    title: "Actions",
    icons: [
      { name: "add", use: "Add an item, a photo" },
      { name: "edit", use: "Edit a listing" },
      { name: "delete", use: "Remove a photo, unsave" },
      { name: "withdraw", use: "Withdraw a listing" },
      { name: "upload", use: "Upload photos (sell)" },
      { name: "copy", use: "Copy a code" },
      { name: "try-again", use: "Try again after an error" },
    ],
  },
  {
    id: "account",
    title: "Account and help",
    icons: [
      { name: "account", use: "Your account, profile" },
      { name: "person", use: "Avatar without a name" },
      { name: "email", use: "Email field, password reset" },
      { name: "password", use: "Password field" },
      { name: "show", use: "Show the password" },
      { name: "hide", use: "Hide the password" },
      { name: "notifications", use: "Notifications" },
      { name: "notifications-off", use: "No notifications, muted" },
      { name: "settings", use: "Settings" },
      { name: "sign-out", use: "Sign out" },
      { name: "help", use: "Help, how it works" },
      { name: "attendant", use: "Kiosk: call an attendant" },
    ],
  },
  {
    id: "categories",
    title: "Categories",
    icons: [
      { name: "books", use: "Category: books" },
      { name: "clothing", use: "Category: clothing" },
      { name: "shoes", use: "Category: shoes" },
      { name: "gadgets", use: "Category: gadgets" },
      { name: "supplies", use: "Category: school supplies" },
      { name: "bags", use: "Category: bags" },
    ],
  },
];

/** Meanings whose name or use contains every word of the query. */
export function searchIcons(query: string): IconGroup[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return ICON_GROUPS;
  return ICON_GROUPS.map((g) => ({
    ...g,
    icons: g.icons.filter((i) => {
      const hay = `${i.name} ${i.name.replace(/-/g, " ")} ${i.use}`.toLowerCase();
      return words.every((w) => hay.includes(w));
    }),
  })).filter((g) => g.icons.length);
}
