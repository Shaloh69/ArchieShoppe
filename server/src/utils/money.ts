/**
 * A price and its service fee in whole centavos, so the total a buyer is shown is the total they
 * are charged, to the centavo (fixed 2026-10-31, docs/decisions/sale-payout-at-purchase-price.md).
 *
 * Before, the item list computed ceil(price × (1 + rate) × 100) and the order computed
 * ceil(price × rate × 100) and added it, both in floating point: ₱200 at 10 % showed ₱220.01
 * (200 × 1.1 is 220.00000000000003) and charged ₱220.00; ₱150 at 7 % charged a ₱10.51 fee
 * (150 × 0.07 is 10.500000000000002). The fee still rounds up to the next centavo, as before.
 */
export function priceWithFee(base: number, feeRate: number) {
  const baseCents = Math.round(base * 100);
  // Float noise is rounded away first (to a millionth of a centavo), then the fee rounds up.
  const feeCents = Math.ceil(Math.round(baseCents * feeRate * 1e6) / 1e6);
  return {
    basePrice: baseCents / 100,
    serviceFee: feeCents / 100,
    totalAmount: (baseCents + feeCents) / 100,
  };
}
