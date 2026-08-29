import { test, expect } from '@playwright/test';
import { MISSING_FROM_CODE } from './_endpoints';
import { API_URL, authHeaders } from './_helpers';

/**
 * Phase 0 §0.2 documentation-drift check.
 *
 * Analyzation.md §5 documents 28 endpoints that do not exist. This spec asserts they
 * really are absent, so the drift table in docs/reports/phase-0-api-audit.md cannot
 * quietly rot: if one of these later gets implemented, this test fails and the report is
 * updated, rather than staying wrong forever.
 *
 * A 404 (no such route) is the expected outcome. A 401 or 403 would mean the route DOES
 * exist and is merely refusing this caller — which is exactly the case worth being told
 * about, so it fails loudly instead of being treated as "absent enough".
 */

test.describe('API audit — documented endpoints that do not exist', () => {
  for (const { path, note } of MISSING_FROM_CODE) {
    const [method, fullPath] = path.split(' ');
    // Replace :params with a value that will never match a real row, so a 404 means
    // "no route" rather than "route exists, row missing" — the two are distinguished by
    // whether auth middleware ran, which a 401/403 would reveal.
    const url = `${API_URL}${fullPath.replace(/:[a-zA-Z]+/g, 'does-not-exist')}`;

    test(`${path} is absent — ${note}`, async ({ request }) => {
      const headers = await authHeaders(request, 'admin');
      const res = await request.fetch(url, {
        method,
        headers,
        data: method === 'GET' || method === 'DELETE' ? undefined : {},
        failOnStatusCode: false,
      });

      expect(
        res.status(),
        `${path} returned ${res.status()}. If this route has since been implemented, ` +
          `update MISSING_FROM_CODE and docs/reports/phase-0-api-audit.md — do not mute this test`,
      ).toBe(404);
    });
  }
});
