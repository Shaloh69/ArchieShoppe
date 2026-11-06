import { test, expect } from '@playwright/test';
import { expectLoadingStateScreenshot, settle } from './_visual-helpers';
import { cleanupKioskBuyItem, cleanupKioskBuyOrder, createKioskBuyFixture, createKioskSellFixture } from './_kiosk-fixture';

/**
 * Phase 5 §5.3 — pixel-diff regression baselines for every kiosk route (Phase 2's own
 * checklist). See shop-visual.spec.ts for the shared strategy note.
 *
 * The kiosk has no account login of its own (verify-seller-code / verify-personal-code
 * IS the credential, per docs/decisions/kiosk-pickup-code-endpoint.md) — so unlike
 * shop/admin there is no `auth.setup.ts` storageState for this file. Entry screens are
 * reachable directly; everything past them only exists after a real code round trip, so
 * those are driven with real throwaway fixtures (_kiosk-fixture.ts), same as
 * qa/tests/kiosk-buy-flow.spec.ts / kiosk-sell-flow.spec.ts already do.
 */

// File-wide, not scoped to the one describe block that needs it: Playwright refuses
// `launchOptions` inside a nested describe ("forces a new worker... make it top-level").
// Harmless for every other test here — granting the permission and fake-device flags
// up front doesn't change anything for a page that never calls getUserMedia.
test.use({
  permissions: ['camera'],
  launchOptions: {
    args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'],
  },
});

// Real, measured gap, not a style choice: the /buy and /sell deep-flow fixtures below
// each claim one of the shared dev fleet's 6 locker slots. Running `fullyParallel` here
// let them race for the same handful of genuinely-free slots (this project's demo fleet
// commonly sits at 4-5/6 occupied — see docs/PROGRESS.md's own "pre-existing contention
// over the single free demo slot under parallel workers" note) and one fixture's
// POST /api/items came back without a real item on a slot-exhaustion error, not a
// validation one. Serial avoids the race outright instead of chasing a retry.
test.describe.configure({ mode: 'serial' });

test.describe('kiosk — entry screens (directly reachable)', () => {
  const routes: Array<[path: string, name: string]> = [
    // /welcome was rebuilt (Phase 5D): its baselines are qa/tests/visual/redesign/kiosk/pages-welcome.visual.spec.ts, on frozen data.
    // /buy was rebuilt (Phase 5D): qa/tests/visual/redesign/kiosk/pages-buy.visual.spec.ts.
    ['/buy/login', 'kiosk-buy-login.png'],
    ['/sell', 'kiosk-sell.png'],
    ['/sell/code', 'kiosk-sell-code.png'],
    // No ?slot/?code/?orderId params: lands on its "enter pickup code" stage, the real
    // default a buyer walking up cold actually sees.
    ['/return', 'kiosk-return.png'],
  ];

  for (const [path, name] of routes) {
    test(path, async ({ page }) => {
      await page.goto(path, { waitUntil: 'load', timeout: 60_000 });
      await settle(page);
      await expect(page).toHaveScreenshot(name, { fullPage: true });
    });
  }
});

// Phase 5B §5B.5: the kiosk-scale <KioskLoading/> that replaced HeroUI's stock spinner.
// /buy/browse renders its own loading state before any auth check resolves, so no fixture.
test('buy/browse — loading state', async ({ page }) => {
  await expectLoadingStateScreenshot(page, '/buy/browse', '**/api/items**', 'kiosk-buy-browse-loading.png');
});

test.describe('kiosk — /buy deep flow (real throwaway item + buyer)', () => {
  test('buy/browse, buy/item, buy/confirm, buy/success', async ({ page }) => {
    const fixture = await createKioskBuyFixture();
    let orderId: string | undefined;

    // The live browse list is every ACTIVE item in the shared dev DB (2 one run, 5 the
    // next). Narrowed to this test's own item: the real response, one known row.
    await page.route((url) => url.pathname === '/api/items', async (route) => {
      const res = await route.fetch();
      const body = await res.json();
      const items = body.items.filter((i: { id: string }) => i.id === fixture.itemId);
      await route.fulfill({ response: res, json: { ...body, items, total: items.length } });
    });

    try {
      await page.goto('/buy/login', { waitUntil: 'load' });
      await page.getByLabel('Email').fill(fixture.buyerEmail);
      await page.getByLabel('Password').fill(fixture.buyerPassword);
      await page.getByRole('button', { name: 'Login' }).click();

      await expect(page).toHaveURL(/\/buy\/browse/, { timeout: 15_000 });
      await settle(page);
      await expect(page).toHaveScreenshot('kiosk-buy-browse.png', { fullPage: true });

      await page.locator(`a[href="/buy/item/${fixture.itemId}"]`).waitFor({ timeout: 10_000 });
      await page.locator(`a[href="/buy/item/${fixture.itemId}"]`).click();
      await expect(page).toHaveURL(/\/buy\/item\//, { timeout: 15_000 });
      await settle(page);
      await expect(page).toHaveScreenshot('kiosk-buy-item-detail.png', { fullPage: true });

      await page.getByRole('button', { name: 'Confirm purchase' }).click();
      await expect(page).toHaveURL(/\/buy\/confirm/, { timeout: 15_000 });
      await settle(page);
      await expect(page).toHaveScreenshot('kiosk-buy-confirm.png', { fullPage: true });

      await page.getByRole('button', { name: 'Confirm' }).click();
      await expect(page).toHaveURL(/\/buy\/success/, { timeout: 15_000 });
      // Recorded before the screenshot (fixed 2026-11-06): a failed screenshot used to leave orderId unset, so cleanup took the
      // no-order path, could not delete an item an order holds, and leaked it; every leaked item moved the next run's locker
      // slot and failed its baseline again.
      orderId = new URL(page.url()).searchParams.get('orderId') ?? undefined;
      await settle(page);
      // The pickup code is a fresh order's each run; its boxes are what this checks, not
      // the characters (§5B.7 made it the screen's largest element).
      await expect(page).toHaveScreenshot('kiosk-buy-success.png', {
        fullPage: true,
        // The fixture's item gets whichever locker is free and its order a fresh code: mask both wherever they are drawn
        // (the toast repeats the code). Fixed 2026-11-06; until then this baseline failed whenever the slot moved.
        mask: [page.getByTestId('pickup-code'), page.locator('[data-toast]'), page.getByText(/^S-0\d$/)],
      });

    } finally {
      // Self-healing regardless of where the test fails, same principle
      // refunds-flow.spec.ts's own afterEach already established (docs/PROGRESS.md) -- a
      // failure before /buy/success still created a real item that needs cleaning up, it
      // just never formed an order to refund-and-delete through.
      if (orderId) {
        await cleanupKioskBuyOrder({
          itemId: fixture.itemId,
          orderId,
          buyerEmail: fixture.buyerEmail,
          buyerPassword: fixture.buyerPassword,
        });
      } else {
        await cleanupKioskBuyItem(fixture.itemId);
      }
    }
  });
});

test.describe('kiosk — /sell deep flow (real throwaway item)', () => {
  test('sell/slot, sell/place', async ({ page }) => {
    const fixture = await createKioskSellFixture();

    try {
      await page.goto('/sell/code', { waitUntil: 'load' });
      for (const ch of fixture.sellerCode) {
        await page.getByRole('button', { name: ch, exact: true }).click();
      }
      await page.getByRole('button', { name: 'Verify' }).click();

      // The ready state: the code is checked and nothing has opened yet; the seller opens
      // the locker with the "Open locker (5 s)" button (2026-10-29). kiosk-sell-flow.spec.ts
      // covers pressing it with no board attached.
      await expect(page).toHaveURL(/\/sell\/slot/, { timeout: 15_000 });
      await settle(page);
      // The fixture's item gets whichever locker is free (fixed 2026-11-06, as the buy flow): mask the slot wherever it is drawn.
      await expect(page).toHaveScreenshot('kiosk-sell-slot.png', {
        fullPage: true,
        mask: [page.locator('[data-toast]'), page.getByText(/^S-0\d$/), page.getByText(/Your slot is #S-0\d/)],
      });

      await page.goto(
        `/sell/place?slot=${fixture.slotId}&item=${encodeURIComponent(fixture.itemTitle)}&code=${fixture.sellerCode}`,
        { waitUntil: 'load' },
      );
      await expect(page.getByRole('heading', { name: /Photograph/ })).toBeVisible();
      await settle(page);
      // The fake camera draws a running timer and a moving shape into the <video>; the
      // frame and guide around it are what this baseline checks.
      await expect(page).toHaveScreenshot('kiosk-sell-place.png', { fullPage: true, mask: [page.locator('video')] });
    } finally {
      await fixture.cleanup?.();
    }
  });
});
