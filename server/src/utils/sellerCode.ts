/**
 * Security fix, 2026-10-26: the public browse list and item detail returned every ACTIVE
 * item's sellerCode, and POST /api/items/verify-seller-code with that code unlocks the
 * slot holding the item. Anyone could read a code and open a locker with an item for sale
 * in it. The wishlist leaked it the same way, and a buyer's own order/refund did too (an
 * approved refund puts the item back to ACTIVE). Used on all five. The seller still gets
 * their code from getMyListings and the create response, the only places a client reads it.
 */
export function withoutSellerCode<T extends { sellerCode?: unknown }>(item: T): Omit<T, 'sellerCode'> {
  const { sellerCode: _hidden, ...rest } = item;
  return rest;
}
