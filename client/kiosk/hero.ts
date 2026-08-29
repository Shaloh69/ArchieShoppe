import { heroui } from "@heroui/theme";
import { heroColors } from "@unithrift/design-system/heroui-colors";

/**
 * HeroUI theme — Phase 1.
 *
 * HeroUI generates its own CSS variables from this config, entirely separately from the
 * @theme tokens. Before Phase 1 each app hardcoded its own palette here (shop: Shopee
 * coral, admin: Tailwind blue, kiosk: its own), which is why every Input, Button and Chip
 * kept rendering off-brand no matter what the tokens said.
 *
 * The colours now come from packages/design-system/heroui-colors.ts, which is GENERATED
 * from the same anchors as tokens.css by build-palette.py — so the component library and
 * the utility tokens cannot drift apart, and both are covered by the same WCAG gate.
 *
 * Dark mode is deliberately absent. Phase 1 §1.1 decided the buyer/seller app does not
 * need it in v1 and the kiosk never will (it is a fixed physical screen in a fixed room).
 */
export default heroui({
  defaultTheme: "light",
  themes: {
    light: {
      extend: "light",
      colors: heroColors,
    },
  },
});
