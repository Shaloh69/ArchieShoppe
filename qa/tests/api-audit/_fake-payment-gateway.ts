import http from 'node:http';

/**
 * A local stand-in for EngiRent's shared PayMongo gateway (engirent-pay-live), for
 * payment-gateway.spec.ts. Phase 5C G5.
 *
 * It speaks the REAL contract, read from EngiRent's server/payment_gateway/src/app.ts and
 * paymongo.ts at commit d921f3f, including the parts that bite: Bearer token on everything
 * except /health, https-only success/cancel URLs, a peso amount with at most 2 decimals and a
 * ₱100,000 ceiling, `{state, amount, paymentId, referenceNo, livemode}` on read-back, and a
 * 409 when a checkout's livemode doesn't match the gateway. A fake that were more lenient than
 * the real gateway would let the API pass here and fail in production.
 *
 * The test steers it through /_control: how /health answers, and what PayMongo "says" about
 * each checkout. Nothing here touches PayMongo or moves money.
 */

export type HealthMode = 'ok' | 'asleep' | 'wrong-mode' | 'refuse';

interface FakeCheckout {
  id: string;
  amount: number;
  state: 'open' | 'paid' | 'expired';
  livemode: boolean;
  metadata: Record<string, string>;
  successUrl: string;
}

export interface FakeGateway {
  url: string;
  token: string;
  setHealth(mode: HealthMode): void;
  setCheckout(id: string, patch: Partial<Pick<FakeCheckout, 'state' | 'amount' | 'livemode'>>): void;
  checkouts(): FakeCheckout[];
  calls(): Array<{ method: string; path: string; authorized: boolean }>;
  close(): Promise<void>;
}

class BadRequest extends Error {}

function readBody(req: http.IncomingMessage): Promise<string> {
  return new Promise((resolve) => {
    let b = '';
    req.on('data', (c) => (b += c));
    req.on('end', () => resolve(b));
  });
}

function send(res: http.ServerResponse, status: number, body: unknown) {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(body));
}

/** The real gateway's checks (app.ts amount/str/httpsUrl), not looser ones. */
function validateCheckout(b: Record<string, unknown>) {
  const amount = b.amount;
  if (typeof amount !== 'number' || !Number.isFinite(amount)) throw new BadRequest('amount must be a number of pesos');
  if (amount <= 0) throw new BadRequest('amount must be more than zero');
  if (amount > 100_000) throw new BadRequest('amount is above the 100000 peso limit');
  if (Math.abs(amount * 100 - Math.round(amount * 100)) > 1e-6) throw new BadRequest('amount has more than 2 decimals');
  for (const f of ['name', 'description', 'successUrl', 'cancelUrl']) {
    if (typeof b[f] !== 'string' || !(b[f] as string).trim()) throw new BadRequest(`${f} is required`);
  }
  for (const f of ['successUrl', 'cancelUrl']) {
    let u: URL;
    try {
      u = new URL(b[f] as string);
    } catch {
      throw new BadRequest(`${f} must be a URL`);
    }
    if (u.protocol !== 'https:') throw new BadRequest(`${f} must be https`);
  }
  return amount;
}

export async function startFakeGateway(port: number, token: string): Promise<FakeGateway> {
  let health: HealthMode = 'ok';
  const checkouts = new Map<string, FakeCheckout>();
  const calls: Array<{ method: string; path: string; authorized: boolean }> = [];
  let n = 0;

  const server = http.createServer(async (req, res) => {
    const path = (req.url ?? '/').split('?')[0];
    const authorized = req.headers.authorization === `Bearer ${token}`;
    if (!path.startsWith('/_control')) calls.push({ method: req.method ?? '', path, authorized });

    if (req.method === 'GET' && path === '/health') {
      if (health === 'asleep') return send(res, 503, { error: 'service waking' }); // Render while booting
      if (health === 'refuse') return send(res, 404, { error: 'not found' });
      const live = health !== 'wrong-mode';
      return send(res, 200, { ok: true, mode: live ? 'live' : 'sandbox', keyMode: live ? 'live' : 'test', webhookConfigured: true, version: 'fake', uptimeS: 1 });
    }

    if (!authorized) return send(res, 401, { error: 'unauthorized' });

    try {
      if (req.method === 'POST' && path === '/checkouts') {
        const b = JSON.parse((await readBody(req)) || '{}');
        const amount = validateCheckout(b);
        const id = `cs_fake${Date.now().toString(36)}${(++n).toString(36)}`;
        checkouts.set(id, { id, amount, state: 'open', livemode: true, metadata: b.metadata ?? {}, successUrl: b.successUrl });
        return send(res, 201, { checkoutUrl: `https://checkout.paymongo.com/${id}`, checkoutId: id });
      }
      const m = path.match(/^\/checkouts\/([A-Za-z0-9_]{3,100})$/);
      if (req.method === 'GET' && m) {
        const c = checkouts.get(m[1]);
        if (!c) return send(res, 502, { error: 'PayMongo refused the request', paymongoStatus: 404 });
        if (c.livemode !== true) return send(res, 409, { error: `checkout livemode=${c.livemode} does not match the live gateway` });
        const paid = c.state === 'paid';
        return send(res, 200, {
          state: c.state,
          amount: c.amount,
          livemode: c.livemode,
          ...(paid ? { paymentId: `pay_${c.id.slice(3)}`, referenceNo: `REF${c.id.slice(-6).toUpperCase()}` } : {}),
        });
      }
      return send(res, 404, { error: 'not found' });
    } catch (err) {
      if (err instanceof BadRequest) return send(res, 400, { error: err.message });
      return send(res, 400, { error: 'body is not valid JSON' });
    }
  });

  await new Promise<void>((resolve) => server.listen(port, '127.0.0.1', resolve));

  return {
    url: `http://127.0.0.1:${port}`,
    token,
    setHealth: (mode) => (health = mode),
    setCheckout: (id, patch) => {
      const c = checkouts.get(id);
      if (!c) throw new Error(`fake gateway: no checkout ${id}`);
      Object.assign(c, patch);
    },
    checkouts: () => [...checkouts.values()],
    calls: () => [...calls],
    close: () => new Promise<void>((resolve) => server.close(() => resolve())),
  };
}
