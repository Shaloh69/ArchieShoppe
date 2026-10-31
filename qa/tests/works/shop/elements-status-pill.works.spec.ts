import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Locator, Page } from '@playwright/test';
import { API_URL, db, expect, test, type Account } from '../_works';

/**
 * shop/elements/status-pill works check (design/references/shop/elements/status-pill/NOTES.md):
 * a pill is text with a glyph, never a control and never colour alone; the map covers every value
 * of every status enum in the Prisma schema and every top-up status in the DB; sizes; contrast on
 * every paper and in bold; the row carrying a pill is the focusable thing; a change in place; and
 * the real ones: top-ups approved and rejected, an order through hold, refund request and denial
 * (as its buyer and its seller), and a denied cash-out, each pill matching the DB row.
 */

async function open(page: Page, query = '') {
  await page.goto(`/harness/elements/status-pill${query}`, { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-harness-ready]').waitFor();
}

/** Any CSS colour to [r, g, b, a] through a canvas, so oklab, hex and rgb all compare alike. */
async function rgba(page: Page, colors: string[]): Promise<number[][]> {
  return page.evaluate((list) => {
    const ctx = document.createElement('canvas').getContext('2d')!;
    return list.map((c) => {
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = '#000';
      ctx.fillStyle = c;
      ctx.fillRect(0, 0, 1, 1);
      return Array.from(ctx.getImageData(0, 0, 1, 1).data);
    });
  }, colors);
}

function contrast(a: number[], b: number[]) {
  const lum = ([r, g, b]: number[]) =>
    [r, g, b]
      .map((v) => v / 255)
      .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
      .reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
  const [l1, l2] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}

const style = (el: Locator, prop: string) => el.evaluate((n, p) => getComputedStyle(n).getPropertyValue(p), prop);

/** The values of one Prisma enum, read from the schema, so a new value without a label fails here. */
function prismaEnum(name: string): string[] {
  const schema = readFileSync(resolve(__dirname, '../../../../server/prisma/schema.prisma'), 'utf8');
  const body = new RegExp(`enum ${name} \\{([^}]*)\\}`).exec(schema)?.[1];
  if (!body) throw new Error(`enum ${name} not in the schema`);
  return body.split('\n').map((l) => l.trim()).filter((l) => /^[A-Z_]+$/.test(l));
}

/** Signs the page in as this account (the harness reads the session through silentRefresh). */
async function signIn(page: Page, who: Account) {
  const login = await page.request.post(`${API_URL}/api/auth/login`, { data: { email: who.email, password: who.password } });
  expect(login.status()).toBe(200);
}

test('a pill is text with a glyph: no role, not focusable, the glyph hidden, the word heard', async ({ page }) => {
  await open(page);
  const pill = page.locator('[data-pill="order-HELD"]');
  await expect(pill).toHaveText('Ready for pickup');
  expect(await pill.evaluate((n) => [n.getAttribute('role'), n.getAttribute('tabindex'), n.tagName])).toEqual([null, null, 'SPAN']);
  await expect(pill.locator('svg')).toHaveAttribute('aria-hidden', 'true');
  await expect(pill.locator('.status-pill-icon')).toHaveAttribute('aria-hidden', 'true');
  // The seller reads the same order from the other side; an unmapped value is still words.
  await expect(page.locator('[data-pill="order-HELD-seller"]')).toHaveText('Awaiting pickup');
  await expect(page.locator('[data-pill="order-unknown"]')).toHaveText('On hold');
  await expect(page.locator('[data-pill="order-unknown"] svg')).toHaveAttribute('data-icon', 'unknown');

  // Never colour alone: every pill has a glyph and a word, and within a kind every word is its
  // own (the two top-up rows that mean the same thing share theirs on purpose).
  const pills = page.locator('[data-pill]');
  const all = await pills.evaluateAll((ns) => ns.map((n) => ({ id: n.getAttribute('data-pill')!, label: n.textContent!.trim(), icon: n.querySelector('svg')?.getAttribute('data-icon') })));
  for (const p of all) {
    expect(p.label, p.id).not.toBe('');
    expect(p.icon, p.id).toBeTruthy();
  }
  for (const kind of ['order', 'item', 'refund', 'topup', 'cashout']) {
    const labels = all.filter((p) => p.id.startsWith(`${kind}-`) && !p.id.endsWith('-seller') && p.id !== 'topup-review').map((p) => p.label);
    expect(new Set(labels).size, `${kind}: ${labels.join(', ')}`).toBe(labels.length);
  }
});

test('the map covers every status enum value in the schema and every top-up status in the DB', async ({ page }) => {
  await open(page);
  const kinds: [string, string][] = [
    ['order', 'OrderStatus'],
    ['item', 'ItemStatus'],
    ['refund', 'RefundStatus'],
    ['cashout', 'CashoutStatus'],
  ];
  for (const [kind, name] of kinds) {
    for (const value of prismaEnum(name)) {
      const pill = page.locator(`[data-pill="${kind}-${value}"]`);
      await expect(pill, `${name}.${value} has a pill`).toHaveCount(1);
      await expect(pill.locator('svg'), `${name}.${value} is mapped, not the unknown fallback`).not.toHaveAttribute('data-icon', 'unknown');
    }
  }
  const topups: { status: string }[] = await db().paymongoPayment.findMany({ distinct: ['status'], select: { status: true } });
  expect(topups.length).toBeGreaterThan(0);
  for (const { status } of topups) {
    await expect(page.locator(`[data-pill="topup-${status}"] svg`), `top-up "${status}" is mapped`).not.toHaveAttribute('data-icon', 'unknown');
  }
});

test('sizes: 20, 24 and 32 px tall with 12, 14 and 16 px glyphs; tight corners, never a chip\'s pill', async ({ page }) => {
  await open(page);
  const row = page.locator('[data-tone-row="positive"] .status-pill');
  const want = [
    [20, 12],
    [24, 14],
    [32, 16],
  ];
  for (let i = 0; i < 3; i++) {
    const pill = row.nth(i);
    expect((await pill.boundingBox())!.height).toBe(want[i][0]);
    const glyph = (await pill.locator('svg').boundingBox())!;
    expect([glyph.width, glyph.height]).toEqual([want[i][1], want[i][1]]);
    expect(await style(pill, 'border-top-left-radius')).toBe('4px');
  }
});

test('contrast: every word on its ground 4.5:1, subtle and bold; a pill never vanishes into its paper', async ({ page }) => {
  await open(page);
  for (const sel of ['[data-pill]', '[data-bold]', '[data-tone-row] .status-pill']) {
    const pills = page.locator(sel);
    for (let i = 0; i < (await pills.count()); i++) {
      const pill = pills.nth(i);
      const [ground, text] = await rgba(page, [await style(pill, 'background-color'), await style(pill, 'color')]);
      expect(contrast(text, ground), `${sel} #${i} "${await pill.textContent()}"`).toBeGreaterThanOrEqual(4.5);
    }
  }
  for (const paper of ['paper-1', 'paper-2', 'paper-3']) {
    const scope = page.locator(`[data-paper="${paper}"]`);
    const [bg] = await rgba(page, [await style(scope, 'background-color')]);
    const pills = scope.locator('[data-paper-pill]');
    for (let i = 0; i < (await pills.count()); i++) {
      const pill = pills.nth(i);
      const shadow = await style(pill, 'box-shadow');
      const edgeColor = /^(rgba?\([^)]*\)|oklab\([^)]*\)|oklch\([^)]*\)|#[0-9a-f]+)/i.exec(shadow)?.[1] ?? 'transparent';
      const [ground, edge] = await rgba(page, [await style(pill, 'background-color'), edgeColor]);
      const same = (a: number[], b: number[]) => a.slice(0, 3).every((v, k) => Math.abs(v - b[k]) <= 2);
      expect(same(ground, bg) && same(edge, bg), `${paper} "${await pill.textContent()}" differs from its paper`).toBe(false);
      const [text] = await rgba(page, [await style(pill, 'color')]);
      expect(contrast(text, ground), `${paper} "${await pill.textContent()}"`).toBeGreaterThanOrEqual(4.5);
    }
  }
});

test('in a list the row is the link: Tab goes row to row past the pills, the ring shows on the row', async ({ page }) => {
  await open(page);
  const list = page.locator('[data-cell="list"]');
  const rows = list.getByRole('link');
  await expect(rows).toHaveCount(4);
  await expect(rows.first()).toHaveAccessibleName(/Casio fx-991ES Plus calculator.*Ready for pickup/);
  await rows.first().focus();
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Tab');
  await expect(rows.first()).toBeFocused();
  expect(await style(rows.first(), 'outline-style'), 'the ring on keyboard focus').toBe('solid');
  await page.keyboard.press('Tab');
  await expect(rows.nth(1), 'the pill is not a stop').toBeFocused();
});

test('a status changing in place fades in (once, not on load) and is still the word', async ({ page }) => {
  await open(page);
  const pill = page.locator('[data-rest="change"]');
  await expect(pill).toHaveText('Awaiting approval');
  await expect(page.locator('[data-changed]')).toHaveCount(0);
  await page.locator('[data-cell="change"]').getByRole('button', { name: 'Approve (demo)' }).click();
  await expect(pill).toHaveText('Added');
  await expect(pill).toHaveAttribute('data-changed', '');
  await expect(pill).toHaveAttribute('data-tone', 'neutral');
});

test.describe('real', () => {
  // The order check lists an item and takes a locker slot; the local DB has two free: one at a time.
  test.describe.configure({ mode: 'serial' });

  test('top-ups: both "Awaiting approval", then "Added" and "Rejected" as the admin decided; DB and balance agree', async ({ page, api, buyer, world }) => {
    const ask = async (pesos: number) => {
      const res = await api.post('/api/wallet/top-up', { headers: buyer.headers, data: { amount: pesos * 100 } });
      expect(res.status(), await res.text()).toBe(201);
      return (await res.json()).id as string;
    };
    const approved = await ask(300);
    const rejected = await ask(120);
    await signIn(page, buyer);
    await open(page, '?live=wallet');
    const cell = page.locator('[data-live-wallet]');
    await expect(cell).toHaveAttribute('data-live-wallet', 'ready', { timeout: 15_000 });
    for (const id of [approved, rejected]) {
      await expect(page.locator(`[data-live-topup="${id}"] .status-pill`)).toHaveText('Awaiting approval');
      expect((await db().paymongoPayment.findUnique({ where: { id } })).status).toBe('pending');
    }

    const admin = await world.asAdmin();
    expect((await api.post(`/api/wallet/admin/top-ups/${approved}/approve`, { headers: admin, data: { adminNotes: 'status-pill works' } })).status()).toBe(200);
    expect((await api.post(`/api/wallet/admin/top-ups/${rejected}/reject`, { headers: admin, data: { adminNotes: 'status-pill works' } })).status()).toBe(200);
    await cell.getByRole('button', { name: 'Check again' }).click();
    await expect(cell).toHaveAttribute('data-live-reads', '2');
    const a = page.locator(`[data-live-topup="${approved}"] .status-pill`);
    const r = page.locator(`[data-live-topup="${rejected}"] .status-pill`);
    await expect(a).toHaveText('Added');
    await expect(a).toHaveAttribute('data-tone', 'neutral');
    await expect(r).toHaveText('Rejected');
    await expect(r).toHaveAttribute('data-tone', 'critical');
    await expect(r, 'changed in place').toHaveAttribute('data-changed', '');
    expect((await db().paymongoPayment.findUnique({ where: { id: approved } })).status).toBe('paid');
    expect((await db().paymongoPayment.findUnique({ where: { id: rejected } })).status).toBe('rejected');
    expect(await world.balance(buyer), 'only the approved top-up reached the wallet').toBe(300);
  });

  test('an order: "Ready for pickup" to its buyer, "Awaiting pickup" to its seller, then refund requested and denied, settled', async ({ page, api, buyer, seller, world }) => {
    const item = await world.listItem(seller, { title: 'Works status pill', price: 200 });
    await world.fund(buyer, 300);
    const order = await world.buy(buyer, item.id);
    const pill = (sel: string) => page.locator(`${sel} .status-pill`).first();

    // The seller first: the sale and the listing are both waiting on the buyer.
    await signIn(page, seller);
    await open(page, '?live=orders');
    const cell = page.locator('[data-live-orders]');
    await expect(cell).toHaveAttribute('data-live-orders', 'ready', { timeout: 15_000 });
    expect((await db().order.findUnique({ where: { id: order.id } })).status).toBe('HELD');
    expect((await db().item.findUnique({ where: { id: item.id } })).status).toBe('PENDING');
    await expect(pill(`[data-live-sale="${order.id}"]`)).toHaveText('Awaiting pickup');
    await expect(pill(`[data-live-listing="${item.id}"]`)).toHaveText('Awaiting pickup');

    // The buyer: ready for pickup, then a refund asked for.
    await signIn(page, buyer);
    await open(page, '?live=orders');
    await expect(cell).toHaveAttribute('data-live-orders', 'ready', { timeout: 15_000 });
    const row = page.locator(`[data-live-purchase="${order.id}"]`);
    await expect(row.locator('[data-live-pill="order"]')).toHaveText('Ready for pickup');
    await expect(row.locator('[data-live-pill="refund"]')).toHaveCount(0);
    const refund = await world.requestRefund(buyer, order.id, 'Works status pill refund');
    await cell.getByRole('button', { name: 'Check again' }).click();
    await expect(cell).toHaveAttribute('data-live-reads', '2');
    await expect(row.locator('[data-live-pill="order"]')).toHaveText('Refund requested');
    await expect(row.locator('[data-live-pill="refund"]')).toHaveText('Requested');
    expect((await db().order.findUnique({ where: { id: order.id } })).status).toBe('REFUND_REQUESTED');

    // Denied: the sale stands and settles.
    const res = await api.post(`/api/refunds/${refund.id}/process`, { headers: await world.asAdmin(), data: { approved: false, adminNotes: 'status-pill works' } });
    expect(res.status(), await res.text()).toBe(200);
    await cell.getByRole('button', { name: 'Check again' }).click();
    await expect(cell).toHaveAttribute('data-live-reads', '3');
    await expect(row.locator('[data-live-pill="order"]')).toHaveText('Completed');
    await expect(row.locator('[data-live-pill="refund"]')).toHaveText('Denied');
    expect((await db().refund.findUnique({ where: { id: refund.id } })).status).toBe('DENIED');
    expect((await db().order.findUnique({ where: { id: order.id } })).status).toBe('COMPLETED');

    // And the seller sees it sold, and was paid.
    await signIn(page, seller);
    await open(page, '?live=orders');
    await expect(cell).toHaveAttribute('data-live-orders', 'ready', { timeout: 15_000 });
    await expect(pill(`[data-live-sale="${order.id}"]`)).toHaveText('Completed');
    await expect(pill(`[data-live-listing="${item.id}"]`)).toHaveText('Sold');
    expect((await db().item.findUnique({ where: { id: item.id } })).status).toBe('SOLD');
    expect(await db().walletTransaction.count({ where: { referenceId: order.id, type: 'SELLER_PAYOUT', userId: seller.id } })).toBe(1);
  });

  test('a cash-out: "Requested", then "Denied" as the admin decided; the DB row is DENIED and the money is back', async ({ page, api, buyer, world }) => {
    await world.fund(buyer, 300);
    const res = await api.post('/api/wallet/cashout', { headers: buyer.headers, data: { amount: 150, method: 'GCASH', accountNumber: '09171234567', accountName: 'Works Buyer' } });
    expect(res.status(), await res.text()).toBe(201);
    const id = (await res.json()).request.id as string;
    expect(await world.balance(buyer)).toBe(150);

    await signIn(page, buyer);
    await open(page, '?live=wallet');
    const cell = page.locator('[data-live-wallet]');
    await expect(cell).toHaveAttribute('data-live-wallet', 'ready', { timeout: 15_000 });
    const pill = page.locator(`[data-live-cashout="${id}"] .status-pill`);
    await expect(pill).toHaveText('Requested');
    await expect(pill).toHaveAttribute('data-tone', 'caution');

    const deny = await api.post(`/api/cashouts/${id}/deny`, { headers: await world.asAdmin(), data: { adminNotes: 'status-pill works' } });
    expect(deny.status(), await deny.text()).toBe(200);
    await cell.getByRole('button', { name: 'Check again' }).click();
    await expect(cell).toHaveAttribute('data-live-reads', '2');
    await expect(pill).toHaveText('Denied');
    await expect(pill).toHaveAttribute('data-tone', 'critical');
    expect((await db().cashoutRequest.findUnique({ where: { id } })).status).toBe('DENIED');
    expect(await world.balance(buyer), 'the denied cash-out came back').toBe(300);
  });
});
