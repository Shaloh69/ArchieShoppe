import type { Page } from '@playwright/test';
import { db, expect, test } from '../_works';

/**
 * shop/elements/price works check (design/references/shop/elements/price/NOTES.md): money prints
 * to the centavo; a real listing's tag, breakdown and seller view are the API's and the DB's
 * numbers, follow an admin's fee change (to 0 % and back), and the headline is exactly what the
 * buyer's wallet is charged; every listing browse serves reads as its API numbers, which add up;
 * the fee line's toggletip opens and closes and holds the tag's own numbers.
 *
 * Serial: the real test lists an item (a locker slot) and changes the global fee (restored).
 */

test.describe.configure({ mode: 'serial' });

async function open(page: Page, query = '') {
  await page.goto(`/harness/elements/price${query}`, { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-harness-ready]').waitFor();
  await page.evaluate(() => document.fonts.ready);
}

const peso = (n: number) => `₱${n.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const cents = (n: number) => Math.round(n * 100);

test('money prints to the centavo, in tabular figures', async ({ page }) => {
  await open(page);
  const expected: Record<string, string> = {
    '0': '₱0.00',
    '0.5': '₱0.50',
    '7.92': '₱7.92',
    '106.92': '₱106.92',
    '1234.5': '₱1,234.50',
    '108000': '₱108,000.00',
  };
  for (const [n, text] of Object.entries(expected)) await expect(page.locator(`[data-format="${n}"]`)).toHaveText(text);
  const numeric = await page.locator('.price').evaluateAll((els) => els.map((e) => getComputedStyle(e).fontVariantNumeric));
  expect(numeric.length).toBeGreaterThanOrEqual(16);
  for (const v of numeric) expect(v).toContain('tabular-nums');
});

test('the fee line opens the breakdown; its rows are the tag\'s own numbers', async ({ page }) => {
  await open(page);
  const tag = page.locator('[data-rest="tip"]');
  const trigger = tag.locator('.toggletip-trigger');
  const card = tag.locator('.toggletip');
  await expect(trigger).toHaveText('incl. ₱60.00 service fee');
  await trigger.click();
  await expect(card).toBeVisible();
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  await expect(card.locator('[data-row="price"]')).toHaveText('Item price, to Ivy T.₱750.00');
  await expect(card.locator('[data-row="fee"]')).toHaveText('Service fee, 8 %₱60.00');
  await expect(card.locator('[data-row="total"]')).toHaveText('You pay₱810.00');
  await expect(tag.locator('[data-price-total]')).toHaveText('₱810.00');
  await page.keyboard.press('Escape');
  await expect(card).toBeHidden();
  await expect(trigger).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(card).toBeVisible();
  await trigger.click();
  await expect(card).toBeHidden();
});

test('every listing browse serves: the tag is the API\'s numbers, and they add up', async ({ page, api }) => {
  await open(page, '?live=list');
  const list = page.locator('[data-live-list]');
  await expect(list).not.toHaveAttribute('data-live-list', 'reading', { timeout: 15_000 });
  const served = (await (await api.get('/api/items?limit=100')).json()).items as { id: string; price: string; serviceFee: number; displayPrice: number }[];
  expect(served.length).toBeGreaterThan(0);
  await expect(list).toHaveAttribute('data-live-list', String(served.length));
  for (const item of served) {
    expect(cents(Number(item.price)) + cents(item.serviceFee), `${item.id} adds up`).toBe(cents(item.displayPrice));
    const entry = page.locator(`[data-live-entry="${item.id}"]`);
    await expect(entry.locator('[data-price-total]')).toHaveText(peso(item.displayPrice));
    await expect(entry.locator('[data-price-fee]')).toHaveText(item.serviceFee > 0 ? `incl. ${peso(item.serviceFee)} service fee` : 'No service fee');
  }
});

test('a real listing: API and DB, the fee to 0 % and back, and the headline is the charge', async ({ page, api, buyer, seller, world }) => {
  test.slow();
  const admin = await world.asAdmin();
  const before = (await (await api.get('/api/config/platform-fee')).json()).feePct;
  const setFee = async (feePct: number) =>
    expect((await api.patch('/api/config/platform-fee', { headers: admin, data: { feePct } })).status()).toBe(200);
  try {
    await setFee(8);
    const item = await world.listItem(seller, { title: 'Works price calculator', price: 99 });
    expect(Number((await db().item.findUnique({ where: { id: item.id } })).price)).toBe(99);
    const served = (await (await api.get(`/api/items/${item.id}`)).json()).item;
    expect([Number(served.price), served.serviceFee, served.displayPrice]).toEqual([99, 7.92, 106.92]);

    await open(page, `?live=item&item=${item.id}`);
    const cell = page.locator('[data-live-item]');
    await expect(cell).toHaveAttribute('data-live-item', 'ready', { timeout: 15_000 });
    // One more read than before the click (a dev mount reads twice: React's strict effects).
    const reread = async () => {
      const n = Number(await cell.getAttribute('data-live-reads'));
      await cell.locator('[data-live-reread]').click();
      await expect(cell).toHaveAttribute('data-live-reads', String(n + 1));
    };
    const tag = cell.locator('[data-live-tag]');
    const rows = cell.locator('[data-live-rows]');
    await expect(tag.locator('[data-price-total]')).toHaveText('₱106.92');
    await expect(tag.locator('.toggletip-trigger')).toHaveText('incl. ₱7.92 service fee');
    await expect(rows.locator('[data-row="price"]')).toHaveText('Item price, to Works Seller₱99.00');
    await expect(rows.locator('[data-row="fee"]')).toHaveText('Service fee, 8 %₱7.92');
    await expect(rows.locator('[data-row="total"]')).toHaveText('You pay₱106.92');
    await expect(cell.locator('[data-price-yours]')).toHaveText('You get ₱99.00');
    await expect(cell.locator('[data-price-buyers]')).toHaveText('Buyers pay ₱106.92 with the ₱7.92 service fee');

    // An admin takes the fee to 0 %: the next read says so.
    await setFee(0);
    await reread();
    await expect(tag.locator('[data-price-total]')).toHaveText('₱99.00');
    await expect(tag.locator('.toggletip-trigger')).toHaveText('No service fee');
    await expect(rows.locator('[data-row="fee"]')).toHaveText('Service fee, 0 %₱0.00');
    await expect(cell.locator('[data-price-buyers]')).toHaveText('Buyers pay ₱99.00, no service fee');

    // Back to 8 %; what the headline says is what the wallet is charged, to the centavo.
    await setFee(8);
    await reread();
    const headline = await tag.locator('[data-price-total]').textContent();
    expect(headline).toBe('₱106.92');
    await world.fund(buyer, 200);
    const funded = await world.balance(buyer);
    const order = await world.buy(buyer, item.id);
    expect(peso(Number(order.amount))).toBe(headline);
    expect(cents(funded) - cents(await world.balance(buyer))).toBe(10692);
    const debit = await db().walletTransaction.findFirst({ where: { userId: buyer.id, type: 'PURCHASE' }, orderBy: { createdAt: 'desc' } });
    expect(peso(Math.abs(Number(debit.amount)))).toBe(headline);
  } finally {
    await setFee(before);
  }
});
