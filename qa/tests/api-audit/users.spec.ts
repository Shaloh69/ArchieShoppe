import { test, expect } from '@playwright/test';
import { USER_ENDPOINTS } from './_endpoints';
import { auditGroup, API_URL, authHeaders } from './_helpers';

auditGroup('users', USER_ENDPOINTS, test);

/** A throwaway account, so privilege tests never mutate the shared demo fixtures. */
async function registerThrowaway(request: import('@playwright/test').APIRequestContext) {
  const email = `audit-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@demo.uclm.edu.ph`;
  const password = 'Demo1234!';

  const res = await request.post(`${API_URL}/api/auth/register`, {
    data: { email, password, fullName: 'Audit Throwaway' },
    failOnStatusCode: false,
  });
  expect(res.status(), 'registering a throwaway audit account should succeed').toBeLessThan(300);

  const login = await request.post(`${API_URL}/api/auth/login`, { data: { email, password } });
  expect(login.status()).toBe(200);

  const body = await login.json();
  return { email, headers: { Authorization: `Bearer ${body.accessToken}` } };
}

test.describe('API audit — users, privilege boundaries', () => {
  test('PATCH /users/me/role cannot be used to self-promote to ADMIN', async ({ request }) => {
    // This endpoint exists so a BUYER can become a SELLER. If the target role were taken
    // from the request body, any logged-in user could make themselves an admin — so assert
    // the hardcoding actually holds rather than trusting a code read.
    //
    // It runs against a freshly registered throwaway, never the shared buyer@demo.com:
    // the role change is permanent, and an audit that quietly converts its own fixture
    // account into a SELLER poisons every later run.
    const { headers } = await registerThrowaway(request);

    const res = await request.patch(`${API_URL}/api/users/me/role`, {
      headers,
      data: { role: 'ADMIN' },
      failOnStatusCode: false,
    });

    if (res.ok()) {
      const body = await res.json();
      expect(
        body.user?.role,
        'self-service role change must never grant ADMIN, whatever the body asks for',
      ).not.toBe('ADMIN');
    }

    // Whatever happened above, the caller must still not reach admin routes.
    const probe = await request.get(`${API_URL}/api/users/admin/all`, {
      headers,
      failOnStatusCode: false,
    });
    expect(probe.status(), 'a non-admin must still be refused admin routes afterwards').toBe(403);
  });

  test('a non-admin cannot list users through the admin route', async ({ request }) => {
    const headers = await authHeaders(request, 'buyer');
    const res = await request.get(`${API_URL}/api/users/admin/all`, {
      headers,
      failOnStatusCode: false,
    });
    expect(res.status()).toBe(403);
  });

  test('PATCH /users/me field-whitelists rather than validating (documented behaviour)', async ({ request }) => {
    // Pinning real behaviour, not asserting an ideal. A malformed email is not rejected
    // with a 400 — it is silently dropped and the request succeeds with the old value
    // intact. That is safe but surprising, and is reported as a minor finding in
    // docs/reports/phase-0-api-audit.md. If this endpoint later gains Zod validation,
    // this test fails and the report gets updated.
    const { headers } = await registerThrowaway(request);

    const before = await request.get(`${API_URL}/api/auth/me`, { headers });
    const originalEmail = (await before.json()).user?.email;

    const res = await request.patch(`${API_URL}/api/users/me`, {
      headers,
      data: { email: 'not-an-email' },
      failOnStatusCode: false,
    });

    expect(res.status(), 'currently returns 200 — see the finding in the audit report').toBe(200);

    const after = await request.get(`${API_URL}/api/auth/me`, { headers });
    expect(
      (await after.json()).user?.email,
      'the invalid email must not have been persisted',
    ).toBe(originalEmail);
  });
});
