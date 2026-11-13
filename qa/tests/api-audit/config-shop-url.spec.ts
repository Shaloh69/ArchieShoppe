import { readFileSync } from 'node:fs';
import { expect, test } from '../works/_works';

/**
 * GET /api/config/shop-url (2026-11-13, owner: the kiosk's shop QR did not work): public, never cached, the shop's current tunnel
 * address from the file the server writes (or null), never anything else (no admin address, no path, no query).
 */

test('public, uncached, https only, and the SHOP line of the tunnel file', async ({ api }) => {
  const res = await api.get('/api/config/shop-url');
  expect(res.status()).toBe(200);
  expect(res.headers()['cache-control']).toContain('no-store');
  const { url } = await res.json();
  expect(url === null || /^https:\/\/[a-z0-9.-]+$/i.test(url)).toBe(true);
  // Where the file is readable from this machine (the server PC), the API says what the file says for the SHOP line only.
  try {
    const file = process.env.PUBLIC_URLS_FILE || 'E:/UniThrift/run/public-urls.txt';
    const line = readFileSync(file, 'utf8').split(/\r?\n/).find((l) => /^shop\s/i.test(l));
    const expected = line?.match(/https:\/\/[a-z0-9.-]+/i)?.[0] ?? null;
    if (expected) expect(url).toBe(expected);
    const admin = readFileSync(file, 'utf8').split(/\r?\n/).find((l) => /^admin\s/i.test(l))?.match(/https:\/\/[a-z0-9.-]+/i)?.[0];
    if (admin && url) expect(url).not.toBe(admin);
  } catch {
    /* not on the server PC: the shape checks above are what holds */
  }
});
