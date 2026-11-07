// Ported unchanged from client/shop/components/icon/map.ts: the gated template item (owner 2026-11-04, one overall template;
// CLAUDE.md §1 rule 2a). Admin's NEW pages build on it; keep in step with the shop copy.
"use client";

// Reference: design/references/theming/iconography/
//
// One meaning, one glyph, so the same idea always looks the same across the shop (M3
// consistent style, ref-05). Pages ask for a meaning (<Icon name="wallet" />), never a glyph.
// Items are "photographed on drop-off", never "verified": they get Camera, not a seal.
import type { Icon } from "@phosphor-icons/react";
import {
  ArrowCounterClockwise,
  Backpack,
  Bell,
  BookOpen,
  Camera,
  CaretDown,
  CaretLeft,
  CaretRight,
  CheckCircle,
  CircleDashed,
  Coins,
  Copy,
  DeviceMobile,
  DotsThreeCircle,
  FunnelSimple,
  Heart,
  Hourglass,
  Info,
  Keyhole,
  List,
  MagnifyingGlass,
  PencilRuler,
  Prohibit,
  Question,
  Receipt,
  Sneaker,
  SortAscending,
  Storefront,
  Tag,
  Tote,
  TShirt,
  User,
  UserCircle,
  Wallet,
  WarningCircle,
  X,
  XCircle,
} from "@phosphor-icons/react";

import { Kiosk, LockerDoor, LockerOpen } from "./glyphs";

export const ICONS = {
  browse: Storefront,
  search: MagnifyingGlass,
  saved: Heart,
  bag: Tote,
  wallet: Wallet,
  "top-up": Coins,
  sell: Tag,
  orders: Receipt,
  photographed: Camera,
  refund: ArrowCounterClockwise,
  hold: Hourglass,
  notifications: Bell,
  account: UserCircle,
  // Someone with no letters in their name to draw (elements/avatar; Radix's icon fallback):
  // the bare figure, since the avatar's circle is already the ring UserCircle would add.
  person: User,
  menu: List,
  filter: FunnelSimple,
  sort: SortAscending,
  close: X,
  back: CaretLeft,
  next: CaretRight,
  expand: CaretDown,
  locker: LockerDoor,
  "locker-open": LockerOpen,
  kiosk: Kiosk,
  "pickup-code": Keyhole,
  // Copying a code (elements/code-display; Carbon's snippet copy button). Copied is `success`.
  copy: Copy,
  success: CheckCircle,
  warning: WarningCircle,
  error: XCircle,
  info: Info,
  // Status glyphs (elements/status-pill; Carbon's status set, Primer's dashed draft): a
  // status is never colour alone.
  "in-progress": DotsThreeCircle,
  cancelled: Prohibit,
  draft: CircleDashed,
  unknown: Question,
  books: BookOpen,
  clothing: TShirt,
  shoes: Sneaker,
  gadgets: DeviceMobile,
  supplies: PencilRuler,
  bags: Backpack,
} satisfies Record<string, Icon>;

export type IconName = keyof typeof ICONS;
