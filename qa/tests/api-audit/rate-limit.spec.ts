import { test, expect } from '@playwright/test';
import { API_URL } from './_helpers';

/**
 * Phase 0 §0.2 rate-limit check.
 *
 * Run this against a server started WITHOUT RATE_LIMIT_DISABLED=1. The rest of the audit
 * needs that bypass to get through 150+ requests without spending most of the run
 * asserting against its own limiter, so this file is excluded from `npm run test:api` and
 * has its own script:
 *
 *   npm run test:api:ratelimit
 *
 * Analyzation.md §7 documents 5 req/15min on /api/auth/*. The real configured value is
 * 20. This asserts the REAL behaviour — the documentation is what is wrong, and
 * docs/reports/phase-0-api-audit.md records that rather than this test pretending
 * otherwise.
 */

const AUTH_LIMIT = Number(process.env.AUTH_RATE_LIMIT ?? 20);

test.describe('API audit — rate limiting', () => {
  test.describe.configure({ mode: 'serial' });

  test(`/api/auth/* returns 429 within ${AUTH_LIMIT + 5} failed attempts`, async ({ request }) => {
    test.slow();

    let sawTooMany = false;
    let attempts = 0;

    for (let i = 0; i < AUTH_LIMIT + 5; i++) {
      attempts++;
      const res = await request.post(`${API_URL}/api/auth/login`, {
        data: { email: 'ratelimit-probe@nowhere.invalid', password: 'WrongPassword123!' },
        failOnStatusCode: false,
      });
      if (res.status() === 429) {
        sawTooMany = true;
        break;
      }
    }

    expect(
      sawTooMany,
      `no 429 after ${attempts} failed logins. The auth rate limiter is not engaging, ` +
        `which leaves /api/auth/login open to credential brute force. If this run used ` +
        `RATE_LIMIT_DISABLED=1, restart the server without it — see the file header.`,
    ).toBe(true);
  });

  test('a rate-limited response carries standard RateLimit headers', async ({ request }) => {
    const res = await request.post(`${API_URL}/api/auth/login`, {
      data: { email: 'ratelimit-probe@nowhere.invalid', password: 'WrongPassword123!' },
      failOnStatusCode: false,
    });
    const names = res.headersArray().map((h) => h.name.toLowerCase());
    expect(
      names.some((n) => n.startsWith('ratelimit')),
      'standardHeaders is enabled in index.ts, so RateLimit-* headers should be present',
    ).toBe(true);
  });
});
