import { prisma } from '../config/db';
import { log } from '../utils/logger';
import { gatewayConfigured } from './paymentGateway';
import { confirmGatewayTopUp, GATEWAY_METHOD } from './paymongoService';

/**
 * Confirms gateway top-ups by asking the shared gateway (docs/decisions/
 * paymongo-shared-gateway.md). This is UniThrift's ONLY confirmation path: the shared
 * gateway forwards PayMongo webhooks to EngiRent's API, not here. It is EngiRent's primary
 * path too (its webhook only makes confirmation faster).
 *
 * Cadence, as EngiRent: every pending row every 5 s for its first 2 hours, then every
 * 5 minutes, and nothing after 24 hours. A row that old stays `pending` for a person to
 * check; the poller never decides a payment failed just because it stopped looking.
 *
 * Runs whenever a gateway is configured, even under PAYMENT_MODE=MANUAL: switching NEW
 * payments off must not strand money a user already paid.
 */

const FAST_MS = 5_000;
const SLOW_MS = 5 * 60_000;
const FAST_WINDOW_MS = 2 * 60 * 60_000;
const GIVE_UP_MS = 24 * 60 * 60_000;

let running = false;
let lastSlowSweep = 0;

/** One pass. Exported for tests and for the admin "check now" path; never throws. */
export async function pollOnce(now = Date.now()): Promise<Record<string, number>> {
  const counts: Record<string, number> = {};
  if (!gatewayConfigured() || running) return counts;
  running = true;
  try {
    const slowDue = now - lastSlowSweep >= SLOW_MS;
    if (slowDue) lastSlowSweep = now;
    const rows = await prisma.paymongoPayment.findMany({
      where: {
        paymentMethod: GATEWAY_METHOD,
        status: 'pending',
        createdAt: { gte: new Date(now - (slowDue ? GIVE_UP_MS : FAST_WINDOW_MS)) },
      },
      orderBy: { createdAt: 'asc' },
      take: 50,
    });
    for (const row of rows) {
      try {
        const outcome = await confirmGatewayTopUp(row);
        counts[outcome] = (counts[outcome] ?? 0) + 1;
        if (outcome === 'credited') {
          log.sys.ok(`[PAYMENT] top-up ${row.checkoutSessionId} ₱${row.amount.toNumber()} confirmed by PayMongo and credited`);
        }
      } catch (err) {
        // The gateway asleep or unreachable: try again next tick. Nothing changes on a failure.
        counts.error = (counts.error ?? 0) + 1;
        const status = (err as { response?: { status?: number } })?.response?.status;
        if (status !== undefined && status < 500) {
          log.sys.warn(`[PAYMENT] gateway answered ${status} for ${row.checkoutSessionId}`);
        }
      }
    }
  } catch (err) {
    log.sys.error('[PAYMENT] poller pass failed', err);
  } finally {
    running = false;
  }
  return counts;
}

let timer: NodeJS.Timeout | null = null;

export function startPaymentPoller(): void {
  if (timer || !gatewayConfigured()) return;
  timer = setInterval(() => void pollOnce(), FAST_MS);
  timer.unref();
  log.sys.info('[PAYMENT] gateway poller started (5 s, slow sweep every 5 min, up to 24 h)');
}
