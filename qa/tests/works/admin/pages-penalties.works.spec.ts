import { db, expect, loginUI, test } from '../_works';

/**
 * pages/admin-penalties works check (design/references/pages/admin-penalties/NOTES.md), Phase 5E E3.4, against the real local
 * API and DB: scoped to a user, an admin issues a penalty (validation first), waives it with a note (nothing credited), and lifts
 * a hold after a repeat wrong-item penalty; the user's restriction is gone from the DB. Non-admins never reach the page.
 */

test.describe.configure({ mode: 'serial', timeout: 180_000 });

const ADMIN = { email: process.env.ADMIN_EMAIL ?? 'admin@unithrift.edu.ph', password: process.env.ADMIN_PASSWORD ?? 'AdminPassword123!' };

test('issue, waive and lift a hold from the page; the DB follows', async ({ page, api, buyer, world }) => {
  const admin = await world.asAdmin();
  await loginUI(page, ADMIN);
  await page.goto(`/penalties?userId=${buyer.id}&status=ALL`, { waitUntil: 'load', timeout: 60_000 });
  await expect(page.locator('[data-penalties="ready"]')).toBeVisible({ timeout: 30_000 });

  // Issue: both fields are checked before anything is sent.
  await page.locator('[data-penalty-issue]').click();
  const issue = page.locator('[data-penalty-issue-dialog]');
  await issue.getByRole('button', { name: 'Issue' }).click();
  await expect(issue.getByText('An amount from ₱1 to ₱1,000.')).toBeVisible();
  await expect(issue.getByText('Say what happened (at least 5 characters).')).toBeVisible();
  expect(await db().penalty.count({ where: { userId: buyer.id } })).toBe(0);
  await issue.locator('input[name="amount"]').fill('35');
  await issue.locator('textarea[name="reason"]').fill('Left the locker door open after pickup');
  await issue.getByRole('button', { name: 'Issue' }).click();
  await expect(issue).toBeHidden();
  const issued = await db().penalty.findFirstOrThrow({ where: { userId: buyer.id } });
  expect(issued).toMatchObject({ kind: 'ADMIN_ISSUED', status: 'OPEN', reason: 'Left the locker door open after pickup' });
  expect(Number(issued.amount)).toBe(35);
  await expect(page.locator(`[data-penalty="${issued.id}"]`)).toBeVisible();

  // Waive: a note is required; nothing is credited.
  const before = await world.balance(buyer);
  await page.locator(`[data-penalty="${issued.id}"] [data-penalty-waive]`).click();
  const waive = page.locator('[data-penalty-waive-dialog]');
  await waive.getByRole('button', { name: 'Waive it' }).click();
  await expect(waive.getByText('Say why it is waived.')).toBeVisible();
  await waive.locator('textarea[name="note"]').fill('First time, a warning is enough');
  await waive.getByRole('button', { name: 'Waive it' }).click();
  await expect(page.locator(`[data-penalty="${issued.id}"]`)).toHaveAttribute('data-status', 'WAIVED');
  expect((await db().penalty.findUniqueOrThrow({ where: { id: issued.id } })).status).toBe('WAIVED');
  expect(await world.balance(buyer)).toBeCloseTo(before, 2);

  // Two wrong-item returns put the account on hold; the page lists it; Lift clears it in the DB.
  for (const reason of ['A different item came back', 'Again a different item']) {
    expect((await api.post('/api/penalties/admin', { headers: admin, data: { userId: buyer.id, kind: 'WRONG_ITEM_RETURN', reason } })).status()).toBe(201);
  }
  await page.reload();
  await expect(page.locator(`[data-held="${buyer.id}"]`)).toBeVisible({ timeout: 30_000 });
  await page.locator(`[data-held="${buyer.id}"] [data-held-lift]`).click();
  await page.locator('[data-held-lift-dialog]').getByRole('button', { name: 'Lift the hold' }).click();
  await expect(page.locator(`[data-held="${buyer.id}"]`)).toBeHidden();
  expect((await db().user.findUniqueOrThrow({ where: { id: buyer.id } })).restrictedUntilReviewAt).toBeNull();
});

test('without an admin session the page is not reachable', async ({ page }) => {
  await page.goto('/penalties', { waitUntil: 'load', timeout: 60_000 });
  await page.waitForURL((u) => u.pathname.startsWith('/auth/login'), { timeout: 30_000 });
});

// Phase 5E E11.6: a left-open penalty shows its item and the locker opening on the admin row; the user's own page names them too.
test('a penalty shows what it is about: the item and the locker opening (admin and the user)', async ({ page, api, seller, world }) => {
  const admin = await world.asAdmin();
  const item = await world.listItem(seller, { title: 'Penalty evidence row', price: 90 });
  expect((await api.post('/api/items/verify-seller-code', { data: { code: item.sellerCode, open: true } })).status()).toBe(200);
  const opening = await db().lockerOpening.findFirstOrThrow({ where: { itemId: item.id }, orderBy: { unlockedAt: 'desc' } });
  expect((await api.post(`/api/openings/admin/${opening.id}/review`, { headers: admin, data: { closed: false, note: 'Door left open in the clip' } })).status()).toBe(200);
  const penaltyId = (await db().lockerOpening.findUniqueOrThrow({ where: { id: opening.id } })).penaltyId!;

  await loginUI(page, ADMIN);
  await page.goto(`/penalties?userId=${seller.id}`, { waitUntil: 'load', timeout: 60_000 });
  const ev = page.locator(`[data-penalty="${penaltyId}"] [data-penalty-evidence]`);
  await expect(ev).toContainText('Penalty evidence row');
  await expect(ev).toContainText(`locker ${opening.slotId} opened`);

  await page.context().clearCookies();
  const shop = process.env.SHOP_URL ?? 'http://localhost:3000';
  await page.goto(`${shop}/auth/login`, { waitUntil: 'load', timeout: 60_000 });
  await page.locator('input[type="email"], input[name="email"]').first().fill(seller.email);
  await page.locator('input[type="password"]').first().fill(seller.password);
  await page.locator('button[type="submit"]').first().click();
  await page.waitForURL((u) => !u.pathname.startsWith('/auth/login'), { timeout: 30_000 });
  await page.goto(`${shop}/penalties`, { waitUntil: 'load', timeout: 60_000 });
  const mine = page.locator('[data-penalty-evidence]').first();
  await expect(mine).toContainText('About Penalty evidence row');
  await expect(page.locator('a[data-penalty-recording]')).toHaveCount(0);
});
