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

/**
 * Phase 5D §5D.1: the shop harness, one entry per element, component or theming item
 * (CLAUDE.md §1.2: "Components and elements are gated in isolation (a harness page per app
 * showing every variant and state) before any page uses them").
 *
 * Key: "<kind>/<item>" as in design/references/shop/<kind>/<item>/, served at
 * /harness/<kind>/<item>. The component renders every variant and state of the item, and
 * sets data-harness-ready on its root once it has (the gate waits for it). Entries are
 * shop-only: nothing here is shared with the other apps (owner, 2026-10-30).
 */
export interface HarnessEntry {
  title: string;
  /** design/references/shop/<kind>/<item>/ */
  reference: string;
  component: ComponentType;
}

export const HARNESS: Record<string, HarnessEntry> = {
  "theming/typography": {
    title: "Typography",
    reference: "design/references/shop/theming/typography/",
    component: TypographyHarness,
  },
  "theming/palette": {
    title: "Palette",
    reference: "design/references/shop/theming/palette/",
    component: PaletteHarness,
  },
  "theming/spacing-radius-shadow": {
    title: "Spacing, radius, elevation",
    reference: "design/references/shop/theming/spacing-radius-shadow/",
    component: SpacingRadiusShadowHarness,
  },
  "theming/iconography": {
    title: "Iconography",
    reference: "design/references/shop/theming/iconography/",
    component: IconographyHarness,
  },
  "theming/imagery": {
    title: "Imagery",
    reference: "design/references/shop/theming/imagery/",
    component: ImageryHarness,
  },
  "elements/button": {
    title: "Button",
    reference: "design/references/shop/elements/button/",
    component: ButtonHarness,
  },
  "elements/text-input": {
    title: "Text fields",
    reference: "design/references/shop/elements/text-input/",
    component: TextInputHarness,
  },
  "elements/select": {
    title: "Select",
    reference: "design/references/shop/elements/select/",
    component: SelectHarness,
  },
  "elements/checkbox-radio-switch": {
    title: "Checkbox, radio, switch",
    reference: "design/references/shop/elements/checkbox-radio-switch/",
    component: CheckboxRadioSwitchHarness,
  },
  "elements/chip-badge": {
    title: "Chips and count badges",
    reference: "design/references/shop/elements/chip-badge/",
    component: ChipBadgeHarness,
  },
  "elements/status-pill": {
    title: "Status pills",
    reference: "design/references/shop/elements/status-pill/",
    component: StatusPillHarness,
  },
  "elements/avatar": {
    title: "Avatars",
    reference: "design/references/shop/elements/avatar/",
    component: AvatarHarness,
  },
  "elements/price": {
    title: "Price",
    reference: "design/references/shop/elements/price/",
    component: PriceHarness,
  },
  "elements/tooltip": {
    title: "Tooltips and toggletips",
    reference: "design/references/shop/elements/tooltip/",
    component: TooltipHarness,
  },
  "elements/code-display": {
    title: "Locker codes",
    reference: "design/references/shop/elements/code-display/",
    component: CodeDisplayHarness,
  },
  "elements/rating-stars": {
    title: "Seller ratings",
    reference: "design/references/shop/elements/rating-stars/",
    component: RatingStarsHarness,
  },
  "components/nav": {
    title: "Navigation",
    reference: "design/references/shop/components/nav/",
    component: NavHarness,
  },
  "components/modal": {
    title: "Modals",
    reference: "design/references/shop/components/modal/",
    component: ModalHarness,
  },
  "components/toast": {
    title: "Toasts",
    reference: "design/references/shop/components/toast/",
    component: ToastHarness,
  },
  "components/item-card": {
    title: "Item cards",
    reference: "design/references/shop/components/item-card/",
    component: ItemCardHarness,
  },
  "components/filter-bar": {
    title: "Filter bar",
    reference: "design/references/shop/components/filter-bar/",
    component: FilterBarHarness,
  },
  "components/tabs-segmented": {
    title: "Tabs and segmented controls",
    reference: "design/references/shop/components/tabs-segmented/",
    component: TabsSegmentedHarness,
  },
  "components/form-layout": {
    title: "Form layout",
    reference: "design/references/shop/components/form-layout/",
    component: FormLayoutHarness,
  },
  "components/stepper": {
    title: "Stepper",
    reference: "design/references/shop/components/stepper/",
    component: StepperHarness,
  },
  "components/state-block": {
    title: "State blocks",
    reference: "design/references/shop/components/state-block/",
    component: StateBlockHarness,
  },
};
