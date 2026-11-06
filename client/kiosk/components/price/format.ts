// Kiosk copy of formatPeso from client/shop/components/price/price.tsx (per-app copies of the template,
// docs/decisions/one-template-shop-kiosk-revamp.md).
// Reference: design/references/elements/price/
//
// Always the centavos, so a ₱106.92 charge never reads "₱107" (the shop's 2026-10-31 money-display fix; the kiosk's old
// lib/unithrift-format peso() still rounds to the whole peso and goes away as each screen is rebuilt). Every amount is the
// API's, never recomputed here.
const PESO = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export const formatPeso = (n: number) => PESO.format(n);
