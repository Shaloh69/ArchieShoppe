import { shot, test } from '../_redesign';
import type { Page } from '@playwright/test';

/**
 * pages/kiosk-buy (Phase 5D): the real /buy route at 1080x1920 in each state of a check, each with its reduced-motion twin:
 * empty, three typed, checking (the request held), refused (a 404), accepted (a frozen order, the move to /buy/success
 * held so the found card stays). No data is read on arrival, so the states come from the check's answer alone.
 * Reference: design/references/pages/kiosk-buy/
 */

const ORDER = {
  order: {
    id: 'visual-order',
    itemId: 'visual-item',
    status: 'HELD',
    slotId: 'S-03',
    personalCode: 'K7Q2MX',
    holdEndsAt: '2026-11-07T04:00:00.000Z',
    item: { id: 'visual-item', title: 'Corduroy jacket, size M', category: 'Clothing' },
  },
  unlocked: false,
};

async function open(page: Page) {
  // Held: the client move to /buy/success never completes, so the accepted screen stays for its capture.
  await page.route((u) => u.pathname === '/buy/success', () => {});
  await page.goto('/buy', { waitUntil: 'load', timeout: 60_000 });
  await page.waitForFunction(() => {
    const el = document.querySelector('[data-keypad]');
    return !!el && Object.keys(el).some((k) => k.startsWith('__reactFiber'));
  });
}

const typeCode = async (page: Page, code: string) => {
  for (const ch of code) await page.getByRole('button', { name: ch, exact: true }).click();
};

test('buy empty', { tag: '@pages/kiosk-buy' }, async ({ page }) => {
  await open(page);
  await shot(page, 'kiosk-buy-empty');
});

test('buy typed', { tag: '@pages/kiosk-buy' }, async ({ page }) => {
  await open(page);
  await typeCode(page, 'K7Q');
  await shot(page, 'kiosk-buy-typed');
});

test('buy checking', { tag: '@pages/kiosk-buy' }, async ({ page }) => {
  await page.route((u) => u.pathname === '/api/orders/verify-personal-code', () => {});
  await open(page);
  await typeCode(page, 'K7Q2MX');
  await page.locator('[data-ce-check]').click();
  await page.locator('[data-code-entry="checking"]').waitFor();
  await shot(page, 'kiosk-buy-checking');
});

test('buy refused', { tag: '@pages/kiosk-buy' }, async ({ page }) => {
  await page.route((u) => u.pathname === '/api/orders/verify-personal-code', (r) =>
    r.fulfill({ status: 404, json: { message: 'Invalid code or nothing to unlock right now' } }),
  );
  await open(page);
  await typeCode(page, 'K7Q2MW');
  await page.locator('[data-ce-check]').click();
  await page.locator('[data-code-entry="wrong"]').waitFor();
  // After the shake the boxes clear; the reason stays.
  await page.locator('[data-code-slots][data-code-value=""]').waitFor();
  await shot(page, 'kiosk-buy-refused');
});

test('buy accepted', { tag: '@pages/kiosk-buy' }, async ({ page }) => {
  await page.route((u) => u.pathname === '/api/orders/verify-personal-code', (r) => r.fulfill({ json: ORDER }));
  await open(page);
  await typeCode(page, 'K7Q2MX');
  await page.locator('[data-ce-check]').click();
  await page.locator('[data-ce-found]').waitFor();
  await shot(page, 'kiosk-buy-accepted');
});
