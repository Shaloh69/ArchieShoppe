import { test, expect } from '@playwright/test';
import { API_URL } from './_helpers';

/**
 * CORS behind a same-origin proxy.
 *
 * Every browser request to a public UniThrift surface arrives at the API carrying
 * `Origin: https://<random-words>.trycloudflare.com` — a Cloudflare quick-tunnel hostname that
 * changes whenever cloudflared restarts, so it can never be in a static allowlist. The API used
 * to answer any unlisted origin with a 500 ("CORS: origin ... not allowed"), which made every
 * browser request through the tunnel fail — including GET /api/health. A probe WITHOUT an Origin
 * header (Node's fetch, curl) passed, which is how it was nearly shipped.
 *
 * These tests pin both halves of the fix: an unlisted origin is served normally but is given no
 * CORS headers (the browser then refuses to expose the response), and a listed origin still gets
 * them (development calls the API cross-origin from localhost:3000/3002/3003).
 */

const TUNNEL_ORIGIN = 'https://some-random-words.trycloudflare.com';

test.describe('API audit — CORS with a rotating public hostname', () => {
  test('a request from an unlisted origin is served, not rejected with a 500', async ({ request }) => {
    const res = await request.get(`${API_URL}/api/health`, {
      headers: { origin: TUNNEL_ORIGIN },
      failOnStatusCode: false,
    });
    expect(res.status(), 'an unknown origin must not turn into a server error').toBe(200);
  });

  test('…but is given no CORS headers, so a browser will not expose the response cross-origin', async ({ request }) => {
    const res = await request.get(`${API_URL}/api/health`, { headers: { origin: TUNNEL_ORIGIN } });
    expect(res.headers()['access-control-allow-origin']).toBeUndefined();
    expect(res.headers()['access-control-allow-credentials']).toBeUndefined();
  });

  test('a preflight from an unlisted origin gets no allow-origin either', async ({ request }) => {
    const res = await request.fetch(`${API_URL}/api/auth/login`, {
      method: 'OPTIONS',
      headers: {
        origin: TUNNEL_ORIGIN,
        'access-control-request-method': 'POST',
        'access-control-request-headers': 'authorization,content-type',
      },
      failOnStatusCode: false,
    });
    expect(res.status()).toBeLessThan(500);
    expect(res.headers()['access-control-allow-origin'], 'the browser must not be told to proceed').toBeUndefined();
  });

  test('an unlisted origin cannot log in AND read the answer: login still works but sends no CORS headers', async ({ request }) => {
    const res = await request.post(`${API_URL}/api/auth/login`, {
      headers: { origin: TUNNEL_ORIGIN },
      data: { email: 'nobody@example.com', password: 'wrong-password' },
      failOnStatusCode: false,
    });
    expect(res.status(), 'a normal auth failure (401/400), not a CORS 500').toBeLessThan(500);
    expect(res.headers()['access-control-allow-origin']).toBeUndefined();
  });

  test('a LISTED origin still gets full CORS headers with credentials (development calls the API cross-origin)', async ({ request }) => {
    const res = await request.get(`${API_URL}/api/health`, { headers: { origin: 'http://localhost:3000' } });
    expect(res.status()).toBe(200);
    expect(res.headers()['access-control-allow-origin']).toBe('http://localhost:3000');
    expect(res.headers()['access-control-allow-credentials']).toBe('true');
  });
});
