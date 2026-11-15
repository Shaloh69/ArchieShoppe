/**
 * Shared helpers for the Phase 0 §0.2 API audit.
 *
 * The audit is table-driven rather than 40 hand-written spec files. Every endpoint
 * declares what auth and role it requires, and the generic checks (missing auth rejected,
 * wrong role rejected, malformed body rejected cleanly rather than 500) are generated
 * from that table. Endpoint-specific behaviour — rate limiting, webhook HMAC, the
 * hold-release cron — is hand-written in its own spec, because that is where the real
 * bugs live and a generated check would not find them.
 */

import { readFileSync } from 'fs';
import { resolve } from 'path';
import { APIRequestContext, expect } from '@playwright/test';

export const API_URL = process.env.API_URL ?? 'http://localhost:3001';

/** Accounts created by server/prisma/seed.ts and seed-dev-fixtures.ts. */
export const ACCOUNTS = {
  admin: {
    email: process.env.ADMIN_EMAIL ?? 'admin@unithrift.edu.ph',
    password: process.env.ADMIN_PASSWORD ?? 'AdminPassword123!',
  },
  seller: { email: 'seller@demo.com', password: 'Demo1234!' },
  buyer: { email: 'buyer@demo.com', password: 'Demo1234!' },
} as const;

export type AccountName = keyof typeof ACCOUNTS;

/**
 * The device secret the API expects on /ws/esp (server/src/config/env.ts, ESP_WS_SECRET).
 *
 * Read from the environment, else from the gitignored server/.env — the same file the API
 * itself loads — so a test never needs the secret written into the repo. Returns undefined if
 * neither has one, which the /ws/esp authorisation test treats as a failure: an API that boots
 * without it is an API whose hardware socket is open to anyone.
 */
export function espSecret(): string | undefined {
  if (process.env.ESP_WS_SECRET) return process.env.ESP_WS_SECRET;
  try {
    const envFile = readFileSync(resolve(__dirname, '../../../server/.env'), 'utf8');
    const m = /^ESP_WS_SECRET=(.+)$/m.exec(envFile);
    return m ? m[1].trim() : undefined;
  } catch {
    return undefined;
  }
}

const tokenCache = new Map<AccountName, string>();

export async function login(request: APIRequestContext, who: AccountName): Promise<string> {
  const cached = tokenCache.get(who);
  if (cached) return cached;

  const res = await request.post(`${API_URL}/api/auth/login`, { data: ACCOUNTS[who] });
  expect(res.status(), `login as ${who} should succeed — is the local DB seeded?`).toBe(200);

  const body = await res.json();
  expect(body.accessToken, `login as ${who} should return an accessToken`).toBeTruthy();

  tokenCache.set(who, body.accessToken);
  return body.accessToken;
}

export async function authHeaders(
  request: APIRequestContext,
  who: AccountName,
): Promise<Record<string, string>> {
  return { Authorization: `Bearer ${await login(request, who)}` };
}

/**
 * `admin` — requires a valid token AND role ADMIN.
 * `user`  — requires a valid token, any role.
 * `none`  — public.
 */
export type AuthLevel = 'admin' | 'user' | 'none';

export interface EndpointSpec {
  method: 'get' | 'post' | 'patch' | 'put' | 'delete';
  /** Path under /api, e.g. '/reports/overview'. Placeholders are already substituted. */
  path: string;
  auth: AuthLevel;
  /** Documented in Analyzation.md §5? Used to report doc drift, not to pass/fail. */
  documented?: boolean;
  /** A body that should pass validation, for endpoints where we assert the happy path. */
  validBody?: unknown;
  /** A body that must be rejected by Zod with a 4xx — never a 500. */
  invalidBody?: unknown;
  /** Skip the happy-path call (destructive, or needs state this audit will not create). */
  skipHappyPath?: boolean;
  notes?: string;
}

async function call(
  request: APIRequestContext,
  spec: EndpointSpec,
  headers: Record<string, string> = {},
  data?: unknown,
) {
  const url = `${API_URL}/api${spec.path}`;
  const options: Record<string, unknown> = { headers, failOnStatusCode: false };
  if (data !== undefined) options.data = data;
  return request[spec.method](url, options);
}

/** A protected endpoint must reject an anonymous caller with 401 — never 200, never 500. */
export async function expectRejectsAnonymous(request: APIRequestContext, spec: EndpointSpec) {
  const res = await call(request, spec, {}, spec.validBody ?? spec.invalidBody);
  expect(
    res.status(),
    `${spec.method.toUpperCase()} ${spec.path} must reject an unauthenticated caller`,
  ).toBe(401);
}

/** An admin-only endpoint must reject a valid non-admin token with 403. */
export async function expectRejectsWrongRole(request: APIRequestContext, spec: EndpointSpec) {
  const headers = await authHeaders(request, 'buyer');
  const res = await call(request, spec, headers, spec.validBody ?? spec.invalidBody);
  expect(
    res.status(),
    `${spec.method.toUpperCase()} ${spec.path} must reject a non-admin token with 403`,
  ).toBe(403);
}

/**
 * Malformed input must produce a clean 4xx from Zod, never a 500. A 500 here means an
 * unvalidated body reached the service layer, which is the actual bug worth finding.
 */
export async function expectRejectsMalformedBody(request: APIRequestContext, spec: EndpointSpec) {
  const headers = spec.auth === 'none' ? {} : await authHeaders(request, spec.auth === 'admin' ? 'admin' : 'buyer');
  const res = await call(request, spec, headers, spec.invalidBody);

  expect(
    res.status(),
    `${spec.method.toUpperCase()} ${spec.path} must reject a malformed body cleanly, not crash`,
  ).toBeGreaterThanOrEqual(400);
  expect(
    res.status(),
    `${spec.method.toUpperCase()} ${spec.path} returned 5xx on a malformed body — validation is not catching it`,
  ).toBeLessThan(500);
}

/** The happy path: correct token, correct role, valid body → a 2xx and parseable JSON. */
export async function expectHappyPath(request: APIRequestContext, spec: EndpointSpec) {
  const who: AccountName = spec.auth === 'admin' ? 'admin' : 'buyer';
  const headers = spec.auth === 'none' ? {} : await authHeaders(request, who);
  const res = await call(request, spec, headers, spec.validBody);

  expect(
    res.status(),
    `${spec.method.toUpperCase()} ${spec.path} should succeed for an authorised caller`,
  ).toBeLessThan(300);

  const text = await res.text();
  expect(() => JSON.parse(text), `${spec.path} should return JSON`).not.toThrow();
}

/**
 * Generates the §0.2 checks for one endpoint group. Every endpoint gets the auth/role/
 * validation treatment; only endpoints that declare a safe happy path get called for real,
 * because an audit that creates orders and PayMongo sessions on every run is not an audit.
 */
export function auditGroup(
  groupName: string,
  endpoints: EndpointSpec[],
  test: typeof import('@playwright/test').test,
) {
  test.describe(`API audit — ${groupName}`, () => {
    for (const spec of endpoints) {
      const label = `${spec.method.toUpperCase()} /api${spec.path}`;

      if (spec.auth !== 'none') {
        test(`${label} rejects an unauthenticated caller`, async ({ request }) => {
          await expectRejectsAnonymous(request, spec);
        });
      }

      if (spec.auth === 'admin') {
        test(`${label} rejects a non-admin token`, async ({ request }) => {
          await expectRejectsWrongRole(request, spec);
        });
      }

      if (spec.invalidBody !== undefined) {
        test(`${label} rejects a malformed body without a 5xx`, async ({ request }) => {
          await expectRejectsMalformedBody(request, spec);
        });
      }

      if (!spec.skipHappyPath) {
        test(`${label} succeeds for an authorised caller`, async ({ request }) => {
          await expectHappyPath(request, spec);
        });
      }
    }
  });
}

// --- Helpers shared by item-creation.spec.ts and item-creation-race.spec.ts ---

/**
 * 2026-11-15: buying, listing and renting need an approved student ID, and a throwaway account starts unapproved. Approve it the
 * way an admin does (PATCH /api/users/admin/:id), so the specs below test what they are about.
 */
async function approveId(request: APIRequestContext, reg: Awaited<ReturnType<APIRequestContext['post']>>) {
  const id = (await reg.json()).user?.id;
  expect(id, 'the register response carries the new user id').toBeTruthy();
  const res = await request.patch(`${API_URL}/api/users/admin/${id}`, { headers: await authHeaders(request, 'admin'), data: { isVerified: true } });
  expect(res.status(), 'approving the throwaway account').toBe(200);
}

export async function registerThrowawaySeller(request: APIRequestContext) {
  const email = `sell-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@demo.uclm.edu.ph`;
  const password = 'Demo1234!';
  const reg = await request.post(`${API_URL}/api/auth/register`, {
    data: { email, password, fullName: 'Item Creation Audit', role: 'SELLER' },
    failOnStatusCode: false,
  });
  expect(reg.status(), 'registering a throwaway seller should succeed').toBeLessThan(300);
  await approveId(request, reg);
  const login = await request.post(`${API_URL}/api/auth/login`, { data: { email, password } });
  expect(login.status()).toBe(200);
  const { accessToken } = await login.json();
  return { Authorization: `Bearer ${accessToken}` };
}

export async function registerThrowawayBuyer(request: APIRequestContext) {
  const email = `buy-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@demo.uclm.edu.ph`;
  const password = 'Demo1234!';
  const reg = await request.post(`${API_URL}/api/auth/register`, {
    data: { email, password, fullName: 'Buyer Flow Audit', role: 'BUYER' },
    failOnStatusCode: false,
  });
  expect(reg.status(), 'registering a throwaway buyer should succeed').toBeLessThan(300);
  await approveId(request, reg);
  const login = await request.post(`${API_URL}/api/auth/login`, { data: { email, password } });
  expect(login.status()).toBe(200);
  const { accessToken } = await login.json();
  return { Authorization: `Bearer ${accessToken}` };
}

/** The cheapest real plan, and its price — creating an item charges this to the wallet. */
export async function cheapestPlan(request: APIRequestContext): Promise<{ id: string; price: number }> {
  const res = await request.get(`${API_URL}/api/lockers/plans`);
  expect(res.status()).toBe(200);
  const plans = await res.json();
  const list = Array.isArray(plans) ? plans : plans.plans;
  expect(list?.length, 'at least one real locker plan should exist').toBeGreaterThan(0);
  const cheapest = [...list].sort((a, b) => Number(a.price) - Number(b.price))[0];
  return { id: cheapest.id, price: Number(cheapest.price) };
}

/**
 * A fresh throwaway seller starts at ₱0, and creating an item charges the chosen plan's
 * fee to the wallet — confirmed by measurement, not assumed: the first version of this
 * spec failed with "Insufficient wallet balance" before this existed. Funds it through the
 * same manual top-up + admin-approve path built and proven this session
 * (manual-topup.spec.ts), not a direct DB write, so this spec exercises only real API calls
 * like the rest of the suite.
 */
export async function fundWallet(request: APIRequestContext, sellerHeaders: Record<string, string>, pesos: number) {
  const created = await request.post(`${API_URL}/api/wallet/top-up`, {
    headers: sellerHeaders,
    data: { amount: Math.ceil(pesos) * 100 },
  });
  expect(created.status(), 'funding the throwaway seller via manual top-up').toBe(201);
  const { id } = await created.json();

  const admin = await authHeaders(request, 'admin');
  const approved = await request.post(`${API_URL}/api/wallet/admin/top-ups/${id}/approve`, {
    headers: admin,
    data: { adminNotes: 'item-creation.spec.ts funding a throwaway seller' },
  });
  expect(approved.status(), 'approving the funding top-up').toBe(200);
}
