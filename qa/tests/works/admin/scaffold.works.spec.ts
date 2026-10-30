import { expect, test } from '../_works';

/**
 * Proves the works fixtures for the admin app (Phase 5D §5D.1): the admin logs in through
 * the real form, and a throwaway's pending top-up is in the real admin queue. Items get
 * <kind>-<item>.works.spec.ts beside this file.
 */

test('the admin logs in through the real form and a throwaway top-up reaches the real queue', async ({ page, api, buyer, world }) => {
  const created = await api.post('/api/wallet/top-up', { headers: buyer.headers, data: { amount: 12300 } });
  expect(created.status()).toBe(201);
  const { id } = await created.json();

  await page.goto('/auth/login', { waitUntil: 'load', timeout: 60_000 });
  await page.getByLabel('Email address').fill(process.env.ADMIN_EMAIL ?? 'admin@unithrift.edu.ph');
  await page.getByLabel('Password').fill(process.env.ADMIN_PASSWORD ?? 'AdminPassword123!');
  await page.getByRole('button', { name: /Sign in to Admin/ }).click();
  await page.waitForURL((u) => !u.pathname.startsWith('/auth/login'), { timeout: 30_000 });

  const list = await api.get('/api/wallet/admin/top-ups', { headers: await world.asAdmin() });
  expect(list.status()).toBe(200);
  expect(JSON.stringify(await list.json())).toContain(id);
});
