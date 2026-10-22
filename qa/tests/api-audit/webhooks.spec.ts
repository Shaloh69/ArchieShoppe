import { test, expect } from '@playwright/test';
import crypto from 'node:crypto';
import { API_URL } from './_helpers';

/**
 * Phase 0 §0.2, re-scoped by Phase 5C (2026-10-22): the PayMongo webhook route can never
 * credit a wallet, in ANY payment mode.
 *
 * It used to verify PayMongo signatures with a secret held by this API, and these tests
 * pinned that check (constant-time compare, malformed headers, wrong HMACs). Since the owner's
 * ruling to work "the way we do in EngiRent" (docs/decisions/paymongo-shared-gateway.md),
 * PayMongo's webhooks go to the shared gateway on Render and on to EngiRent's API; UniThrift
 * confirms top-ups by polling the gateway. This API holds no webhook secret at all, so the
 * route refuses everything before reading the body. The PAYMONGO-mode behaviour (including
 * this route under PAYMONGO) is pinned in payment-gateway.spec.ts.
 */

const WEBHOOK_URL = `${API_URL}/api/webhooks/paymongo`;

const PAYLOAD = JSON.stringify({
  data: { attributes: { type: 'checkout_session.payment.paid', data: { id: 'cs_forged_by_the_audit' } } },
});

test.describe('API audit — PayMongo webhook route is closed', () => {
  test('refuses a payload with no signature header', async ({ request }) => {
    const res = await request.post(WEBHOOK_URL, {
      headers: { 'Content-Type': 'application/json' },
      data: PAYLOAD,
      failOnStatusCode: false,
    });
    expect(res.status()).toBe(503);
  });

  test('refuses a payload signed with the old public default secret', async ({ request }) => {
    // The 2026-09-19 security fix: PAYMONGO_WEBHOOK_SECRET once defaulted to this public
    // string. With no secret in the API any more, even a "valid" signature is irrelevant.
    const t = Math.floor(Date.now() / 1000);
    const sig = crypto.createHmac('sha256', 'whsec_placeholder').update(`${t}.${PAYLOAD}`).digest('hex');
    const res = await request.post(WEBHOOK_URL, {
      headers: { 'Content-Type': 'application/json', 'paymongo-signature': `t=${t},te=${sig},li=${sig}` },
      data: PAYLOAD,
      failOnStatusCode: false,
    });
    expect(res.status()).toBe(503);
  });
});
