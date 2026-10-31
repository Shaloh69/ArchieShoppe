/**
 * Security fix, 2026-11-01: an order's personalCode is the buyer's credential (POST
 * /api/orders/verify-personal-code with it opens the order's locker: the pickup while HELD,
 * the return while REFUND_REQUESTED), and the seller's reads of their own sales returned it:
 * GET /api/orders/my/sales, GET /api/orders/:id and GET /api/refunds/:id. A seller could open
 * the locker and take back an item the buyer had paid for. The buyer gets their code from the
 * order they create, their purchases, the order and their refund; admins still see it.
 * The mirror of utils/sellerCode.ts. qa/tests/api-audit/personal-code-exposure.spec.ts.
 */
export function withoutPersonalCode<T extends { personalCode?: unknown }>(order: T): Omit<T, 'personalCode'> {
  const { personalCode: _hidden, ...rest } = order;
  return rest;
}
