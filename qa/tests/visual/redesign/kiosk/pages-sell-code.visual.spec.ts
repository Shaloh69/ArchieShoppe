import { shot, test } from '../_redesign';
import type { Page } from '@playwright/test';

/**
 * pages/kiosk-sell-code (Phase 5D): the real /sell/code route at 1080x1920 in each state of a check, each with its reduced-motion
 * twin: empty, three typed, checking (the request held), refused (a 404), accepted (a frozen item; the move to /sell/slot held so
 * the found card stays). No data is read on arrival, so the states come from the check's answer alone.
 * Reference: design/references/pages/kiosk-sell-code/
 */

const ITEM = {
  item: {
    id: 'visual-item',
    title: 'Corduroy jacket, size M',
    status: 'ACTIVE',
    slotId: 'S-02',
    sellerCode: 'K7Q2MX',
    subscriptionPlan: { name: 'Standard', durationDays: 14, price: '50.00' },
  },
  unlocked: false,
};

async function open(page: Page) {
  // Held: the client move to /sell/slot never completes, so the accepted screen stays for its capture.
  await page.route((u) => u.pathname === '/sell/slot', () => {});
  await page.goto('/sell/code', { waitUntil: 'load', timeout: 60_000 });
  await page.waitForFunction(() => {
    const el = document.querySelector('[data-keypad]');
    return !!el && Object.keys(el).some((k) => k.startsWith('__reactFiber'));
  });
}

const typeCode = async (page: Page, code: string) => {
  for (const ch of code) await page.getByRole('button', { name: ch, exact: true }).click();
};
const verify = (u: URL) => u.pathname === '/api/items/verify-seller-code';

test('sell-code empty', { tag: '@pages/kiosk-sell-code' }, async ({ page }) => {
  await open(page);
  await shot(page, 'kiosk-sell-code-empty');
});

test('sell-code typed', { tag: '@pages/kiosk-sell-code' }, async ({ page }) => {
  await open(page);
  await typeCode(page, 'K7Q');
  await shot(page, 'kiosk-sell-code-typed');
});

test('sell-code checking', { tag: '@pages/kiosk-sell-code' }, async ({ page }) => {
  await page.route(verify, () => {});
  await open(page);
  await typeCode(page, 'K7Q2MX');
  await page.locator('[data-ce-check]').click();
  await page.locator('[data-code-entry="checking"]').waitFor();
  await shot(page, 'kiosk-sell-code-checking');
});

test('sell-code refused', { tag: '@pages/kiosk-sell-code' }, async ({ page }) => {
  await page.route(verify, (r) => r.fulfill({ status: 404, json: { message: 'Invalid seller code or item not yet approved by admin' } }));
  await open(page);
  await typeCode(page, 'K7Q2MW');
  await page.locator('[data-ce-check]').click();
  await page.locator('[data-code-entry="wrong"]').waitFor();
  await page.locator('[data-code-slots][data-code-value=""]').waitFor();
  await shot(page, 'kiosk-sell-code-refused');
});

test('sell-code accepted', { tag: '@pages/kiosk-sell-code' }, async ({ page }) => {
  await page.route(verify, (r) => r.fulfill({ json: ITEM }));
  await open(page);
  await typeCode(page, 'K7Q2MX');
  await page.locator('[data-ce-check]').click();
  await page.locator('[data-ce-found]').waitFor();
  await shot(page, 'kiosk-sell-code-accepted');
});

// Phase 5E E11.22 (docs/decisions/pickup-clock-and-collection.md): the rental ended with the item inside; the code collects it.
test('sell-code collect', { tag: '@pages/kiosk-sell-code' }, async ({ page }) => {
  await page.route(verify, (r) =>
    r.fulfill({ json: { ...ITEM, item: { ...ITEM.item, status: 'REMOVED', awaitingCollectionSince: '2026-11-05T04:00:00.000Z' }, collect: true, collected: false } }),
  );
  await open(page);
  await typeCode(page, 'K7Q2MX');
  await page.locator('[data-ce-check]').click();
  await page.locator('[data-ce-found]').waitFor();
  await shot(page, 'kiosk-sell-code-collect');
});
