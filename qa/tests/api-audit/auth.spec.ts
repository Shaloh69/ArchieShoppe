import { test, expect } from '@playwright/test';
import { AUTH_ENDPOINTS } from './_endpoints';
import { auditGroup, API_URL, ACCOUNTS } from './_helpers';

auditGroup('auth', AUTH_ENDPOINTS, test);

test.describe('API audit — auth, endpoint-specific', () => {
  test('login sets an HTTP-only refresh cookie', async ({ request }) => {
    const res = await request.post(`${API_URL}/api/auth/login`, { data: ACCOUNTS.buyer });
    expect(res.status()).toBe(200);

    const setCookie = res.headersArray().filter((h) => h.name.toLowerCase() === 'set-cookie');
    expect(setCookie.length, 'login should set a refresh cookie').toBeGreaterThan(0);

    const cookie = setCookie.map((h) => h.value).join('; ');
    // Analyzation.md §7: the refresh token must never be readable from JavaScript.
    expect(cookie, 'refresh cookie must be HttpOnly').toMatch(/HttpOnly/i);
  });

  test('a wrong password is rejected with 401, not 200 or 500', async ({ request }) => {
    const res = await request.post(`${API_URL}/api/auth/login`, {
      data: { email: ACCOUNTS.buyer.email, password: 'definitely-not-the-password' },
      failOnStatusCode: false,
    });
    expect(res.status()).toBe(401);
  });

  test('an unknown email is rejected with 401 and does not leak account existence', async ({ request }) => {
    const res = await request.post(`${API_URL}/api/auth/login`, {
      data: { email: 'nobody@nowhere.invalid', password: 'Whatever123!' },
      failOnStatusCode: false,
    });
    expect(res.status()).toBe(401);

    const body = await res.text();
    // A distinct "no such user" message turns login into a user-enumeration oracle.
    expect(body.toLowerCase(), 'login must not reveal whether the email exists').not.toMatch(
      /not found|no such user|unknown email|user does not exist/,
    );
  });

  test('a garbage bearer token is rejected with 401', async ({ request }) => {
    const res = await request.get(`${API_URL}/api/auth/me`, {
      headers: { Authorization: 'Bearer not.a.real.token' },
      failOnStatusCode: false,
    });
    expect(res.status()).toBe(401);
  });

  test('concurrent logins for the same account all succeed', async ({ request }) => {
    // Regression test for a real bug found in this phase. signRefreshToken() previously
    // signed {userId, email, role} with a second-precision iat, so two logins by one user
    // inside the same second produced a byte-identical JWT, collided on
    // refresh_tokens.token @unique, and returned 409 instead of a session. Measured
    // before the fix: 5 of 6 concurrent logins failed. Fixed by adding a unique jti.
    const attempts = 8;
    const results = await Promise.all(
      Array.from({ length: attempts }, () =>
        request.post(`${API_URL}/api/auth/login`, { data: ACCOUNTS.seller, failOnStatusCode: false }),
      ),
    );

    const statuses = results.map((r) => r.status());
    expect(
      statuses.every((s) => s === 200),
      `all ${attempts} concurrent logins should succeed, got: ${statuses.join(', ')}. ` +
        `A 409 here means refresh tokens are colliding on their unique index again.`,
    ).toBe(true);
  });
});
