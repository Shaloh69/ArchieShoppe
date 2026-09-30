import { test, expect, type APIRequestContext } from '@playwright/test';
import crypto from 'node:crypto';
import { API_URL, authHeaders } from './_helpers';

/**
 * Manual top-ups (owner ruling 2026-09-19, docs/decisions/manual-payments.md).
 *
 * Under PAYMENT_MODE=MANUAL an admin's click is the only thing that turns a request into
 * wallet balance, and wallet balance is real money. So these tests pin the properties that
 * matter for money, not just the status codes:
 *   - asking for a top-up credits nothing
 *   - approving credits exactly the requested amount, exactly once, even under a race
 *   - rejecting credits nothing, and a decided request cannot be decided again
 *   - the PayMongo webhook cannot be used as a side door to credit a wallet
 *
 * Every test runs against a freshly registered throwaway account, never buyer@demo.com,
 * whose balance other specs and the screenshots depend on.
 */

async function registerThrowaway(request: APIRequestContext) {
  const email = `topup-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@demo.uclm.edu.ph`;
  const password = 'Demo1234!';
  const reg = await request.post(`${API_URL}/api/auth/register`, {
    data: { email, password, fullName: 'Top-up Audit' },
    failOnStatusCode: false,
  });
  expect(reg.status(), 'registering a throwaway account should succeed').toBeLessThan(300);
  const login = await request.post(`${API_URL}/api/auth/login`, { data: { email, password } });
  expect(login.status()).toBe(200);
  const { accessToken } = await login.json();
  return { Authorization: `Bearer ${accessToken}` };
}

async function balanceOf(request: APIRequestContext, headers: Record<string, string>) {
  const res = await request.get(`${API_URL}/api/wallet/balance`, { headers });
  expect(res.status()).toBe(200);
  return Number((await res.json()).balance);
}

/** Ids this worker created, so cleanup never touches another worker's in-flight test. */
const createdHere: string[] = [];

async function requestTopUp(
  request: APIRequestContext,
  headers: Record<string, string>,
  pesos: number,
) {
  const res = await request.post(`${API_URL}/api/wallet/top-up`, {
    headers,
    data: { amount: pesos * 100 },
    failOnStatusCode: false,
  });
  if (res.status() === 201) createdHere.push((await res.json()).id);
  return res;
}

let manualMode = false;

test.beforeAll(async ({ request }) => {
  const headers = await authHeaders(request, 'buyer');
  const res = await request.get(`${API_URL}/api/wallet/payment-options`, { headers });
  expect(res.status()).toBe(200);
  const options = await res.json();
  manualMode = options.mode === 'MANUAL' && Boolean(options.accountNumber);
});

/**
 * Reject whatever this spec left pending. Several tests deliberately leave requests open
 * (the cap test leaves three), and without this every run would add rows to the real admin
 * queue that an admin then has to wade through.
 *
 * Only ids THIS worker created. afterAll runs once per worker under fullyParallel, so a
 * cleanup that swept every `topup-` row rejected another worker's requests mid-test and
 * broke the cap test (its fourth request succeeded because the first three were gone).
 * Already-decided ids just get a harmless 409.
 */
test.afterAll(async ({ request }) => {
  if (!manualMode || createdHere.length === 0) return;
  const admin = await authHeaders(request, 'admin');
  for (const id of createdHere) {
    await request.post(`${API_URL}/api/wallet/admin/top-ups/${id}/reject`, {
      headers: admin,
      data: { adminNotes: 'API audit cleanup' },
      failOnStatusCode: false,
    });
  }
});

test.describe('API audit — manual top-ups (PAYMENT_MODE=MANUAL)', () => {
  test.beforeEach(() => {
    test.skip(
      !manualMode,
      'needs PAYMENT_MODE=MANUAL and PAYMENT_MANUAL_ACCOUNT_NUMBER set in server/.env',
    );
  });

  test('a top-up request returns instructions, no checkout URL, and credits nothing', async ({ request }) => {
    const headers = await registerThrowaway(request);
    const before = await balanceOf(request, headers);

    const res = await requestTopUp(request, headers, 150);
    expect(res.status()).toBe(201);
    const body = await res.json();

    // Explicit null, not a missing field — a client must be able to tell "no checkout by
    // design" apart from "something broke".
    expect(body).toHaveProperty('checkoutUrl', null);
    expect(body.paymentMode).toBe('MANUAL');
    expect(body.status).toBe('AWAITING_CONFIRMATION');
    expect(body.amount).toBe(150);
    expect(body.instructions.amount).toBe(150);
    expect(body.instructions.accountNumber).toBeTruthy();
    // Unambiguous alphabet: no 0/O/1/I/L to misread from a GCash note.
    expect(body.instructions.reference).toMatch(/^UT-[A-HJKMNP-Z2-9]{6}$/);
    expect(body.checkoutSessionId).toBe(body.instructions.reference);

    expect(await balanceOf(request, headers), 'asking for a top-up must not credit anything').toBe(before);
  });

  test('approval credits the exact amount once; a second approval is refused', async ({ request }) => {
    const headers = await registerThrowaway(request);
    const admin = await authHeaders(request, 'admin');
    const before = await balanceOf(request, headers);

    const created = await (await requestTopUp(request, headers, 250)).json();

    const queue = await request.get(`${API_URL}/api/wallet/admin/top-ups?status=pending&limit=100`, { headers: admin });
    expect(queue.status()).toBe(200);
    const listed = (await queue.json()).requests.find((r: { id: string }) => r.id === created.id);
    expect(listed, 'the request should be in the pending admin queue').toBeTruthy();
    expect(listed.reference).toBe(created.instructions.reference);

    const approve = await request.post(`${API_URL}/api/wallet/admin/top-ups/${created.id}/approve`, {
      headers: admin,
      data: { adminNotes: 'Matched GCash ref in audit' },
    });
    expect(approve.status()).toBe(200);
    expect((await approve.json()).request.status).toBe('paid');
    expect(await balanceOf(request, headers)).toBe(before + 250);

    // The ledger row must carry the reference, so a credit can be traced back to a request.
    const txns = await (await request.get(`${API_URL}/api/wallet/transactions`, { headers })).json();
    const topUp = txns.transactions.find((t: { referenceId: string }) => t.referenceId === created.instructions.reference);
    expect(topUp?.type).toBe('TOP_UP');
    expect(Number(topUp?.amount)).toBe(250);

    const again = await request.post(`${API_URL}/api/wallet/admin/top-ups/${created.id}/approve`, {
      headers: admin,
      failOnStatusCode: false,
    });
    expect(again.status(), 'a decided request must not be decidable again').toBe(409);
    expect(await balanceOf(request, headers), 'a repeated approval must not credit twice').toBe(before + 250);
  });

  test('five simultaneous approvals credit exactly once', async ({ request }) => {
    // The double-click / two-admins case. Only the conditional status claim inside the
    // credit transaction makes this hold; a read-then-write check would pass all five.
    const headers = await registerThrowaway(request);
    const admin = await authHeaders(request, 'admin');
    const before = await balanceOf(request, headers);
    const created = await (await requestTopUp(request, headers, 300)).json();

    const results = await Promise.all(
      Array.from({ length: 5 }, () =>
        request.post(`${API_URL}/api/wallet/admin/top-ups/${created.id}/approve`, {
          headers: admin,
          failOnStatusCode: false,
        }),
      ),
    );
    const statuses = results.map((r) => r.status()).sort();
    expect(statuses.filter((s) => s === 200), `statuses were ${statuses.join(',')}`).toHaveLength(1);
    expect(statuses.filter((s) => s === 409)).toHaveLength(4);
    expect(await balanceOf(request, headers)).toBe(before + 300);
  });

  test('rejection credits nothing and cannot be reversed into an approval', async ({ request }) => {
    const headers = await registerThrowaway(request);
    const admin = await authHeaders(request, 'admin');
    const before = await balanceOf(request, headers);
    const created = await (await requestTopUp(request, headers, 120)).json();

    const reject = await request.post(`${API_URL}/api/wallet/admin/top-ups/${created.id}/reject`, {
      headers: admin,
      data: { adminNotes: 'No matching GCash transfer' },
    });
    expect(reject.status()).toBe(200);
    expect((await reject.json()).request.status).toBe('rejected');

    const approve = await request.post(`${API_URL}/api/wallet/admin/top-ups/${created.id}/approve`, {
      headers: admin,
      failOnStatusCode: false,
    });
    expect(approve.status()).toBe(409);
    expect(await balanceOf(request, headers)).toBe(before);
  });

  test('a user cannot approve their own top-up', async ({ request }) => {
    const headers = await registerThrowaway(request);
    const before = await balanceOf(request, headers);
    const created = await (await requestTopUp(request, headers, 100)).json();

    const res = await request.post(`${API_URL}/api/wallet/admin/top-ups/${created.id}/approve`, {
      headers,
      failOnStatusCode: false,
    });
    expect(res.status()).toBe(403);
    expect(await balanceOf(request, headers)).toBe(before);
  });

  test('open requests are capped at three per user', async ({ request }) => {
    const headers = await registerThrowaway(request);
    for (let i = 0; i < 3; i++) {
      expect((await requestTopUp(request, headers, 100)).status()).toBe(201);
    }
    const fourth = await requestTopUp(request, headers, 100);
    expect(fourth.status()).toBe(409);
  });

  test('amounts outside ₱100–₱10,000 are refused', async ({ request }) => {
    const headers = await registerThrowaway(request);
    expect((await requestTopUp(request, headers, 99)).status()).toBe(400);
    expect((await requestTopUp(request, headers, 10001)).status()).toBe(400);
  });

  test('QR Ph is refused while payments are manual', async ({ request }) => {
    const headers = await registerThrowaway(request);
    const res = await request.post(`${API_URL}/api/wallet/qrph`, {
      headers,
      data: { amount: 10000 },
      failOnStatusCode: false,
    });
    expect(res.status()).toBe(409);
    expect((await res.json()).paymentMode).toBe('MANUAL');
  });

  test('the PayMongo webhook is closed, even to a payload signed with the old public default secret', async ({ request }) => {
    // SECURITY (fixed 2026-09-19). PAYMONGO_WEBHOOK_SECRET used to default to the literal
    // string 'whsec_placeholder'. On any deployment that never set it, anyone could sign a
    // "payment.paid" event with that public string and credit a wallet. This is that exact
    // forgery; it must be refused before signature checking is even reached.
    const payload = JSON.stringify({
      data: { attributes: { type: 'checkout_session.payment.paid', data: { id: 'cs_forged' } } },
    });
    const t = Math.floor(Date.now() / 1000);
    const hash = crypto.createHmac('sha256', 'whsec_placeholder').update(`${t}.${payload}`).digest('hex');

    const res = await request.post(`${API_URL}/api/webhooks/paymongo`, {
      headers: {
        'Content-Type': 'application/json',
        'paymongo-signature': `t=${t},te=${hash},li=${hash}`,
      },
      data: payload,
      failOnStatusCode: false,
    });
    expect(res.status()).toBe(503);
  });
});
