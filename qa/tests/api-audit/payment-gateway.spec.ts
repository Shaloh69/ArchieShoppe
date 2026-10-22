import { test, expect, type APIRequestContext } from '@playwright/test';
import { spawn, execSync, type ChildProcess } from 'node:child_process';
import crypto from 'node:crypto';
import path from 'node:path';
import { API_URL, authHeaders } from './_helpers';
import { startFakeGateway, type FakeGateway } from './_fake-payment-gateway';

/**
 * Phase 5C G5 — top-ups through EngiRent's shared PayMongo gateway
 * (docs/decisions/paymongo-shared-gateway.md), against a LOCAL fake gateway that speaks the
 * real contract (_fake-payment-gateway.ts). Nothing here reaches PayMongo or moves money.
 *
 * The main dev API (3001) stays MANUAL. This spec starts a second API on 3005 with
 * PAYMENT_MODE=PAYMONGO pointed at the fake on 3008, on the same dev DB, and stops both
 * afterwards by their own PIDs. Throwaway accounts register through 3001 (same DB and JWT
 * secret, so their tokens work on 3005 too).
 *
 * What it pins, the properties that matter for money:
 *   - a checkout credits nothing until PayMongo (the fake) says paid
 *   - paid for the SAME amount → credited exactly once by the poller, however many polls
 *   - paid for a DIFFERENT amount → never credited, marked for review
 *   - expired → failed, nothing credited
 *   - a gateway in the wrong mode, or refusing → the manual fallback, no checkout
 *   - asleep → 503 PAYMENT_SERVICE_WAKING with no row, then the manual fallback after 90 s
 *   - success/cancel URLs must point back at the shop
 *   - every gateway call carries the bearer token; asking for options pre-wakes it
 */

const PAY_PORT = 3005;
const GW_PORT = 3008;
const PAY_API = `http://localhost:${PAY_PORT}`;
const SHOP = 'https://shop.unithrift.test'; // https: the real gateway refuses anything else
const TOKEN = crypto.randomBytes(32).toString('hex');
const REPO = path.resolve(__dirname, '../../..');

test.describe.configure({ mode: 'serial' });

let gw: FakeGateway;
let api: ChildProcess | null = null;
const apiLog: string[] = [];
const manualIdsToReject: string[] = [];

async function waitForHealth(url: string, ms: number) {
  const until = Date.now() + ms;
  while (Date.now() < until) {
    try {
      const r = await fetch(url);
      if (r.ok) return;
    } catch {
      /* not up yet */
    }
    await new Promise((r) => setTimeout(r, 1000));
  }
  throw new Error(`API on ${PAY_PORT} did not come up. Last log lines:\n${apiLog.slice(-25).join('')}`);
}

test.beforeAll(async () => {
  test.setTimeout(240_000);
  gw = await startFakeGateway(GW_PORT, TOKEN);
  api = spawn('npm', ['run', 'dev', '--prefix', 'server'], {
    cwd: REPO,
    shell: true,
    env: {
      ...process.env,
      PORT: String(PAY_PORT),
      PAYMENT_MODE: 'PAYMONGO',
      PAYMENT_GATEWAY_URL: gw.url,
      PAYMENT_GATEWAY_TOKEN: TOKEN,
      PAYMENT_GATEWAY_MODE: 'live',
      CLIENT_URL: `http://localhost:3000,${SHOP}`,
      RATE_LIMIT_DISABLED: '1',
    },
  });
  api.stdout?.on('data', (d) => apiLog.push(String(d)));
  api.stderr?.on('data', (d) => apiLog.push(String(d)));
  await waitForHealth(`${PAY_API}/api/health`, 200_000);
});

test.afterAll(async ({ request }) => {
  test.setTimeout(60_000);
  // Leave nothing behind: open checkouts expire (the poller marks them failed), and manual
  // fallback requests are rejected, so no admin queue or visual baseline sees this spec.
  for (const c of gw?.checkouts() ?? []) if (c.state === 'open') gw.setCheckout(c.id, { state: 'expired' });
  await new Promise((r) => setTimeout(r, 7_000));
  if (manualIdsToReject.length) {
    const admin = await authHeaders(request, 'admin');
    for (const id of manualIdsToReject) {
      await request.post(`${API_URL}/api/wallet/admin/top-ups/${id}/reject`, {
        headers: admin,
        data: { adminNotes: 'payment-gateway.spec.ts cleanup (fallback request, no money sent)' },
        failOnStatusCode: false,
      });
    }
  }
  if (api?.pid) {
    try {
      execSync(`taskkill /PID ${api.pid} /T /F`, { stdio: 'ignore' }); // this spec's own PID tree only
    } catch {
      /* already gone */
    }
  }
  await gw?.close();
});

async function throwaway(request: APIRequestContext) {
  const email = `gw-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@demo.uclm.edu.ph`;
  const password = 'Demo1234!';
  const reg = await request.post(`${API_URL}/api/auth/register`, {
    data: { email, password, fullName: 'Gateway Audit' },
    failOnStatusCode: false,
  });
  expect(reg.status()).toBeLessThan(300);
  const login = await request.post(`${API_URL}/api/auth/login`, { data: { email, password } });
  return { Authorization: `Bearer ${(await login.json()).accessToken}` };
}

async function balance(request: APIRequestContext, headers: Record<string, string>) {
  const res = await request.get(`${PAY_API}/api/wallet/balance`, { headers });
  return Number((await res.json()).balance);
}

function topUp(request: APIRequestContext, headers: Record<string, string>, pesos: number, urls?: { success: string; cancel: string }) {
  return request.post(`${PAY_API}/api/wallet/top-up`, {
    headers,
    data: {
      amount: pesos * 100,
      successUrl: urls?.success ?? `${SHOP}/wallet?topup=return`,
      cancelUrl: urls?.cancel ?? `${SHOP}/wallet?topup=cancel`,
    },
    failOnStatusCode: false,
  });
}

async function myTopUp(request: APIRequestContext, headers: Record<string, string>, id: string) {
  return (await (await request.get(`${PAY_API}/api/wallet/top-ups/${id}`, { headers })).json()) as { status: string };
}

test('asking for payment options pre-wakes the gateway and says the gateway is active', async ({ request }) => {
  gw.setHealth('ok');
  const user = await throwaway(request);
  const before = gw.calls().filter((c) => c.path === '/health').length;
  const res = await request.get(`${PAY_API}/api/wallet/payment-options`, { headers: user });
  expect(res.status()).toBe(200);
  const body = await res.json();
  expect(body.mode).toBe('PAYMONGO');
  expect(body.gatewayActive).toBe(true);
  await expect.poll(() => gw.calls().filter((c) => c.path === '/health').length, { timeout: 5_000 }).toBeGreaterThan(before);
});

test('a top-up creates a checkout and a pending row, and credits nothing yet', async ({ request }) => {
  gw.setHealth('ok');
  const user = await throwaway(request);
  const res = await topUp(request, user, 150);
  expect(res.status()).toBe(201);
  const body = await res.json();
  expect(body).toMatchObject({ paymentMode: 'PAYMONGO', status: 'pending', amount: 150 });
  expect(body.checkoutUrl).toMatch(/^https:\/\/checkout\.paymongo\.com\//);

  const c = gw.checkouts().find((x) => x.id === body.checkoutSessionId);
  expect(c, 'the fake gateway received the checkout').toBeTruthy();
  expect(c!.amount, 'pesos, not centavos, cross the gateway boundary').toBe(150);
  expect(c!.metadata.app).toBe('unithrift');
  expect(gw.calls().filter((x) => x.path !== '/health').every((x) => x.authorized), 'every gateway call carries the token').toBe(true);

  await new Promise((r) => setTimeout(r, 6_000)); // one poll tick while still open
  expect(await balance(request, user)).toBe(0);
  expect((await myTopUp(request, user, body.id)).status).toBe('pending');
});

test('paid for the same amount: credited exactly once by the poller', async ({ request }) => {
  gw.setHealth('ok');
  const user = await throwaway(request);
  const body = await (await topUp(request, user, 250)).json();
  gw.setCheckout(body.checkoutSessionId, { state: 'paid' });

  await expect.poll(() => balance(request, user), { timeout: 20_000 }).toBe(250);
  expect((await myTopUp(request, user, body.id)).status).toBe('paid');

  // Several more poll ticks with PayMongo still saying "paid": still one credit.
  await new Promise((r) => setTimeout(r, 12_000));
  expect(await balance(request, user)).toBe(250);
  const tx = await (await request.get(`${PAY_API}/api/wallet/transactions`, { headers: user })).json();
  const credits = tx.transactions.filter((t: { type: string; referenceId: string }) => t.type === 'TOP_UP' && t.referenceId === body.checkoutSessionId);
  expect(credits.length, 'exactly one ledger row for this checkout').toBe(1);
});

test('five simultaneous admin re-checks of a paid top-up credit exactly once', async ({ request }) => {
  // The race the claim-then-credit transaction exists for. The poller alone never creates
  // it (one pass at a time, and it only selects pending rows), which is why mutation M2
  // (claiming without the pending condition) survived until this test existed.
  gw.setHealth('ok');
  const user = await throwaway(request);
  const admin = await authHeaders(request, 'admin');
  const body = await (await topUp(request, user, 180)).json();
  gw.setCheckout(body.checkoutSessionId, { state: 'paid' });

  const results = await Promise.all(
    Array.from({ length: 5 }, () =>
      request.post(`${PAY_API}/api/wallet/admin/top-ups/${body.id}/recheck`, { headers: admin, failOnStatusCode: false }),
    ),
  );
  for (const r of results) expect(r.status()).toBe(200);
  const outcomes = await Promise.all(results.map(async (r) => (await r.json()).outcome as string));
  expect(outcomes.filter((o) => o === 'credited').length, `outcomes: ${outcomes.join(', ')}`).toBeLessThanOrEqual(1);

  await new Promise((r) => setTimeout(r, 7_000)); // and the poller joins in
  expect(await balance(request, user)).toBe(180);
});

test('a non-admin cannot trigger a re-check', async ({ request }) => {
  gw.setHealth('ok');
  const user = await throwaway(request);
  const body = await (await topUp(request, user, 100)).json();
  const res = await request.post(`${PAY_API}/api/wallet/admin/top-ups/${body.id}/recheck`, { headers: user, failOnStatusCode: false });
  expect(res.status()).toBe(403);
});

test('paid for a different amount: never credited, marked for review', async ({ request }) => {
  gw.setHealth('ok');
  const user = await throwaway(request);
  const body = await (await topUp(request, user, 300)).json();
  gw.setCheckout(body.checkoutSessionId, { state: 'paid', amount: 3 });

  await expect.poll(async () => (await myTopUp(request, user, body.id)).status, { timeout: 20_000 }).toBe('review');
  expect(await balance(request, user)).toBe(0);

  const admin = await authHeaders(request, 'admin');
  const svc = await (await request.get(`${PAY_API}/api/wallet/admin/payment-service`, { headers: admin })).json();
  expect(svc.topUps.review).toBeGreaterThanOrEqual(1);
});

test('expired unpaid: marked failed, nothing credited', async ({ request }) => {
  gw.setHealth('ok');
  const user = await throwaway(request);
  const body = await (await topUp(request, user, 120)).json();
  gw.setCheckout(body.checkoutSessionId, { state: 'expired' });
  await expect.poll(async () => (await myTopUp(request, user, body.id)).status, { timeout: 20_000 }).toBe('failed');
  expect(await balance(request, user)).toBe(0);
});

test('success/cancel URLs must point back at the shop', async ({ request }) => {
  gw.setHealth('ok');
  const user = await throwaway(request);
  const before = gw.checkouts().length;
  const res = await topUp(request, user, 100, { success: 'https://evil.example/ok', cancel: `${SHOP}/wallet` });
  expect(res.status()).toBe(400);
  expect(gw.checkouts().length, 'no checkout was created').toBe(before);
});

for (const [mode, why] of [
  ['wrong-mode', 'a gateway reporting sandbox/test'],
  ['refuse', 'a gateway whose /health answers 404'],
] as const) {
  test(`${why}: manual fallback, no checkout`, async ({ request }) => {
    gw.setHealth(mode);
    const user = await throwaway(request);
    const before = gw.checkouts().length;
    const res = await topUp(request, user, 200);
    expect(res.status()).toBe(201);
    const body = await res.json();
    manualIdsToReject.push(body.id);
    expect(body.fallback).toBe(true);
    expect(body.paymentMode).toBe('MANUAL');
    expect(body.checkoutUrl).toBeNull();
    expect(gw.checkouts().length, 'fail closed: no checkout on a gateway we do not trust').toBe(before);
    expect(await balance(request, user)).toBe(0);
    gw.setHealth('ok');
  });
}

test('asleep: 503 PAYMENT_SERVICE_WAKING with no row, then the manual fallback after 90 s', async ({ request }) => {
  test.setTimeout(180_000);
  gw.setHealth('asleep');
  const user = await throwaway(request);

  const first = await topUp(request, user, 100);
  expect(first.status()).toBe(503);
  const w = await first.json();
  expect(w.code).toBe('PAYMENT_SERVICE_WAKING');
  expect(w.message).toContain('up to a minute');
  const rows = await (await request.get(`${PAY_API}/api/wallet/payments`, { headers: user })).json();
  expect(rows.total, 'a waking gateway records nothing').toBe(0);

  await new Promise((r) => setTimeout(r, 91_000));
  const later = await topUp(request, user, 100);
  expect(later.status()).toBe(201);
  const fb = await later.json();
  manualIdsToReject.push(fb.id);
  expect(fb.fallback).toBe(true);

  // Awake again: the clock resets and the next top-up is a checkout.
  gw.setHealth('ok');
  const again = await topUp(request, user, 100);
  expect(again.status()).toBe(201);
  expect((await again.json()).paymentMode).toBe('PAYMONGO');
});

test('the old webhook route refuses everything, so no payload can credit a wallet', async ({ request }) => {
  const res = await request.post(`${PAY_API}/api/webhooks/paymongo`, {
    headers: { 'Content-Type': 'application/json', 'paymongo-signature': `t=${Math.floor(Date.now() / 1000)},te=x,li=x` },
    data: { data: { attributes: { type: 'checkout_session.payment.paid', data: { id: 'cs_forged' } } } },
    failOnStatusCode: false,
  });
  expect(res.status()).toBe(503);
});
