import type { ComponentType } from "react";

import AvatarHarness from "./elements/avatar";
import ButtonHarness from "./elements/button";
import CheckboxRadioSwitchHarness from "./elements/checkbox-radio-switch";
import ChipBadgeHarness from "./elements/chip-badge";
import CodeDisplayHarness from "./elements/code-display";
import IconographyHarness from "./theming/iconography";
import ImageryHarness from "./theming/imagery";
import PaletteHarness from "./theming/palette";
import PriceHarness from "./elements/price";
import RatingStarsHarness from "./elements/rating-stars";
import SelectHarness from "./elements/select";
import StatusPillHarness from "./elements/status-pill";
import TextInputHarness from "./elements/text-input";
import TooltipHarness from "./elements/tooltip";
import SpacingRadiusShadowHarness from "./theming/spacing-radius-shadow";
import TypographyHarness from "./theming/typography";
import NavHarness from "./components/nav";
import ModalHarness from "./components/modal";
import ToastHarness from "./components/toast";
import ItemCardHarness from "./components/item-card";
import FilterBarHarness from "./components/filter-bar";
import TabsSegmentedHarness from "./components/tabs-segmented";
import StepperHarness from "./components/stepper";
import StateBlockHarness from "./components/state-block";
import FormLayoutHarness from "./components/form-layout";
import WalletBalanceHarness from "./components/wallet-balance";
import TopUpFormHarness from "./components/top-up-form";
import ChatThreadHarness from "./components/chat-thread";
import MediaGalleryHarness from "./components/media-gallery";
import CashoutFormHarness from "./components/cashout-form";
import ReceiptSummaryHarness from "./components/receipt-summary";
import OrderTimelineHarness from "./components/order-timeline";
import ReviewCardHarness from "./components/review-card";
import NotificationItemHarness from "./components/notification-item";
import TutorialHarness from "./components/tutorial";
import ConnectionBannerHarness from "./components/connection-banner";
import SellerBannerHarness from "./components/seller-banner";
import MascotHarness from "./sprites/mascot";
import IconSetHarness from "./sprites/icon-set";
import EmptyStateArtHarness from "./sprites/empty-state-art";
import OnboardingArtHarness from "./sprites/onboarding-art";
import BootLoaderHarness from "./loading/boot-loader";
import PageLoadingHarness from "./loading/page-loading";
import SkeletonsHarness from "./loading/skeletons";
import InlineLoadingHarness from "./loading/inline-loading";
import PageTransitionsHarness from "./motion/page-transitions";
import ListEntranceHarness from "./motion/list-entrance";
import TopUpSuccessHarness from "./motion/topup-success";
import WishlistToggleHarness from "./motion/wishlist-toggle";
import ToastMotionHarness from "./motion/toast-motion";
import ModalMotionHarness from "./motion/modal-motion";
import PressFeedbackHarness from "./motion/press-feedback";
import NumberChangeHarness from "./motion/number-change";
import ShopHomeHarness from "./pages/shop-home";
import ShopAuthLoginHarness from "./pages/shop-auth-login";
import ShopAuthRegisterHarness from "./pages/shop-auth-register";
import ShopBrowseHarness from "./pages/shop-browse";
import ShopItemHarness from "./pages/shop-item-id";
import ShopSellHarness from "./pages/shop-sell";
import ShopListingsHarness from "./pages/shop-listings";
import ShopLockersHarness from "./pages/shop-lockers";
import ShopPenaltiesHarness from "./pages/shop-penalties";
import ShopSellerHarness from "./pages/shop-seller";
import ShopWalletHarness from "./pages/shop-wallet";
import ShopHistoryHarness from "./pages/shop-history";
import ShopProfileHarness from "./pages/shop-profile";
import ShopRefundsNewHarness from "./pages/shop-refunds-new";
import ShopErrorHarness from "./pages/shop-error";

/**
 * Phase 5D §5D.1: the shop harness, one entry per element, component or theming item
 * (CLAUDE.md §1.2: "Components and elements are gated in isolation (a harness page per app
 * showing every variant and state) before any page uses them").
 *
 * Key: "<kind>/<item>" as in design/references/<kind>/<item>/, served at
 * /harness/<kind>/<item>. The component renders every variant and state of the item, and
 * sets data-harness-ready on its root once it has (the gate waits for it). Entries are
 * shop-only: nothing here is shared with the other apps (owner, 2026-10-30).
 */
export interface HarnessEntry {
  title: string;
  /** design/references/<kind>/<item>/ */
  reference: string;
  component: ComponentType;
}

export const HARNESS: Record<string, HarnessEntry> = {
  "theming/typography": {
    title: "Typography",
    reference: "design/references/theming/typography/",
    component: TypographyHarness,
  },
  "theming/palette": {
    title: "Palette",
    reference: "design/references/theming/palette/",
    component: PaletteHarness,
  },
  "theming/spacing-radius-shadow": {
    title: "Spacing, radius, elevation",
    reference: "design/references/theming/spacing-radius-shadow/",
    component: SpacingRadiusShadowHarness,
  },
  "theming/iconography": {
    title: "Iconography",
    reference: "design/references/theming/iconography/",
    component: IconographyHarness,
  },
  "theming/imagery": {
    title: "Imagery",
    reference: "design/references/theming/imagery/",
    component: ImageryHarness,
  },
  "elements/button": {
    title: "Button",
    reference: "design/references/elements/button/",
    component: ButtonHarness,
  },
  "elements/text-input": {
    title: "Text fields",
    reference: "design/references/elements/text-input/",
    component: TextInputHarness,
  },
  "elements/select": {
    title: "Select",
    reference: "design/references/elements/select/",
    component: SelectHarness,
  },
  "elements/checkbox-radio-switch": {
    title: "Checkbox, radio, switch",
    reference: "design/references/elements/checkbox-radio-switch/",
    component: CheckboxRadioSwitchHarness,
  },
  "elements/chip-badge": {
    title: "Chips and count badges",
    reference: "design/references/elements/chip-badge/",
    component: ChipBadgeHarness,
  },
  "elements/status-pill": {
    title: "Status pills",
    reference: "design/references/elements/status-pill/",
    component: StatusPillHarness,
  },
  "elements/avatar": {
    title: "Avatars",
    reference: "design/references/elements/avatar/",
    component: AvatarHarness,
  },
  "elements/price": {
    title: "Price",
    reference: "design/references/elements/price/",
    component: PriceHarness,
  },
  "elements/tooltip": {
    title: "Tooltips and toggletips",
    reference: "design/references/elements/tooltip/",
    component: TooltipHarness,
  },
  "elements/code-display": {
    title: "Locker codes",
    reference: "design/references/elements/code-display/",
    component: CodeDisplayHarness,
  },
  "elements/rating-stars": {
    title: "Seller ratings",
    reference: "design/references/elements/rating-stars/",
    component: RatingStarsHarness,
  },
  "components/nav": {
    title: "Navigation",
    reference: "design/references/components/nav/",
    component: NavHarness,
  },
  "components/modal": {
    title: "Modals",
    reference: "design/references/components/modal/",
    component: ModalHarness,
  },
  "components/toast": {
    title: "Toasts",
    reference: "design/references/components/toast/",
    component: ToastHarness,
  },
  "components/item-card": {
    title: "Item cards",
    reference: "design/references/components/item-card/",
    component: ItemCardHarness,
  },
  "components/filter-bar": {
    title: "Filter bar",
    reference: "design/references/components/filter-bar/",
    component: FilterBarHarness,
  },
  "components/tabs-segmented": {
    title: "Tabs and segmented controls",
    reference: "design/references/components/tabs-segmented/",
    component: TabsSegmentedHarness,
  },
  "components/form-layout": {
    title: "Form layout",
    reference: "design/references/components/form-layout/",
    component: FormLayoutHarness,
  },
  "components/stepper": {
    title: "Stepper",
    reference: "design/references/components/stepper/",
    component: StepperHarness,
  },
  "components/state-block": {
    title: "State blocks",
    reference: "design/references/components/state-block/",
    component: StateBlockHarness,
  },
  "components/wallet-balance": {
    title: "Wallet balance",
    reference: "design/references/components/wallet-balance/",
    component: WalletBalanceHarness,
  },
  "components/top-up-form": {
    title: "Top-up form",
    reference: "design/references/components/top-up-form/",
    component: TopUpFormHarness,
  },
  "components/chat-thread": {
    title: "Listing chat (Phase 5E E7.2)",
    reference: "design/references/components/chat-thread/",
    component: ChatThreadHarness,
  },
  "components/media-gallery": {
    title: "Listing photos and video (Phase 5E E11.3)",
    reference: "design/references/components/media-gallery/",
    component: MediaGalleryHarness,
  },
  "components/cashout-form": {
    title: "Cash-out form",
    reference: "design/references/components/cashout-form/",
    component: CashoutFormHarness,
  },
  "components/receipt-summary": {
    title: "Receipts",
    reference: "design/references/components/receipt-summary/",
    component: ReceiptSummaryHarness,
  },
  "components/order-timeline": {
    title: "Order timeline",
    reference: "design/references/components/order-timeline/",
    component: OrderTimelineHarness,
  },
  "components/review-card": {
    title: "Seller reviews",
    reference: "design/references/components/review-card/",
    component: ReviewCardHarness,
  },
  "components/notification-item": {
    title: "Notifications",
    reference: "design/references/components/notification-item/",
    component: NotificationItemHarness,
  },
  "components/tutorial": {
    title: "How it works",
    reference: "design/references/components/tutorial/",
    component: TutorialHarness,
  },
  "components/connection-banner": {
    title: "Connection banner",
    reference: "design/references/components/connection-banner/",
    component: ConnectionBannerHarness,
  },
  "components/seller-banner": {
    title: "Become a seller",
    reference: "design/references/components/seller-banner/",
    component: SellerBannerHarness,
  },
  "sprites/mascot": {
    title: "Tote, the mascot",
    reference: "design/references/sprites/mascot/",
    component: MascotHarness,
  },
  "sprites/icon-set": {
    title: "The icon set",
    reference: "design/references/sprites/icon-set/",
    component: IconSetHarness,
  },
  "sprites/empty-state-art": {
    title: "Empty-state art",
    reference: "design/references/sprites/empty-state-art/",
    component: EmptyStateArtHarness,
  },
  "sprites/onboarding-art": {
    title: "How-it-works art",
    reference: "design/references/sprites/onboarding-art/",
    component: OnboardingArtHarness,
  },
  "loading/boot-loader": {
    title: "First load",
    reference: "design/references/loading/boot-loader/",
    component: BootLoaderHarness,
  },
  "loading/page-loading": {
    title: "Route loading",
    reference: "design/references/loading/page-loading/",
    component: PageLoadingHarness,
  },
  "loading/skeletons": {
    title: "Skeletons",
    reference: "design/references/loading/skeletons/",
    component: SkeletonsHarness,
  },
  "loading/inline-loading": {
    title: "Button and inline",
    reference: "design/references/loading/inline-loading/",
    component: InlineLoadingHarness,
  },
  "motion/page-transitions": {
    title: "Route transitions",
    reference: "design/references/motion/page-transitions/",
    component: PageTransitionsHarness,
  },
  "motion/list-entrance": {
    title: "List entrance",
    reference: "design/references/motion/list-entrance/",
    component: ListEntranceHarness,
  },
  "motion/topup-success": {
    title: "Top-up approved",
    reference: "design/references/motion/topup-success/",
    component: TopUpSuccessHarness,
  },
  "motion/wishlist-toggle": {
    title: "Save an item",
    reference: "design/references/motion/wishlist-toggle/",
    component: WishlistToggleHarness,
  },
  "motion/toast-motion": {
    title: "Toast in and out",
    reference: "design/references/motion/toast-motion/",
    component: ToastMotionHarness,
  },
  "motion/modal-motion": {
    title: "Modal in and out",
    reference: "design/references/motion/modal-motion/",
    component: ModalMotionHarness,
  },
  "motion/press-feedback": {
    title: "Hover, press, focus",
    reference: "design/references/motion/press-feedback/",
    component: PressFeedbackHarness,
  },
  "motion/number-change": {
    title: "Numbers that change",
    reference: "design/references/motion/number-change/",
    component: NumberChangeHarness,
  },
  "pages/shop-home": {
    title: "Home (preview)",
    reference: "design/references/pages/shop-home/",
    component: ShopHomeHarness,
  },
  "pages/shop-auth-login": {
    title: "Log in (preview)",
    reference: "design/references/pages/shop-auth-login/",
    component: ShopAuthLoginHarness,
  },
  "pages/shop-auth-register": {
    title: "Register (preview)",
    reference: "design/references/pages/shop-auth-login/",
    component: ShopAuthRegisterHarness,
  },
  "pages/shop-browse": {
    title: "Browse (preview)",
    reference: "design/references/pages/shop-home/",
    component: ShopBrowseHarness,
  },
  "pages/shop-item-id": {
    title: "Item detail (preview)",
    reference: "design/references/pages/shop-home/",
    component: ShopItemHarness,
  },
  "pages/shop-sell": {
    title: "Sell (preview)",
    reference: "design/references/pages/shop-home/",
    component: ShopSellHarness,
  },
  "pages/shop-listings": {
    title: "My listings (preview)",
    reference: "design/references/pages/shop-home/",
    component: ShopListingsHarness,
  },
  "pages/shop-penalties": {
    title: "My penalties (NEW, Phase 5E E3.3)",
    reference: "design/references/pages/shop-penalties/",
    component: ShopPenaltiesHarness,
  },
  "pages/shop-seller": {
    title: "Seller dashboard (NEW, 2026-11-14)",
    reference: "design/references/pages/shop-seller/",
    component: ShopSellerHarness,
  },
  "pages/shop-lockers": {
    title: "My lockers (NEW, Phase 5E E2.3)",
    reference: "design/references/pages/shop-lockers/",
    component: ShopLockersHarness,
  },
  "pages/shop-wallet": {
    title: "Wallet (preview)",
    reference: "design/references/pages/shop-home/",
    component: ShopWalletHarness,
  },
  "pages/shop-history": {
    title: "Orders (preview)",
    reference: "design/references/pages/shop-home/",
    component: ShopHistoryHarness,
  },
  "pages/shop-profile": {
    title: "Profile (preview)",
    reference: "design/references/pages/shop-home/",
    component: ShopProfileHarness,
  },
  "pages/shop-refunds-new": {
    title: "Refund request (preview)",
    reference: "design/references/pages/shop-home/",
    component: ShopRefundsNewHarness,
  },
  "pages/shop-error": {
    title: "Error and 404 (preview)",
    reference: "design/references/pages/shop-home/",
    component: ShopErrorHarness,
  },
};
