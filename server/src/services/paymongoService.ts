import { z } from 'zod';
import { prisma } from '../config/db';
import { env } from '../config/env';
import { createAuditLog } from '../utils/audit';
import { log } from '../utils/logger';
import {
  assertGatewayMode,
  createCheckout,
  GatewayWaking,
  getCheckout,
  wakingTooLong,
} from './paymentGateway';

/**
 * Wallet top-ups through EngiRent's shared PayMongo gateway (owner ruling 2026-10-22,
 * docs/decisions/paymongo-shared-gateway.md). This file used to call api.paymongo.com
 * directly with its own key and confirm by webhook; that path could never work behind a
 * rotating quick tunnel, and it is gone. No PayMongo key lives in this API any more.
 *
 * Rows: the existing paymongo_payments table, paymentMethod 'gateway', the PayMongo
 * checkout id in checkoutSessionId (no schema change). Statuses: pending → paid (credited),
 * failed (the checkout expired unpaid), or review (PayMongo says paid but the amount does not
 * match: never credited, a person decides).
 */

export const GATEWAY_METHOD = 'gateway';

/** Same amount rules as the manual request (₱100–₱10,000, in centavos). */
export const topUpSchema = z.object({
  amount: z.number().int().min(10000, 'Minimum top-up is ₱100').max(1000000, 'Max ₱10,000 per top-up'),
  successUrl: z.string().url(),
  cancelUrl: z.string().url(),
});

/** At most this many checkouts per user per hour: each one is a real PayMongo session. */
const MAX_CHECKOUTS_PER_HOUR = 5;

function httpError(status: number, message: string) {
  return Object.assign(new Error(message), { status });
}

/**
 * The success/cancel URLs come from the shop, so they must point back at one of this API's
 * own client origins (CLIENT_URL), not anywhere a request body says.
 */
function ownOrigin(url: string): boolean {
  try {
    const origin = new URL(url).origin;
    return env.CLIENT_URL.split(',').map((o) => o.trim().replace(/\/+$/, '')).includes(origin);
  } catch {
    return false;
  }
}

export type GatewayTopUpOutcome =
  | { kind: 'checkout'; body: { id: string; checkoutSessionId: string; checkoutUrl: string; amount: number; paymentMode: 'PAYMONGO'; status: 'pending' } }
  | { kind: 'waking'; message: string }
  | { kind: 'fallback'; reason: string };

/**
 * Start a top-up on the gateway, EngiRent's order of checks: gateway health and mode BEFORE
 * recording anything. Asleep under 90 s → 'waking' (no row). Asleep longer, wrong mode,
 * unreachable, or PayMongo refusing → 'fallback': the caller takes a manual GCash request
 * instead, so the user always has a way to pay.
 */
export async function startGatewayTopUp(
  userId: string,
  data: z.infer<typeof topUpSchema>,
): Promise<GatewayTopUpOutcome> {
  if (!ownOrigin(data.successUrl) || !ownOrigin(data.cancelUrl)) {
    throw httpError(400, 'successUrl and cancelUrl must point back to the UniThrift shop');
  }

  const recent = await prisma.paymongoPayment.count({
    where: { userId, paymentMethod: GATEWAY_METHOD, createdAt: { gte: new Date(Date.now() - 60 * 60 * 1000) } },
  });
  if (recent >= MAX_CHECKOUTS_PER_HOUR) {
    throw httpError(429, 'Too many top-up attempts in the last hour. Please finish or wait for the ones you started.');
  }

  try {
    await assertGatewayMode();
  } catch (err) {
    if (err instanceof GatewayWaking && !wakingTooLong()) {
      return { kind: 'waking', message: err.message };
    }
    const reason =
      err instanceof GatewayWaking ? 'the payment service has not woken for 90 s' : (err as Error).message;
    log.sys.error(`[PAYMENT] ${reason}. Using the manual fallback.`);
    return { kind: 'fallback', reason };
  }

  const amount = data.amount / 100;
  let checkout: { checkoutUrl: string; checkoutId: string };
  try {
    checkout = await createCheckout({
      amount,
      name: 'UniThrift wallet top-up',
      description: `UniThrift wallet top-up ₱${amount}`,
      successUrl: data.successUrl,
      cancelUrl: data.cancelUrl,
      metadata: { app: 'unithrift', userId },
    });
  } catch (err) {
    const reason = `the payment service refused the checkout (${(err as Error).message})`;
    log.sys.error(`[PAYMENT] ${reason}. Using the manual fallback.`);
    return { kind: 'fallback', reason };
  }

  const row = await prisma.paymongoPayment.create({
    data: {
      userId,
      checkoutSessionId: checkout.checkoutId,
      amount,
      status: 'pending',
      paymentMethod: GATEWAY_METHOD,
    },
  });

  return {
    kind: 'checkout',
    body: {
      id: row.id,
      checkoutSessionId: row.checkoutSessionId,
      checkoutUrl: checkout.checkoutUrl,
      amount,
      paymentMode: 'PAYMONGO',
      status: 'pending',
    },
  };
}

export type ConfirmOutcome = 'credited' | 'already' | 'open' | 'expired' | 'amount_mismatch' | 'mode_mismatch';

/**
 * Ask the gateway about one pending gateway top-up and act on PayMongo's answer. The ONLY
 * place a gateway top-up is credited. EngiRent's one confirm rule: PayMongo says paid, for
 * the SAME amount, in the expected mode. The claim (pending → paid) and the credit commit
 * together in one transaction, so racing polls credit exactly once, and a failure between
 * the two can't leave a "paid" row with no money (the old webhook path could).
 */
export async function confirmGatewayTopUp(row: {
  id: string;
  userId: string;
  checkoutSessionId: string;
  amount: { toNumber(): number };
}): Promise<ConfirmOutcome> {
  const cs = await getCheckout(row.checkoutSessionId);
  const amount = row.amount.toNumber();

  if (cs.livemode !== (env.PAYMENT_GATEWAY_MODE === 'live')) {
    log.sys.error(`[PAYMENT] checkout ${row.checkoutSessionId}: livemode=${cs.livemode} does not match ${env.PAYMENT_GATEWAY_MODE}; not credited`);
    return 'mode_mismatch';
  }

  if (cs.state === 'expired') {
    await prisma.paymongoPayment.updateMany({
      where: { id: row.id, paymentMethod: GATEWAY_METHOD, status: 'pending' },
      data: { status: 'failed', completedAt: new Date() },
    });
    return 'expired';
  }
  if (cs.state !== 'paid') return 'open';

  // Compare in centavos: Decimal(10,2) vs PayMongo's integer centavos / 100.
  if (Math.round(cs.amount * 100) !== Math.round(amount * 100)) {
    const flagged = await prisma.paymongoPayment.updateMany({
      where: { id: row.id, paymentMethod: GATEWAY_METHOD, status: 'pending' },
      data: { status: 'review' },
    });
    if (flagged.count > 0) {
      log.sys.error(`[PAYMENT] checkout ${row.checkoutSessionId}: PayMongo says paid ₱${cs.amount}, expected ₱${amount}. NOT credited; marked for review.`);
      await createAuditLog('ORDER', row.userId, row.checkoutSessionId, 'TOP_UP_AMOUNT_MISMATCH', {
        expected: amount,
        paid: cs.amount,
        paymentId: cs.paymentId ?? null,
      });
    }
    return 'amount_mismatch';
  }

  const credited = await prisma.$transaction(async (tx) => {
    const claimed = await tx.paymongoPayment.updateMany({
      where: { id: row.id, paymentMethod: GATEWAY_METHOD, status: 'pending' },
      data: { status: 'paid', completedAt: new Date() },
    });
    if (claimed.count === 0) return false;
    await tx.user.update({ where: { id: row.userId }, data: { walletBalance: { increment: amount } } });
    await tx.walletTransaction.create({
      data: {
        userId: row.userId,
        type: 'TOP_UP',
        amount,
        referenceId: row.checkoutSessionId,
        description: `Wallet top-up ₱${amount} via PayMongo${cs.referenceNo ? ` (ref ${cs.referenceNo})` : ''}`,
      },
    });
    return true;
  });
  if (!credited) return 'already';

  await createAuditLog('ORDER', row.userId, row.checkoutSessionId, 'WALLET_TOP_UP', {
    amount,
    method: GATEWAY_METHOD,
    paymentId: cs.paymentId ?? null,
    referenceNo: cs.referenceNo ?? null,
  });
  return 'credited';
}

// ─── Payment history ───────────────────────────────────────────────────────────

export async function getPaymentHistory(userId: string, page = 1, limit = 20) {
  const skip = (page - 1) * limit;
  const [total, payments] = await Promise.all([
    prisma.paymongoPayment.count({ where: { userId } }),
    prisma.paymongoPayment.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
  ]);
  return { total, page, limit, payments };
}

/** One top-up of the caller's own, for the shop's "Confirming…" screen. */
export async function getMyTopUp(userId: string, id: string) {
  const row = await prisma.paymongoPayment.findFirst({ where: { id, userId } });
  if (!row) throw httpError(404, 'Top-up not found');
  return {
    id: row.id,
    status: row.status,
    amount: row.amount.toNumber(),
    paymentMethod: row.paymentMethod,
    createdAt: row.createdAt,
    completedAt: row.completedAt,
  };
}
