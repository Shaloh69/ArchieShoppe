import type { Page } from '@playwright/test';
import { API_URL, db, expect, test, type Account } from '../_works';

/**
 * shop/elements/code-display works check (design/references/shop/elements/code-display/NOTES.md):
 * the codes on screen are the DB's, a copy puts exactly the six characters on the clipboard, and
 * that copied text is what the kiosk accepts (verify-personal-code / verify-seller-code with
 * `open: false`: checked, no locker moves). The ticket follows the real state (pickup → return →
 * refunded and closed; draft waiting → live drop-off → sold and closed), and each code is shown
 * only to its owner: the buyer's page has no seller code, the seller's sales have no pickup code.
 *
 * Serial: each test lists an item (a locker slot).
 */

test.describe.configure({ mode: 'serial' });

async function signIn(page: Page, who: Account) {
  const login = await page.request.post(`${API_URL}/api/auth/login`, { data: { email: who.email, password: who.password } });
  expect(login.status()).toBe(200);
}

async function open(page: Page, live: string) {
  await page.goto(`/harness/elements/code-display?live=${live}`, { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-harness-ready]').waitFor();
  await expect(page.locator(`[data-live-${live}]`)).toHaveAttribute(`data-live-${live}`, 'ready', { timeout: 20_000 });
}

/** "Check again", then wait for one more read than was seen (a dev mount reads twice). */
async function reread(page: Page) {
  const shell = page.locator('[data-live-reads]');
  const seen = Number(await shell.getAttribute('data-live-reads'));
  await page.locator('[data-live-reread]').click();
  await expect(shell).toHaveAttribute('data-live-reads', String(seen + 1));
}

async function copyFrom(page: Page, ticket: ReturnType<Page['locator']>) {
  const button = ticket.getByRole('button', { name: 'Copy code' });
  await button.click();
  await expect(ticket.locator('[data-copy-state]')).toHaveAttribute('data-copy-state', 'copied');
  await expect(ticket.getByRole('button', { name: 'Copied' })).toBeVisible();
  await expect(ticket.locator('[data-copy-status]')).toHaveText('Code copied');
  const text = await page.evaluate(() => navigator.clipboard.readText());
  // Back to "Copy code" after two seconds.
  await expect(ticket.locator('[data-copy-state]')).toHaveAttribute('data-copy-state', 'idle', { timeout: 4_000 });
  return text;
}

const manila = (iso: string) => {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-PH', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Manila' })
      .formatToParts(new Date(iso))
      .map((x) => [x.type, x.value]),
  );
  return `${p.weekday} ${p.day} ${p.month}, ${p.hour}:${p.minute} ${String(p.dayPeriod).toUpperCase()}`;
};

test.describe('code display', () => {
  test.beforeEach(async ({ context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  });

  test("buyer: the order's code, copied, opens its locker; a return, then refunded and closed; no seller code", async ({ page, api, buyer, seller, world }) => {
    test.slow();
    const item = await world.listItem(seller, { title: `Code display buyer ${Date.now()}`, price: 120 });
    await world.fund(buyer, 200);
    const order = await world.buy(buyer, item.id);
    const row = await db().order.findUnique({ where: { id: order.id }, select: { personalCode: true, slotId: true, holdEndsAt: true } });

    await signIn(page, buyer);
    await open(page, 'purchases');
    const ticket = page.locator(`[data-live-order="${order.id}"] [data-code-ticket]`);
    await expect(ticket).toHaveAttribute('data-code-ticket', row.personalCode);
    await expect(ticket).toHaveAttribute('data-role', 'pickup');
    await expect(ticket).toHaveAttribute('data-state', 'live');
    await expect(ticket.locator('[data-code-text]')).toHaveText(row.personalCode);
    await expect(ticket.locator('[data-field="locker"] dd')).toHaveText(row.slotId);
    await expect(ticket.locator('[data-field="until"] dd')).toHaveText(manila(row.holdEndsAt.toISOString()));
    await expect(ticket.locator('[data-note]')).toHaveText(`Opens locker ${row.slotId} at the kiosk until ${manila(row.holdEndsAt.toISOString())}.`);
    // Heard one character at a time.
    await expect(ticket.getByText(row.personalCode.split('').join(' '))).toHaveCount(1);
    // The seller's code is nowhere on the buyer's page.
    expect(await page.content()).not.toContain(item.sellerCode);

    const copied = await copyFrom(page, ticket);
    expect(copied).toBe(row.personalCode);
    const kiosk = await api.post('/api/orders/verify-personal-code', { data: { code: copied, open: false } });
    expect(kiosk.status(), await kiosk.text()).toBe(200);
    expect((await kiosk.json()).order.id).toBe(order.id);

    // A refund request: the same code now opens the locker for the return.
    const refund = await world.requestRefund(buyer, order.id);
    await reread(page);
    await expect(ticket).toHaveAttribute('data-role', 'return');
    await expect(ticket).toHaveAttribute('data-state', 'live');
    await expect(ticket).toHaveAttribute('data-code-ticket', row.personalCode);
    await expect(ticket.locator('[data-note]')).toHaveText(`Opens locker ${row.slotId} at the kiosk so you can put the item back.`);

    // Approved: closed, no copy button, and the kiosk now refuses the code.
    const processed = await api.post(`/api/refunds/${refund.id}/process`, { headers: await world.asAdmin(), data: { approved: true, adminNotes: 'works: code display' } });
    expect(processed.status(), await processed.text()).toBe(200);
    expect((await db().order.findUnique({ where: { id: order.id } })).status).toBe('REFUNDED');
    await reread(page);
    await expect(ticket).toHaveAttribute('data-state', 'closed');
    await expect(ticket.getByRole('button', { name: 'Copy code' })).toHaveCount(0);
    await expect(ticket.locator('[data-note]')).toHaveText('Refunded. The code no longer opens a locker.');
    const refused = await api.post('/api/orders/verify-personal-code', { data: { code: row.personalCode, open: false } });
    expect(refused.status()).toBe(404);
  });

  test("seller: a draft waits, the live listing's copied code opens its locker; sold closes it; the sale shows no pickup code", async ({ page, api, buyer, seller, world }) => {
    test.slow();
    const item = await world.listItem(seller, { title: `Code display seller ${Date.now()}`, price: 130, draft: true });
    const row = await db().item.findUnique({ where: { id: item.id }, select: { sellerCode: true, slotId: true, status: true } });
    expect(row.status).toBe('DRAFT');

    await signIn(page, seller);
    await open(page, 'listings');
    const ticket = page.locator(`[data-live-listing="${item.id}"] [data-code-ticket]`);
    await expect(ticket).toHaveAttribute('data-code-ticket', row.sellerCode);
    await expect(ticket).toHaveAttribute('data-role', 'dropoff');
    await expect(ticket).toHaveAttribute('data-state', 'waiting');
    await expect(ticket.locator('[data-note]')).toHaveText('Opens your locker once your listing is live.');
    // True to the API: a draft's code opens nothing yet.
    expect((await api.post('/api/items/verify-seller-code', { data: { code: row.sellerCode, open: false } })).status()).toBe(404);

    expect((await api.patch(`/api/items/${item.id}/activate`, { headers: await world.asAdmin() })).status()).toBe(200);
    await reread(page);
    await expect(ticket).toHaveAttribute('data-state', 'live');
    await expect(ticket.locator('[data-field="locker"] dd')).toHaveText(row.slotId);
    await expect(ticket.locator('[data-note]')).toHaveText(`Opens locker ${row.slotId} at the kiosk while your listing is live.`);
    const copied = await copyFrom(page, ticket);
    expect(copied).toBe(row.sellerCode);
    const kiosk = await api.post('/api/items/verify-seller-code', { data: { code: copied, open: false } });
    expect(kiosk.status(), await kiosk.text()).toBe(200);

    // Bought: the listing's ticket closes, and the kiosk agrees.
    await world.fund(buyer, 200);
    const order = await world.buy(buyer, item.id);
    await reread(page);
    await expect(ticket).toHaveAttribute('data-state', 'closed');
    await expect(ticket.locator('[data-note]')).toHaveText('Sold: the buyer picks it up next. The code no longer opens the locker.');
    expect((await api.post('/api/items/verify-seller-code', { data: { code: row.sellerCode, open: false } })).status()).toBe(404);

    // The seller's sales: the sale is there, the buyer's code is not.
    const personal = (await db().order.findUnique({ where: { id: order.id } })).personalCode;
    await open(page, 'sales');
    const sale = page.locator(`[data-live-sale="${order.id}"]`);
    await expect(sale).toContainText('The buyer has the pickup code.');
    await expect(sale.locator('[data-code-ticket]')).toHaveCount(0);
    expect(await page.content()).not.toContain(personal);
  });

  test('copy refused by the browser: the code is selected and the hint shows; the keyboard reaches and uses the button', async ({ page }) => {
    await page.goto('/harness/elements/code-display', { waitUntil: 'load', timeout: 60_000 });
    await page.locator('[data-harness-ready]').waitFor();
    await page.evaluate(() => {
      Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.reject(new Error('denied')) }, configurable: true });
    });
    const ticket = page.locator('[data-cell="pickup"] [data-code-ticket]');
    await ticket.getByRole('button', { name: 'Copy code' }).click();
    await expect(ticket.locator('[data-copy-state]')).toHaveAttribute('data-copy-state', 'failed');
    await expect(ticket.getByRole('button', { name: 'Press Ctrl+C to copy' })).toBeVisible();
    expect(await page.evaluate(() => window.getSelection()?.toString())).toBe('K7Q2MX');
    await expect(ticket.locator('[data-copy-status]')).toContainText('The code is selected');

    // Keyboard: focus the button by Tab, Enter copies (with a working clipboard again).
    await page.evaluate(() => {
      (window as any).__copied = '';
      Object.defineProperty(navigator, 'clipboard', { value: { writeText: (t: string) => ((window as any).__copied = t, Promise.resolve()) }, configurable: true });
      window.getSelection()?.removeAllRanges();
      (document.activeElement as HTMLElement | null)?.blur();
    });
    const button = page.locator('[data-cell="return"] [data-copy-state]');
    for (let i = 0; i < 40 && !(await button.evaluate((el) => el === document.activeElement)); i++) await page.keyboard.press('Tab');
    await expect(button).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(button).toHaveAttribute('data-copy-state', 'copied');
    expect(await page.evaluate(() => (window as any).__copied)).toBe('K7Q2MX');
  });
});
