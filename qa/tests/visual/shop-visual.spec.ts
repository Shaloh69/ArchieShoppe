import { test, type Page } from '@playwright/test';
import { FROZEN_NOW, frozenWallet, withState } from './redesign/_redesign';
import { expectLoadingStateScreenshot, expectRouteScreenshot, loginAs, realHistoryOrderId } from './_visual-helpers';

/**
 * Phase 5 §5.3 — pixel-diff regression baselines for every shop route (Phase 2's own
 * checklist). This is check #2 of §5.2's two-tier strategy: "did a later change silently
 * break this page's layout", not a template-conformance review (that's the manual,
 * human-reviewed sign-off already recorded per-route in phases/PHASE-2-page-templates.md).
 *
 * Deterministic data: the already-seeded local dev DB (server/prisma/seed.ts +
 * seed-dev-fixtures.ts), not a fresh throwaway fixture per run — §5.3 explicitly warns
 * against diffing against "real fluctuating admin metrics"; the seeded demo accounts are
 * the fixed dataset this suite is meant to run against.
 */


// Rebuilt pages show relative dates; pin the clock as the redesign specs do (redesign/_redesign.ts FROZEN_NOW).
test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(FROZEN_NOW);
});

test.describe('shop — public routes', () => {
  test('landing', async ({ page }) => {
    // Frozen API responses (the rebuilt home shows live listings and locker states, which other suites change).
    await withState(page, 'shop/pages/home', 'populated', { '/api/items/summary': 'summary', '/api/lockers': 'lockers', '/api/config/platform-fee': 'fee', '/api/items?sortBy=newest&limit=8': 'fresh' });
    await expectRouteScreenshot(page, '/', 'shop-landing.png');
  });

  test('auth/login', async ({ page }) => {
    await expectRouteScreenshot(page, '/auth/login', 'shop-auth-login.png');
  });

  test('auth/register', async ({ page }) => {
    await expectRouteScreenshot(page, '/auth/register', 'shop-auth-register.png');
  });
});

test.describe('shop — buyer routes', () => {
  test.beforeEach(async ({ page }) => {
    await loginAs(page, 'buyer');
  });

  test('browse', async ({ page }) => {
    await withState(page, 'shop/pages/browse', 'populated', { '/api/items/summary': 'summary', '/api/lockers': 'lockers', '/api/items?limit=12&page=1': 'browse' });
    await expectRouteScreenshot(page, '/browse', 'shop-browse.png');
  });

  // Phase 5B §5B.5: the card-grid skeleton + tote-drop <LoadingStage/> chip.
  test('browse — loading state', async ({ page }) => {
    await expectLoadingStateScreenshot(page, '/browse', '**/api/items?**', 'shop-browse-loading.png', '[data-browse-ready="loading"]');
  });

  // Frozen item + seller reviews (qa/fixtures/visual/). Live, this showed whichever item
  // was newest (other suites leak items) and a wishlist count other suites toggle.
  test('item detail', async ({ page }) => {
    // The rebuilt item page (pages/shop-item-id), from its frozen API responses.
    const id = 'cmusqvwee000p12vq5nruw0id';
    await withState(page, 'shop/pages/item-id', 'populated', { [`/api/items/${id}`]: 'item', '/api/reviews?sellerId=cmusqvwas000612vqd1sujsat': 'reviews', '/api/config/platform-fee': 'fee', '/api/items?category=Tech&limit=5': 'more' });
    await expectRouteScreenshot(page, `/item/${id}`, 'shop-item-detail.png');
  });

  test('profile', async ({ page }) => {
    // The rebuilt profile (pages/shop-profile), with a frozen wallet and the frozen purchase count.
    await frozenWallet(page);
    await withState(page, 'shop/pages/profile', 'populated', { '/api/orders/my/purchases?limit=1': 'purchases' });
    // E11.5: the verification card, frozen as verified (the demo buyer is seeded verified).
    await page.route((u: URL) => u.pathname === '/api/verification/mine', (r) =>
      r.fulfill({ json: { isVerified: true, request: { id: 'vr-frozen', status: 'APPROVED', reason: null, createdAt: '2026-11-03T02:00:00.000Z', decidedAt: '2026-11-04T03:00:00.000Z', photoUrl: '/api/verification/vr-frozen/photo' } } }),
    );
    await expectRouteScreenshot(page, '/profile', 'shop-profile.png');
  });
});

test.describe('shop — seller routes', () => {
  test.beforeEach(async ({ page }) => {
    await loginAs(page, 'seller');
  });

  test('sell', async ({ page }) => {
    // The rebuilt sell page (pages/shop-sell), from its frozen API responses and a frozen wallet.
    await frozenWallet(page);
    await withState(page, 'shop/pages/sell', 'populated', { '/api/lockers/plans': 'plans', '/api/lockers': 'lockers' });
    await expectRouteScreenshot(page, '/sell', 'shop-sell.png');
  });

  test('listings', async ({ page }) => {
    // The rebuilt listings page (pages/shop-listings), from its frozen API responses and a frozen wallet.
    await frozenWallet(page);
    await withState(page, 'shop/pages/listings', 'populated', { '/api/items/my/listings': 'listings' });
    await expectRouteScreenshot(page, '/listings', 'shop-listings.png');
  });
});

test.describe('shop — demo history account routes', () => {
  // buyer@demo.com has zero orders (PROGRESS.md, 2026-09-25) — these three need an
  // account with real purchase/wallet history to show real content, not an empty state.
  test.beforeEach(async ({ page }) => {
    await loginAs(page, 'history');
  });

  test('history', async ({ page }) => {
    // The rebuilt orders page (pages/shop-history), from the history account's frozen purchases.
    await frozenWallet(page);
    await withState(page, 'shop/pages/history', 'populated', { '/api/orders/my/purchases?limit=50': 'purchases' });
    await expectRouteScreenshot(page, '/history', 'shop-history.png');
  });

  test('wallet', async ({ page }) => {
    // The rebuilt wallet page (pages/shop-wallet), from the history account's frozen wallet responses.
    await frozenWallet(page, '1566.00');
    await withState(page, 'shop/pages/wallet', 'populated', {
      '/api/wallet/balance': 'balance',
      '/api/wallet/transactions?limit=30': 'transactions',
      '/api/wallet/payments?limit=100': 'payments',
      '/api/wallet/payments?limit=10': 'payments10',
      '/api/orders/my/purchases?limit=100': 'purchases',
      '/api/wallet/cashouts?limit=10': 'cashouts',
      '/api/wallet/payment-options': 'options',
    });
    await expectRouteScreenshot(page, '/wallet', 'shop-wallet.png');
  });

  test('refunds/new', async ({ page }) => {
    const orderId = await realHistoryOrderId();
    // The rebuilt refund request (pages/shop-refunds-new) for the history account's real, settled order: its ineligible state.
    await frozenWallet(page, '1566.00');
    await expectRouteScreenshot(page, `/refunds/new?orderId=${orderId}`, 'shop-refunds-new.png');
  });
});
