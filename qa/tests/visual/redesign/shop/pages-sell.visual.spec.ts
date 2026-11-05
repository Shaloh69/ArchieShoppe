import type { Page } from '@playwright/test';
import { loginAs } from '../../_visual-helpers';
import { shot, test, withState, type PageState } from '../_redesign';

/**
 * pages/shop-sell (Phase 5D): signed out, buyer gate, details, field errors, plan, review, created, plans error and loading,
 * at every shop viewport with the reduced-motion twin, from frozen API responses. Reference: design/references/pages/shop-home/
 */

const SELL = process.env.SELL_PATH ?? '/harness/pages/shop-sell';
/** Step changes scroll the window; a full-page capture would draw the sticky nav at that offset, over the content. */
async function snap(page: Page, name: string) {
  await page.evaluate(() => window.scrollTo(0, 0));
  await shot(page, name);
}

const REQ = { '/api/lockers/plans': 'plans', '/api/lockers': 'lockers' };
const ready = (s: string) => `[data-sell-ready="${s}"]`;

// The demo account's wallet moves between suites: freeze what the page reads of it.
async function frozenWallet(page: any) {
  await page.route((u: URL) => u.pathname === '/api/auth/me', async (route: any) => {
    const res = await route.fetch();
    const body = await res.json();
    body.user.walletBalance = '1000.00';
    await route.fulfill({ response: res, json: body });
  });
}

async function asSeller(page: any, state: PageState = 'populated') {
  await loginAs(page, 'seller');
  await frozenWallet(page);
  await withState(page, 'shop/pages/sell', state, REQ);
  await page.goto(SELL, { waitUntil: 'load', timeout: 60_000 });
}

test('sell signed out', { tag: '@pages/shop-sell' }, async ({ page }) => {
  await page.goto(SELL, { waitUntil: 'load', timeout: 60_000 });
  await page.locator(ready('signed-out')).waitFor({ timeout: 30_000 });
  await snap(page, 'shop-sell-signed-out');
});

test('sell buyer gate', { tag: '@pages/shop-sell' }, async ({ page }) => {
  await loginAs(page, 'buyer');
  await frozenWallet(page);
  await page.goto(SELL, { waitUntil: 'load', timeout: 60_000 });
  await page.locator(ready('buyer')).waitFor({ timeout: 30_000 });
  await snap(page, 'shop-sell-buyer');
});

test('sell details', { tag: '@pages/shop-sell' }, async ({ page }) => {
  await asSeller(page);
  await page.locator(ready('ready')).waitFor({ timeout: 30_000 });
  await snap(page, 'shop-sell-details');
});

test('sell field errors', { tag: '@pages/shop-sell' }, async ({ page }) => {
  await asSeller(page);
  await page.locator(ready('ready')).waitFor({ timeout: 30_000 });
  await page.locator('[data-sell-next]').click();
  await page.getByRole('alert').first().waitFor();
  await snap(page, 'shop-sell-field-errors');
});

async function toPlan(page: any) {
  await asSeller(page);
  await page.locator(ready('ready')).waitFor({ timeout: 30_000 });
  await page.getByLabel('Title').fill('Desk lamp with clamp');
  await page.getByLabel('Description').fill('Works fine, a little scuffed.');
  await page.getByLabel('Price').fill('450');
  await page.locator('[data-sell-next]').click();
  await page.locator('[data-sell-form="plan"]').waitFor();
}

test('sell plan', { tag: '@pages/shop-sell' }, async ({ page }) => {
  await toPlan(page);
  await snap(page, 'shop-sell-plan');
});

test('sell review', { tag: '@pages/shop-sell' }, async ({ page }) => {
  await toPlan(page);
  await page.locator('[data-sell-plans] input[type="radio"]').first().check();
  await page.locator('[data-sell-next]').click();
  await page.locator('[data-sell-review]').waitFor();
  await snap(page, 'shop-sell-review');
});

test('sell created', { tag: '@pages/shop-sell' }, async ({ page }) => {
  await toPlan(page);
  await page.route((u) => u.pathname === '/api/items', (r) =>
    r.request().method() === 'POST'
      ? r.fulfill({ status: 201, json: { item: { id: 'frozen-item', title: 'Desk lamp with clamp', status: 'DRAFT', slotId: 'S-02', sellerCode: 'K7M2QX', price: '450', category: 'Tech', condition: 'GOOD', description: 'x', sellerId: 's', createdAt: '2026-11-05T00:00:00.000Z', updatedAt: '2026-11-05T00:00:00.000Z' } } })
      : r.continue(),
  );
  await page.locator('[data-sell-plans] input[type="radio"]').first().check();
  await page.locator('[data-sell-next]').click();
  await page.locator('[data-sell-review]').waitFor();
  await page.locator('[data-sell-next="pay"]').click();
  await page.locator('[data-sell-created]').waitFor({ timeout: 30_000 });
  await snap(page, 'shop-sell-created');
});

for (const state of ['error', 'loading'] as PageState[]) {
  test(`sell plans ${state}`, { tag: '@pages/shop-sell' }, async ({ page }) => {
    await asSeller(page, state);
    await page.locator(ready(state === 'error' ? 'failed' : 'loading')).waitFor({ timeout: 30_000 });
    await snap(page, `shop-sell-${state}`);
  });
}
