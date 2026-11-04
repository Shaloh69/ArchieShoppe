import type { Page } from '@playwright/test';
import { API_URL, db, expect, register, test, type Account } from '../_works';

/**
 * components/review-card works check (design/references/components/review-card/NOTES.md): the harness's
 * live cells (?live=write&order=..., ?live=reviews&seller=...) against the real API and DB.
 * 1 posting a review writes the row and draws the card; 2 the list and summary equal the API's numbers;
 * 3 refusals before sending make no request; 4 the API's refusals as written create nothing;
 * 5 a public card never shows the full surname.
 */

test.describe.configure({ mode: 'serial', timeout: 120_000 });

async function signIn(page: Page, who: Account) {
  const login = await page.request.post(`${API_URL}/api/auth/login`, { data: { email: who.email, password: who.password } });
  expect(login.status()).toBe(200);
}

const write = (page: Page) => page.locator('[data-live-write]');
const form = (page: Page) => page.locator('[data-review-write="form"]');
const star = (page: Page, n: number) => page.locator(`[data-star="${n}"]`);

async function openWrite(page: Page, orderId: string) {
  await page.goto(`/harness/components/review-card?live=write&order=${orderId}`, { waitUntil: 'load', timeout: 60_000 });
  await expect(form(page)).toBeVisible({ timeout: 30_000 });
}

async function openList(page: Page, sellerId: string) {
  await page.goto(`/harness/components/review-card?live=reviews&seller=${sellerId}`, { waitUntil: 'load', timeout: 60_000 });
  await expect(page.locator('[data-review-list]:not([data-review-list="loading"])')).toBeVisible({ timeout: 30_000 });
}

async function completed(world: any, buyer: Account, seller: Account, title: string, price = 150) {
  await world.fund(buyer, 1000);
  const item = await world.listItem(seller, { title, price });
  const order = await world.buy(buyer, item.id);
  return order as { id: string };
}

test.describe('review card', () => {
  test('posting a review writes the row and draws the card; the list and summary read the real data', async ({ page, api, buyer, seller, created, world }) => {
    const o1 = await completed(world, buyer, seller, 'Works review calculator');
    const admin = await world.asAdmin();
    expect((await api.post(`/api/orders/${o1.id}/complete`, { headers: admin })).status()).toBe(200);

    await signIn(page, buyer);
    await openWrite(page, o1.id);
    const requests: string[] = [];
    page.on('request', (r) => r.method() === 'POST' && r.url().includes('/api/reviews') && requests.push(r.postData() ?? ''));
    await star(page, 4).click();
    await page.getByLabel(/Tell others about it/).fill('Works review: lovely, on time.');
    await page.locator('[data-review-submit]').click();

    const card = page.locator('[data-review-posted]');
    await expect(card).toBeVisible();
    await expect(card).toHaveAttribute('data-rating', '4');
    await expect(card.locator('[data-review-text]')).toHaveText('Works review: lovely, on time.');
    expect(JSON.parse(requests[0])).toEqual({ orderId: o1.id, rating: 4, comment: 'Works review: lovely, on time.' });
    const row = await db().review.findFirst({ where: { orderId: o1.id } });
    expect(row).toMatchObject({ rating: 4, comment: 'Works review: lovely, on time.', reviewerId: buyer.id, sellerId: seller.id });

    // A second buyer and order, two stars, no comment.
    const buyer2 = await register(api, 'BUYER', created);
    const o2 = await completed(world, buyer2, seller, 'Works review lamp', 120);
    expect((await api.post(`/api/orders/${o2.id}/complete`, { headers: admin })).status()).toBe(200);
    await signIn(page, buyer2);
    await openWrite(page, o2.id);
    await star(page, 2).click();
    await page.locator('[data-review-submit]').click();
    await expect(page.locator('[data-review-posted]')).toHaveAttribute('data-rating', '2');
    await expect(page.locator('[data-review-posted] [data-review-text]')).toHaveAttribute('data-review-text', 'none');

    const api2 = await (await api.get(`/api/reviews?sellerId=${seller.id}`)).json();
    expect(api2.totalReviews).toBe(2);
    await openList(page, seller.id);
    const summary = page.locator('[data-review-summary="full"]');
    await expect(summary).toHaveAttribute('data-count', String(api2.totalReviews));
    await expect(summary.locator('[data-summary-number]')).toHaveText('3.0');
    expect(api2.avgRating).toBe(3);
    await expect(page.locator('[data-level="4"]')).toHaveAttribute('data-level-count', '1');
    await expect(page.locator('[data-level="2"]')).toHaveAttribute('data-level-count', '1');
    await expect(page.locator('[data-level="5"]')).toHaveAttribute('data-level-count', '0');
    await expect(page.locator('[data-review-card]')).toHaveCount(2);

    // 5: first name and last initial only; "Works Buyer" is the throwaway's whole name.
    const names = await page.locator('[data-review-name]').allTextContents();
    expect(names.every((n) => n === 'Works B.')).toBe(true);
    expect(await page.content()).not.toContain('Works Buyer');
  });

  test('no stars and a comment over 1,000 characters are refused in the page with no request made', async ({ page, buyer, seller, world }) => {
    const order = await completed(world, buyer, seller, 'Works review bag');
    await signIn(page, buyer);
    await openWrite(page, order.id);
    let posts = 0;
    page.on('request', (r) => r.method() === 'POST' && r.url().includes('/api/reviews') && posts++);

    await page.locator('[data-review-submit]').click();
    await expect(page.locator('[data-error-summary]')).toContainText('Choose a star rating');

    await star(page, 5).click();
    await page.getByLabel(/Tell others about it/).fill('x'.repeat(1001));
    await expect(page.locator('[data-count="over"]')).toBeVisible();
    await page.locator('[data-review-submit]').click();
    await expect(page.locator('[data-error-summary]')).toContainText('1000 characters');
    expect(posts).toBe(0);
    expect(await db().review.count({ where: { orderId: order.id } })).toBe(0);
  });

  test("the API's refusals are shown as written and nothing is created", async ({ page, api, buyer, seller, world }) => {
    const order = await completed(world, buyer, seller, 'Works review jacket');

    // 400: a HELD order cannot be reviewed.
    await signIn(page, buyer);
    await openWrite(page, order.id);
    await star(page, 5).click();
    await page.locator('[data-review-submit]').click();
    await expect(page.locator('[data-summary-message]')).toHaveText('Can only review completed orders');
    expect(await db().review.count({ where: { orderId: order.id } })).toBe(0);

    // 403: the seller is not the buyer.
    await signIn(page, seller);
    await openWrite(page, order.id);
    await star(page, 5).click();
    await page.locator('[data-review-submit]').click();
    await expect(page.locator('[data-summary-message]')).toHaveText('Only the buyer can review this order');

    // 409: a second review on the same order.
    expect((await api.post(`/api/orders/${order.id}/complete`, { headers: await world.asAdmin() })).status()).toBe(200);
    await signIn(page, buyer);
    await openWrite(page, order.id);
    await star(page, 3).click();
    await page.locator('[data-review-submit]').click();
    await expect(page.locator('[data-review-posted]')).toBeVisible();
    await openWrite(page, order.id);
    await star(page, 1).click();
    await page.locator('[data-review-submit]').click();
    await expect(page.locator('[data-summary-message]')).toHaveText('Order already reviewed');
    expect(await db().review.count({ where: { orderId: order.id } })).toBe(1);

    // Offline: nothing is posted.
    const fresh = await completed(world, buyer, seller, 'Works review scarf', 90);
    expect((await api.post(`/api/orders/${fresh.id}/complete`, { headers: await world.asAdmin() })).status()).toBe(200);
    await openWrite(page, fresh.id);
    await star(page, 5).click();
    await page.context().setOffline(true);
    await page.locator('[data-review-submit]').click();
    await expect(page.locator('[data-summary-message]')).toContainText('You are offline');
    await page.context().setOffline(false);
    expect(await db().review.count({ where: { orderId: fresh.id } })).toBe(0);
  });
});
