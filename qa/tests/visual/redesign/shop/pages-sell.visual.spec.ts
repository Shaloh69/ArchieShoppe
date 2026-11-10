import type { Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { loginAs } from '../../_visual-helpers';
import { listingPhotos } from '../../../_listing-media';
import { shot, test, withState, type PageState, accountLoaded } from '../_redesign';

/**
 * pages/shop-sell (Phase 5D): signed out, buyer gate, details, field errors, plan, review, created, plans error and loading,
 * at every shop viewport with the reduced-motion twin, from frozen API responses. Reference: design/references/pages/shop-home/
 * Phase 5E E11.3: the details step with photos and a video chosen (generated swatches and the fixture clip: the same pixels
 * every run).
 */

const CLIP = readFileSync(resolve(__dirname, '../../../../fixtures/media/turning-item.webm'));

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

/** Phase 5E E2.3: the seller's rented lockers, frozen (none unless a test gives some). */
const MY_LOCKERS = [
  {
    id: 'sub-empty', userId: 'u', slotId: 'S-02', planId: 'p', startsAt: '2026-11-01T02:00:00.000Z', endsAt: '2026-11-15T02:00:00.000Z',
    status: 'ACTIVE', endedAt: null, daysLeft: 9, plan: { id: 'p', planKey: 'two-weeks', name: 'Two weeks', durationDays: 14, price: '60.00' }, items: [],
  },
  {
    id: 'sub-sold', userId: 'u', slotId: 'S-03', planId: 'p', startsAt: '2026-11-01T02:00:00.000Z', endsAt: '2026-11-12T02:00:00.000Z',
    status: 'ACTIVE', endedAt: null, daysLeft: 6, plan: { id: 'p', planKey: 'two-weeks', name: 'Two weeks', durationDays: 14, price: '60.00' },
    items: [{ id: 'it-sold', title: 'UCLM Intramurals Jersey', status: 'SOLD', imageUrl: null, price: '250.00', slotId: 'S-03' }],
  },
  {
    id: 'sub-busy', userId: 'u', slotId: 'S-05', planId: 'p', startsAt: '2026-11-01T02:00:00.000Z', endsAt: '2026-11-09T02:00:00.000Z',
    status: 'ACTIVE', endedAt: null, daysLeft: 3, plan: { id: 'p', planKey: 'two-weeks', name: 'Two weeks', durationDays: 14, price: '60.00' },
    items: [{ id: 'it-busy', title: 'Casio fx-991ES Plus calculator', status: 'PENDING', imageUrl: null, price: '450.00', slotId: 'S-05' }],
  },
];

async function asSeller(page: any, state: PageState = 'populated', lockers: object[] = []) {
  await loginAs(page, 'seller');
  await frozenWallet(page);
  await page.route((u: URL) => u.pathname === '/api/subscriptions/mine', (r: any) => r.fulfill({ json: { subscriptions: lockers } }));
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

async function toPlan(page: any, lockers: object[] = []) {
  await asSeller(page, 'populated', lockers);
  await page.locator(ready('ready')).waitFor({ timeout: 30_000 });
  await page.getByLabel('Title').fill('Desk lamp with clamp');
  await page.getByLabel('Description').fill('Works fine, a little scuffed.');
  await page.getByLabel('Price').fill('450');
  await page.locator('[data-sell-photo-input]').setInputFiles(listingPhotos(3));
  await page.locator('[data-sell-next]').click();
  await page.locator('[data-sell-form="plan"]').waitFor();
}

test('sell photos and video chosen', { tag: '@pages/shop-sell' }, async ({ page }) => {
  await asSeller(page);
  await page.locator(ready('ready')).waitFor({ timeout: 30_000 });
  await page.locator('[data-sell-photo-input]').setInputFiles(listingPhotos(4));
  await page.locator('[data-sell-video-input]').setInputFiles({ name: 'turning-item.webm', mimeType: 'video/webm', buffer: CLIP });
  const preview = page.locator('[data-sell-video-preview]');
  await preview.evaluate(
    (v: HTMLVideoElement) => new Promise<void>((done) => (v.readyState >= 2 ? done() : v.addEventListener('loadeddata', () => done(), { once: true }))),
  );
  await page.locator('[data-sell-photo-tile="3"] img').evaluate((img: HTMLImageElement) => img.decode());
  await snap(page, 'shop-sell-photos');
});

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
    await accountLoaded(page); // the marker reads "loading" before sign-in too (_redesign.ts)
    await page.locator(ready(state === 'error' ? 'failed' : 'loading')).waitFor({ timeout: 30_000 });
    // data-sell-ready is also "loading" while the SESSION loads (the auth gate's own value), before the form exists. The state
    // captured is "signed in, plans still loading": wait for the stepper (rendered only for a seller) so the shot cannot win
    // the race against sign-in. It lost it on the server dev stack (2026-11-09), never locally, by timing alone.
    if (state === 'loading') await page.locator('[data-sell-stepper]').waitFor({ timeout: 30_000 });
    await snap(page, `shop-sell-${state}`);
  });
}

// Phase 5E E2.3: a seller with lockers picks one (no charge; a locker with a sold listing is replaced; one with an open order
// is disabled) or rents a new one; the review of a reused locker says nothing is paid.
test('sell my lockers', { tag: '@pages/shop-sell' }, async ({ page }) => {
  await toPlan(page, MY_LOCKERS);
  await page.locator('[data-sell-lockers]').waitFor();
  await snap(page, 'shop-sell-my-lockers');
});

test('sell review my locker', { tag: '@pages/shop-sell' }, async ({ page }) => {
  await toPlan(page, MY_LOCKERS);
  await page.locator('[data-sell-lockers]').getByText('Locker S-03', { exact: true }).click();
  await page.locator('[data-sell-next]').click();
  await page.locator('[data-sell-reuse="sub-sold"]').waitFor();
  await snap(page, 'shop-sell-review-my-locker');
});
