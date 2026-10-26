/**
 * Captures the frozen API responses the visual suite serves to its data-driven routes
 * (qa/fixtures/visual/*.json), so a baseline checks the page's layout, not today's data.
 *
 * Why frozen, not live: these routes drifted run to run with zero app changes (PROGRESS.md,
 * §5B.5/§5B.6 suite runs). Admin /reports and /analytics/orders chart a rolling window
 * ending today; shop /item/[id] showed whichever item was newest and a wishlist count other
 * suites toggle. Re-running this script is a deliberate act (then re-baseline, read by eye),
 * never a way to make a failing diff go away.
 *
 *   npx tsx qa/scripts/capture-visual-fixtures.ts
 *
 * Captured from the local dev DB only (CLAUDE.md §2), real responses, nothing invented.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const API_URL = process.env.API_URL ?? 'http://localhost:3001';
const ADMIN = { email: 'admin@unithrift.edu.ph', password: process.env.ADMIN_PASSWORD ?? 'AdminPassword123!' };
const OUT = join(__dirname, '..', 'fixtures', 'visual');

async function get(path: string, headers: Record<string, string> = {}) {
  const res = await fetch(`${API_URL}${path}`, { headers });
  if (!res.ok) throw new Error(`${path} -> ${res.status}`);
  return res.json();
}

async function main() {
  const login = await fetch(`${API_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(ADMIN),
  });
  if (!login.ok) throw new Error(`admin login -> ${login.status}`);
  const auth = { Authorization: `Bearer ${(await login.json()).accessToken}` };

  // The oldest seeded ACTIVE item: seed data, not something another suite created.
  const browse = await get('/api/items?limit=50&sortBy=newest');
  const seeded = browse.items[browse.items.length - 1];
  if (!seeded) throw new Error('no ACTIVE item in the dev DB to freeze');
  const item = await get(`/api/items/${seeded.id}`);
  item.item.isSaved = false; // per-viewer; the visual buyer account sees it unsaved
  const reviews = await get(`/api/reviews?sellerId=${item.item.sellerId}`);

  const fixtures: Record<string, unknown> = {
    'shop-item.json': item,
    'shop-item-reviews.json': reviews,
    'admin-reports-daily.json': await get('/api/reports/daily?days=30', auth),
    'admin-reports-financial-health.json': await get('/api/reports/financial-health?days=30', auth),
    'admin-reports-users.json': await get('/api/reports/users?days=30', auth),
    'admin-orders-funnel.json': await get('/api/reports/orders-funnel?days=30', auth),
  };

  mkdirSync(OUT, { recursive: true });
  for (const [name, body] of Object.entries(fixtures)) {
    writeFileSync(join(OUT, name), JSON.stringify(body, null, 2) + '\n');
    console.log(`wrote qa/fixtures/visual/${name}`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
