import type { Page } from '@playwright/test';
import { API_URL, db, expect, expectFocusOrder, test, type Account } from '../_works';

/**
 * shop/elements/rating-stars works check (design/references/shop/elements/rating-stars/NOTES.md):
 * a seller's rating on screen is GET /api/reviews' own (the number to one decimal, the count, the
 * stars to the nearest half, "No reviews yet" at none), and a review posted through the input is
 * one real `reviews` row: only by the buyer, only once the order is COMPLETED, once per order. The
 * summary follows each post.
 *
 * Serial: the review test lists items (locker slots).
 */

test.describe.configure({ mode: 'serial' });

async function signIn(page: Page, who: Account) {
  const login = await page.request.post(`${API_URL}/api/auth/login`, { data: { email: who.email, password: who.password } });
  expect(login.status()).toBe(200);
}

const oneDecimal = (avg: number) => (Math.round(Math.round(avg * 1000) / 100) / 10).toFixed(1);
const halves = (avg: number) => Math.round(Math.round(avg * 1000) / 500) / 2;

async function openSeller(page: Page, sellerId: string) {
  await page.goto(`/harness/elements/rating-stars?live=seller&seller=${sellerId}`, { waitUntil: 'load', timeout: 60_000 });
  await expect(page.locator('[data-live-seller]')).toHaveAttribute('data-live-seller', 'ready', { timeout: 20_000 });
}

/** The live summary equals what the API serves for this seller right now. */
async function expectSummary(page: Page, api: import('@playwright/test').APIRequestContext, sellerId: string) {
  const r = await (await api.get(`/api/reviews?sellerId=${sellerId}`)).json();
  const live = page.locator('[data-live-seller]');
  const full = live.locator('[data-rating-summary="full"]');
  const compact = live.locator('[data-rating-summary="compact"]');
  await expect(full).toHaveAttribute('data-count', String(r.totalReviews));
  if (r.totalReviews === 0) {
    await expect(full).toHaveText('No reviews yet');
    await expect(full.locator('.rating-star')).toHaveCount(0);
    await expect(compact).toHaveText('No reviews yet');
    return r;
  }
  const noun = r.totalReviews === 1 ? 'review' : 'reviews';
  await expect(full.locator('[data-rating-number]')).toHaveText(oneDecimal(r.avgRating));
  await expect(full.locator('[data-rating-count]')).toHaveText(` · ${r.totalReviews} ${noun}`);
  await expect(full.locator('[data-stars]')).toHaveAttribute('data-stars', String(halves(r.avgRating)));
  const steps = halves(r.avgRating);
  await expect(full.locator('.rating-star[data-fill="1"]')).toHaveCount(Math.floor(steps));
  await expect(full.locator('.rating-star[data-fill="0.5"]')).toHaveCount(steps % 1 ? 1 : 0);
  // Heard with its scale and its noun.
  await expect(full).toContainText(`${oneDecimal(r.avgRating)} out of 5 · ${r.totalReviews} ${noun}`);
  await expect(compact).toContainText(`${oneDecimal(r.avgRating)} out of 5 · ${r.totalReviews} ${noun}`);
  return r;
}

async function reread(page: Page) {
  const shell = page.locator('[data-live-reads]');
  const seen = Number(await shell.getAttribute('data-live-reads'));
  await page.locator('[data-live-reread]').click();
  await expect(shell).toHaveAttribute('data-live-reads', String(seen + 1));
}

async function openReview(page: Page, orderId: string, sellerId: string) {
  await page.goto(`/harness/elements/rating-stars?live=review&order=${orderId}&seller=${sellerId}`, { waitUntil: 'load', timeout: 60_000 });
  await expect(page.locator('[data-live-seller]')).toHaveAttribute('data-live-seller', 'ready', { timeout: 20_000 });
}

/** Post the form and wait for its answer (one more post than seen). */
async function post(page: Page) {
  const form = page.locator('[data-live-review]');
  const seen = Number(await form.getAttribute('data-live-posts'));
  await form.getByRole('button', { name: 'Post review' }).click();
  await expect(form).toHaveAttribute('data-live-posts', String(seen + 1), { timeout: 20_000 });
  return form.locator('[data-live-message]');
}

test.describe('rating stars', () => {
  test("every reviewed seller's rating is the API's, and a seller with none says so", async ({ page, api, seller }) => {
    const sellers: { sellerId: string }[] = await db().review.groupBy({ by: ['sellerId'] });
    expect(sellers.length).toBeGreaterThan(0);
    for (const { sellerId } of sellers) {
      await openSeller(page, sellerId);
      const r = await expectSummary(page, api, sellerId);
      expect(r.totalReviews).toBeGreaterThan(0);
    }
    // A fresh seller: avgRating 0, never drawn as five empty stars.
    await openSeller(page, seller.id);
    const r = await expectSummary(page, api, seller.id);
    expect(r).toMatchObject({ avgRating: 0, totalReviews: 0 });
  });

  test('a buyer reviews a completed order once; the summary follows; the seller cannot', async ({ page, api, buyer, seller, world }) => {
    test.slow();
    const admin = await world.asAdmin();
    const first = await world.listItem(seller, { title: `Rating first ${Date.now()}`, price: 100 });
    const second = await world.listItem(seller, { title: `Rating second ${Date.now()}`, price: 100 });
    await world.fund(buyer, 250);
    const o1 = await world.buy(buyer, first.id);
    const o2 = await world.buy(buyer, second.id);

    await signIn(page, buyer);
    await openReview(page, o1.id, seller.id);
    await expectSummary(page, api, seller.id);
    const form = page.locator('[data-live-review]');
    const stars = form.locator('[data-rating-input]');

    // Not chosen yet: stopped in the form, no request.
    let requests = 0;
    page.on('request', (r) => {
      if (r.method() === 'POST' && new URL(r.url()).pathname === '/api/reviews') requests++;
    });
    await form.getByRole('button', { name: 'Post review' }).click();
    await expect(form.locator('[data-field-error]')).toHaveText('Error: Choose a star rating');
    expect(requests).toBe(0);

    // Still HELD: the API refuses, the form says why, no row.
    await form.getByRole('radio', { name: '3 stars, Okay' }).check();
    let message = await post(page);
    await expect(message).toHaveAttribute('data-live-message', 'error');
    await expect(message).toHaveText('You can review this order once it is complete.');
    expect(requests).toBe(1);
    expect(await db().review.count({ where: { orderId: o1.id } })).toBe(0);

    for (const o of [o1, o2]) {
      expect((await api.post(`/api/orders/${o.id}/complete`, { headers: admin })).status()).toBe(200);
    }

    // Four stars by keyboard: one Tab stop, the arrows choose. Then the comment and the button.
    await page.reload({ waitUntil: 'load' });
    await expect(page.locator('[data-live-seller]')).toHaveAttribute('data-live-seller', 'ready', { timeout: 20_000 });
    await expectFocusOrder(page, ['1 star, Poor', 'Post review']);
    await form.getByRole('radio', { name: '1 star, Poor' }).focus();
    for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Tab');
    await expect(form.getByLabel('Comment')).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(form.getByRole('radio', { name: '4 stars, Good' })).toBeChecked();
    await expect(form.getByRole('radio', { name: '4 stars, Good' })).toBeFocused();
    await expect(stars).toHaveAttribute('data-rating-input', '4');
    await expect(form.locator('[data-rating-said]')).toHaveText('Good · 4 of 5');
    await form.getByLabel('Comment').fill('Item exactly as listed, quick drop-off.');
    message = await post(page);
    await expect(message).toHaveAttribute('data-live-message', 'done');
    await expect(message).toContainText('Your review is posted.');
    await expect(message.locator('[data-rating-value]')).toHaveAttribute('data-rating-value', '4');

    const rows = await db().review.findMany({ where: { sellerId: seller.id } });
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ orderId: o1.id, reviewerId: buyer.id, sellerId: seller.id, rating: 4, comment: 'Item exactly as listed, quick drop-off.' });
    await expect(page.locator('[data-live-seller] [data-rating-summary="full"]')).toContainText('4.0 out of 5 · 1 review');
    await expectSummary(page, api, seller.id);

    // The same order again: 409, said in the form, still one row.
    message = await post(page);
    await expect(message).toHaveAttribute('data-live-message', 'error');
    await expect(message).toHaveText('You have already reviewed this order.');
    expect(await db().review.count({ where: { orderId: o1.id } })).toBe(1);

    // The second order (once per order, not once per seller): one star by a click.
    await openReview(page, o2.id, seller.id);
    await form.locator('[data-star="1"]').click();
    await expect(form.locator('[data-rating-said]')).toHaveText('Poor · 1 of 5');
    message = await post(page);
    await expect(message).toHaveAttribute('data-live-message', 'done');
    expect(await db().review.count({ where: { sellerId: seller.id } })).toBe(2);
    const full = page.locator('[data-live-seller] [data-rating-summary="full"]');
    await expect(full).toContainText('2.5 out of 5 · 2 reviews');
    await expect(full.locator('.rating-star[data-fill="1"]')).toHaveCount(2);
    await expect(full.locator('.rating-star[data-fill="0.5"]')).toHaveCount(1);
    await reread(page);
    await expectSummary(page, api, seller.id);

    // The seller on the buyer's order: 403, said, no row.
    await page.context().clearCookies();
    await signIn(page, seller);
    await openReview(page, o2.id, seller.id);
    await form.locator('[data-star="5"]').click();
    message = await post(page);
    await expect(message).toHaveText('Only the buyer of this order can review it.');
    expect(await db().review.count({ where: { sellerId: seller.id } })).toBe(2);
  });
});
