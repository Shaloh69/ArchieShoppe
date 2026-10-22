import axios from 'axios';
import { env } from '../config/env';
import { log } from '../utils/logger';

/**
 * EngiRent's shared PayMongo gateway (owner ruling 2026-10-22,
 * docs/decisions/paymongo-shared-gateway.md), from UniThrift's side.
 *
 * The gateway (`engirent-pay-live` on Render) is the only thing that holds a PayMongo key.
 * UniThrift calls three of its routes: GET /health, POST /checkouts, GET /checkouts/:id.
 * Contract read from EngiRent's server/payment_gateway/src/app.ts and paymongo.ts (commit
 * d921f3f); the waking and mode rules below copy EngiRent's own API-side client
 * (server/node_server/src/services/paymentGateway.ts) so the two behave the same.
 *
 * UniThrift never receives PayMongo webhooks: the shared gateway forwards those to EngiRent's
 * API, which answers 404 for a checkout it doesn't know. UniThrift confirms by polling
 * (paymentPoller.ts), which is EngiRent's primary path too.
 */

/** EngiRent's SPEC §5 copy, verbatim, so both products say the same thing. */
export const WAKING_MESSAGE =
  "Connecting to the payment service… This can take up to a minute when it hasn't been used for a while. Please keep this screen open.";

/** The gateway did not answer quickly: it is probably waking up. Nothing was charged. */
export class GatewayWaking extends Error {
  constructor() {
    super(WAKING_MESSAGE);
  }
}

/** The gateway answered but is the wrong one, refused, or isn't configured: fail closed. */
export class GatewayUnavailable extends Error {}

interface Target {
  url: string;
  token: string;
}

function target(): Target | null {
  const url = (env.PAYMENT_GATEWAY_URL ?? '').trim();
  const token = (env.PAYMENT_GATEWAY_TOKEN ?? '').trim();
  if (!url || token.length < 32) return null;
  return { url: url.replace(/\/+$/, ''), token };
}

export function gatewayConfigured(): boolean {
  return target() !== null;
}

/** New top-ups use the gateway only under PAYMENT_MODE=PAYMONGO with a configured gateway. */
export function gatewayActive(): boolean {
  return env.PAYMENT_MODE === 'PAYMONGO' && gatewayConfigured();
}

function need(): Target {
  const t = target();
  if (!t) throw new GatewayUnavailable('The payment gateway is not configured (PAYMENT_GATEWAY_URL / _TOKEN)');
  return t;
}

async function call<T>(method: 'get' | 'post', path: string, data?: unknown, timeout = 20_000): Promise<T> {
  const t = need();
  const res = await axios.request({
    method,
    url: `${t.url}${path}`,
    data,
    timeout,
    headers: { Authorization: `Bearer ${t.token}`, 'Content-Type': 'application/json' },
  });
  return res.data as T;
}

export interface GatewayHealth {
  ok?: boolean;
  mode: string;
  keyMode: string;
  webhookConfigured?: boolean;
  version?: string;
  uptimeS?: number;
}

/**
 * Manual fallback for a sleeping gateway (EngiRent, 2026-10-21: "use the manual for a
 * fallback"). The first request that finds it asleep starts the clock; under 90 s the user
 * is told "Connecting…" and retries; after that, new top-ups go to the manual GCash request
 * until the gateway answers again (any successful /health resets the clock).
 */
export const GATEWAY_WAKE_FALLBACK_MS = 90_000;
let wakingSince: number | null = null;
let lastHealth: { at: number; state: 'awake' | 'waking' | 'unavailable'; detail?: string } | null = null;

/** Note a waking gateway; true once it has been waking for 90 s or more. */
export function wakingTooLong(now = Date.now()): boolean {
  if (wakingSince === null) wakingSince = now;
  return now - wakingSince >= GATEWAY_WAKE_FALLBACK_MS;
}

/** GET /health. Throws GatewayWaking when it doesn't answer in time or answers 5xx. */
export async function health(timeoutMs = 8_000): Promise<GatewayHealth> {
  const t = need();
  try {
    const res = await axios.get(`${t.url}/health`, { timeout: timeoutMs });
    wakingSince = null;
    lastHealth = { at: Date.now(), state: 'awake' };
    return res.data as GatewayHealth;
  } catch (err) {
    const status = (err as { response?: { status?: number } })?.response?.status;
    // Render answers a waking service slowly, or with a 502/503 while it boots.
    if (status === undefined || status >= 500) {
      lastHealth = { at: Date.now(), state: 'waking' };
      throw new GatewayWaking();
    }
    lastHealth = { at: Date.now(), state: 'unavailable', detail: `health answered ${status}` };
    throw new GatewayUnavailable(`The payment gateway's health check answered ${status}`);
  }
}

/**
 * Before any new checkout: the gateway must report the expected mode with the matching
 * kind of key. A URL pointing at the wrong gateway fails closed here and never mixes money.
 */
export async function assertGatewayMode(timeoutMs?: number): Promise<GatewayHealth> {
  const h = await health(timeoutMs);
  const want = env.PAYMENT_GATEWAY_MODE;
  const wantKey = want === 'live' ? 'live' : 'test';
  if (h?.mode !== want || h?.keyMode !== wantKey) {
    const detail = `mode=${h?.mode ?? '?'}, keyMode=${h?.keyMode ?? '?'}`;
    lastHealth = { at: Date.now(), state: 'unavailable', detail: `wrong mode (${detail})` };
    throw new GatewayUnavailable(
      `Payment gateway mode mismatch: expected ${want} but the gateway at PAYMENT_GATEWAY_URL reports ${detail}. No checkout was created.`,
    );
  }
  return h;
}

/**
 * Fire-and-forget wake-up (a free Render service sleeps after 15 min, ~1 min to wake).
 * Called when a top-up is likely (the wallet page asks for payment options), so the gateway
 * is awake by the time the user taps Top up. Never throws, never waits.
 */
export function wake(): void {
  if (!gatewayActive()) return;
  const t = target();
  if (!t) return;
  try {
    void Promise.resolve(axios.get(`${t.url}/health`, { timeout: 90_000 })).catch(() => undefined);
  } catch {
    /* a wake-up must never break the request that triggered it */
  }
}

/** For the admin "Payment service" card: what the last real health check saw. Read-only. */
export function gatewayStatus() {
  return {
    configured: gatewayConfigured(),
    active: gatewayActive(),
    expectedMode: env.PAYMENT_GATEWAY_MODE,
    lastCheck: lastHealth ? { ...lastHealth, at: new Date(lastHealth.at).toISOString() } : null,
    wakingForS: wakingSince === null ? null : Math.round((Date.now() - wakingSince) / 1000),
  };
}

// ── checkouts (pesos in, pesos out; the gateway converts to centavos) ──────────

export async function createCheckout(p: {
  amount: number;
  name: string;
  description: string;
  successUrl: string;
  cancelUrl: string;
  metadata: Record<string, string>;
}): Promise<{ checkoutUrl: string; checkoutId: string }> {
  return call('post', '/checkouts', p);
}

export interface CheckoutState {
  state: 'paid' | 'expired' | 'open';
  /** The checkout's amount in pesos, as PayMongo has it. */
  amount: number;
  paymentId?: string;
  referenceNo?: string;
  livemode: boolean;
}

export async function getCheckout(checkoutId: string): Promise<CheckoutState> {
  return call('get', `/checkouts/${encodeURIComponent(checkoutId)}`, undefined, 15_000);
}

/** Logged once per process so a misconfigured server says so at boot, not at the first payment. */
export function describeGatewayAtBoot(): void {
  if (env.PAYMENT_MODE === 'PAYMONGO') {
    log.sys.info(`Payments: PAYMONGO via the shared gateway (expects ${env.PAYMENT_GATEWAY_MODE}); manual GCash is the fallback`);
  } else if (gatewayConfigured()) {
    log.sys.info('Payments: MANUAL for new top-ups; existing gateway top-ups are still polled');
  } else {
    log.sys.info('Payments: MANUAL (no gateway configured)');
  }
}
