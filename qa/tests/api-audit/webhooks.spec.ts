import { test, expect } from '@playwright/test';
import crypto from 'node:crypto';
import { API_URL, authHeaders } from './_helpers';

/**
 * Phase 0 §0.2: the PayMongo webhook must reject unsigned and badly-signed payloads.
 *
 * This route is public by necessity and it credits real wallet balance, which makes it
 * the most security-sensitive endpoint in the API. The signature check was hardened in
 * this phase to use a constant-time comparison; these tests pin the behaviour.
 */

const WEBHOOK_URL = `${API_URL}/api/webhooks/paymongo`;

/**
 * These signature tests only mean something while PayMongo is live. Under PAYMENT_MODE=MANUAL
 * (the default since 2026-09-19) the route refuses every call with 503 before looking at the
 * signature, and manual-topup.spec.ts pins that instead. Kept, not deleted: switching back to
 * PAYMONGO must re-arm them.
 */
let paymongoMode = false;
test.beforeAll(async ({ request }) => {
  const headers = await authHeaders(request, 'buyer');
  const res = await request.get(`${API_URL}/api/wallet/payment-options`, { headers });
  paymongoMode = res.ok() && (await res.json()).mode === 'PAYMONGO';
});
test.beforeEach(() => {
  test.skip(!paymongoMode, 'PAYMENT_MODE is not PAYMONGO — the webhook is closed (see manual-topup.spec.ts)');
});

const PAYLOAD = JSON.stringify({
  data: {
    attributes: {
      type: 'checkout_session.payment.paid',
      data: { id: 'cs_forged_by_the_audit' },
    },
  },
});

test.describe('API audit — PayMongo webhook signature', () => {
  test('rejects a payload with no signature header', async ({ request }) => {
    const res = await request.post(WEBHOOK_URL, {
      headers: { 'Content-Type': 'application/json' },
      data: PAYLOAD,
      failOnStatusCode: false,
    });
    expect(res.status(), 'an unsigned webhook must be refused').toBe(400);
  });

  test('rejects a malformed signature header', async ({ request }) => {
    const res = await request.post(WEBHOOK_URL, {
      headers: { 'Content-Type': 'application/json', 'paymongo-signature': 'garbage' },
      data: PAYLOAD,
      failOnStatusCode: false,
    });
    expect(res.status()).toBe(400);
  });

  test('rejects a well-formed signature header carrying a wrong HMAC', async ({ request }) => {
    const t = Math.floor(Date.now() / 1000);
    const wrongHash = crypto
      .createHmac('sha256', 'not-the-real-secret')
      .update(`${t}.${PAYLOAD}`)
      .digest('hex');

    const res = await request.post(WEBHOOK_URL, {
      headers: {
        'Content-Type': 'application/json',
        'paymongo-signature': `t=${t},te=${wrongHash},li=${wrongHash}`,
      },
      data: PAYLOAD,
      failOnStatusCode: false,
    });
    expect(res.status(), 'a forged HMAC must be refused').toBe(400);
  });

  test('rejects a signature computed over a different body than the one sent', async ({ request }) => {
    // Catches the classic mistake of verifying against a re-serialised body instead of the
    // raw bytes, which would let an attacker swap the payload after signing.
    const secret = process.env.PAYMONGO_WEBHOOK_SECRET;
    test.skip(!secret, 'needs PAYMONGO_WEBHOOK_SECRET to construct a genuinely valid signature');

    const t = Math.floor(Date.now() / 1000);
    const otherBody = JSON.stringify({
      data: { attributes: { type: 'payment.paid', data: { id: 'other' } } },
    });
    const hash = crypto.createHmac('sha256', secret!).update(`${t}.${otherBody}`).digest('hex');

    const res = await request.post(WEBHOOK_URL, {
      headers: {
        'Content-Type': 'application/json',
        'paymongo-signature': `t=${t},te=${hash},li=${hash}`,
      },
      data: PAYLOAD,
      failOnStatusCode: false,
    });
    expect(res.status(), 'a signature over a different body must not validate').toBe(400);
  });

  test('accepts a correctly signed payload', async ({ request }) => {
    const secret = process.env.PAYMONGO_WEBHOOK_SECRET;
    test.skip(!secret, 'needs PAYMONGO_WEBHOOK_SECRET to construct a valid signature');

    const t = Math.floor(Date.now() / 1000);
    const hash = crypto.createHmac('sha256', secret!).update(`${t}.${PAYLOAD}`).digest('hex');

    const res = await request.post(WEBHOOK_URL, {
      headers: {
        'Content-Type': 'application/json',
        'paymongo-signature': `t=${t},te=${hash},li=${hash}`,
      },
      data: PAYLOAD,
      failOnStatusCode: false,
    });
    // The session id is fabricated so the handler no-ops, but it must get PAST the
    // signature check — that is what this asserts.
    expect(
      res.status(),
      'a correctly signed payload must pass signature verification',
    ).toBeLessThan(400);
  });
});
