import { expect, test } from '../works/_works';

/**
 * Reports period with a date and time (owner 2026-12-01: "Add date and time selection options to the Period filter in the Reports
 * tab"), against the real API and DB. GET /api/reports/daily?from=&to= (additive; ?days= unchanged): only transactions inside the
 * period, bucketed by hour for two days or less, by day for longer; at most 366 days; admin only.
 */

const iso = (ms: number) => new Date(ms).toISOString();

test('validation and access', async ({ api, buyer, world }) => {
  const admin = await world.asAdmin();
  const now = Date.now();
  expect((await api.get(`/api/reports/daily?from=${iso(now - 3_600_000)}&to=${iso(now)}`)).status()).toBe(401);
  expect((await api.get(`/api/reports/daily?from=${iso(now - 3_600_000)}&to=${iso(now)}`, { headers: buyer.headers })).status()).toBe(403);
  for (const q of [`from=nope&to=${iso(now)}`, `from=${iso(now)}`, `from=${iso(now)}&to=${iso(now - 1000)}`, `from=${iso(now - 400 * 86_400_000)}&to=${iso(now)}`]) {
    expect((await api.get(`/api/reports/daily?${q}`, { headers: admin })).status(), q).toBe(400);
  }
  // The original ?days= is unchanged.
  const days = await (await api.get('/api/reports/daily?days=7', { headers: admin })).json();
  expect(days.days).toBe(7);
  expect(days).not.toHaveProperty('bucket');
});

test('a top-up inside a two-hour window is counted in its hour; outside the window it is not', async ({ api, buyer, world }) => {
  const admin = await world.asAdmin();
  const before = Date.now() - 1000;
  await world.fund(buyer, 137);
  const after = Date.now() + 1000;

  const inside = await (await api.get(`/api/reports/daily?from=${iso(before - 3_600_000)}&to=${iso(after)}`, { headers: admin })).json();
  expect(inside.bucket).toBe('hour');
  expect(inside.from).toBe(iso(before - 3_600_000));
  const hour = `${new Date(before).toISOString().slice(0, 13)}:00`;
  const row = inside.rows.find((r: any) => r.date === hour || r.date === `${new Date(after).toISOString().slice(0, 13)}:00`);
  expect(row, JSON.stringify(inside.rows)).toBeTruthy();
  expect(inside.rows.reduce((s: number, r: any) => s + r.topup_count, 0)).toBeGreaterThanOrEqual(1);
  for (const r of inside.rows) expect(r.date).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:00$/);

  // A window that ended before the top-up does not count it.
  const earlier = await (await api.get(`/api/reports/daily?from=${iso(before - 7_200_000)}&to=${iso(before - 3_600_000)}`, { headers: admin })).json();
  const counted = earlier.rows.some((r: any) => r.date === hour && r.topup_total >= 137);
  expect(counted).toBe(false);

  // Longer than two days: by day.
  const week = await (await api.get(`/api/reports/daily?from=${iso(before - 7 * 86_400_000)}&to=${iso(after)}`, { headers: admin })).json();
  expect(week.bucket).toBe('day');
  expect(week.days).toBe(8);
  for (const r of week.rows) expect(r.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
});
