import type { Page } from '@playwright/test';
import { execFile } from 'node:child_process';
import path from 'node:path';
import { promisify } from 'node:util';
import { fakeBoard } from '../../_fake-board';
import { db, expect, loginUI, test } from '../_works';

/**
 * pages/shop-history works check, against the real local API and DB (design/references/pages/shop-history/NOTES.md).
 * 1 signed out: the log-in gate; 2 a buyer with no orders sees the empty state; 3 a purchase is listed with its status and its pickup
 * code equal to the API's, and Request a refund goes to the refund form for that order; 4 the seller sees the same order under
 * Sales and the buyer's pickup code is nowhere on the page; 5 the tab is the URL; E1.4 returns; E11.19 cancel; E11.15 the order
 * clock (pick up by, a real pickup, report a problem by, All good, not collected).
 */

test.describe.configure({ mode: 'serial', timeout: 180_000 });

const HISTORY = process.env.HISTORY_PATH ?? '/harness/pages/shop-history';
const ready = (page: Page, state = 'ready') => expect(page.locator('[data-orders-ready]')).toHaveAttribute('data-orders-ready', state, { timeout: 30_000 });

/** The shop's deadline words (code-display formatDeadline), for an API time. */
function deadline(at: Date | string): string {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-PH', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Manila' })
      .formatToParts(new Date(at))
      .map((x) => [x.type, x.value]),
  );
  return `${p.weekday} ${p.day} ${p.month}, ${p.hour}:${p.minute} ${String(p.dayPeriod).toUpperCase()}`;
}

/** One pass of the API's hold release (the 5-minute cron), as pickup-clock.spec runs it. Returns how many orders it settled. */
async function releaseOnce(): Promise<number> {
  const { stdout } = await promisify(execFile)('npx', ['ts-node', '--transpile-only', 'tests/releaseHolds.once.ts'], {
    cwd: path.resolve(__dirname, '../../../../server'),
    shell: process.platform === 'win32',
  });
  return Number(/released=(\d+)/.exec(stdout)?.[1]);
}

test.describe('orders', () => {
  test('signed out shows the log-in gate', async ({ page }) => {
    await page.goto(HISTORY, { waitUntil: 'load', timeout: 60_000 });
    await ready(page, 'signed-out');
  });

  test('a buyer with no orders sees the empty state', async ({ page, buyer }) => {
    await loginUI(page, buyer);
    await page.goto(HISTORY, { waitUntil: 'load', timeout: 60_000 });
    await ready(page);
    await expect(page.locator('[data-orders-state="empty"]')).toBeVisible();
  });

  test("a purchase shows its status and the API's pickup code; Request a refund goes to the form", async ({ page, api, buyer, seller, world }) => {
    const item = await world.listItem(seller, { title: 'Works history item', price: 140 });
    await world.fund(buyer, 300);
    const order = await world.buy(buyer, item.id);
    const real = (await (await api.get(`/api/orders/${order.id}`, { headers: buyer.headers })).json()).order;
    await loginUI(page, buyer);
    await page.goto(HISTORY, { waitUntil: 'load', timeout: 60_000 });
    await ready(page);
    const card = page.locator(`[data-order="${order.id}"]`);
    await expect(card).toHaveAttribute('data-status', 'HELD');
    await expect(card.locator('[data-code-text]').first()).toHaveText(real.personalCode);
    await card.locator('[data-order-refund]').click();
    await expect(page).toHaveURL(new RegExp(`/refunds/new\\?orderId=${order.id}`));
  });

  test("the seller sees it under Sales and never the buyer's code", async ({ page, api, buyer, seller, world }) => {
    const item = await world.listItem(seller, { title: 'Works history sale', price: 140 });
    await world.fund(buyer, 300);
    const order = await world.buy(buyer, item.id);
    const real = (await (await api.get(`/api/orders/${order.id}`, { headers: buyer.headers })).json()).order;
    await loginUI(page, seller);
    await page.goto(`${HISTORY}?tab=sales`, { waitUntil: 'load', timeout: 60_000 });
    await ready(page);
    await expect(page.locator(`[data-order="${order.id}"]`)).toBeVisible();
    expect(await page.locator('main').innerText()).not.toContain(real.personalCode);
  });

  test('the tab is the URL', async ({ page, buyer }) => {
    await loginUI(page, buyer);
    await page.goto(HISTORY, { waitUntil: 'load', timeout: 60_000 });
    await ready(page);
    await page.getByRole('tab', { name: /Sales/ }).click();
    await expect(page).toHaveURL(/tab=sales/);
    await page.goBack();
    await expect(page.getByRole('tab', { name: /Purchases/ })).toHaveAttribute('aria-selected', 'true');
  });

  test('E1.4: where a return stands, for the buyer and the seller, from the real API', async ({ page, api, buyer, seller, world }) => {
    const item = await world.listItem(seller, { title: 'Works history return', price: 140 });
    await world.fund(buyer, 300);
    const order = await world.buy(buyer, item.id);
    const refund = await world.requestRefund(buyer, order.id);
    const row = await db().order.findUniqueOrThrow({ where: { id: order.id } });
    const listed = (await (await api.get('/api/orders/my/purchases?limit=50', { headers: buyer.headers })).json()).orders.find((o: any) => o.id === order.id);
    const deadline = listed.refund.returnDeadline as string;
    expect(deadline).toBeTruthy();
    const p = Object.fromEntries(
      new Intl.DateTimeFormat('en-PH', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Manila' })
        .formatToParts(new Date(deadline))
        .map((x) => [x.type, x.value]),
    );
    const by = `${p.weekday} ${p.day} ${p.month}, ${p.hour}:${p.minute} ${String(p.dayPeriod).toUpperCase()}`;

    // Buyer, waiting for the item: the deadline the API computed and the locker.
    await loginUI(page, buyer);
    await page.goto(HISTORY, { waitUntil: 'load', timeout: 60_000 });
    await ready(page);
    const line = page.locator(`[data-order="${order.id}"] [data-order-return]`);
    await expect(line).toHaveAttribute('data-order-return', 'waiting');
    await expect(line).toContainText(`Bring it back to locker ${row.slotId} by ${by}`);

    // Back in the locker (the kiosk return): being checked.
    expect((await api.post('/api/orders/kiosk-return', { data: { code: row.personalCode } })).status()).toBe(200);
    await page.reload();
    await ready(page);
    await expect(line).toHaveAttribute('data-order-return', 'checking');

    // The seller sees the same order's return under Sales, in their words.
    await page.context().clearCookies();
    await loginUI(page, seller);
    await page.goto(`${HISTORY}?tab=sales`, { waitUntil: 'load', timeout: 60_000 });
    await ready(page);
    await expect(page.locator(`[data-order="${order.id}"] [data-order-return]`)).toContainText('back in its locker');

    // Decided by an admin: the status pill says it, the return line goes away.
    expect((await api.post(`/api/refunds/${refund.id}/process`, { headers: await world.asAdmin(), data: { approved: true } })).status()).toBe(200);
    await page.reload();
    await ready(page);
    await expect(page.locator(`[data-order="${order.id}"] [data-order-return]`)).toHaveCount(0);
  });

  // Phase 5E E11.19 (owner 2026-11-11: "buyer cancel should be free and return money also").
  test('Cancel order: Keep it changes nothing; confirmed, every peso back, the order Cancelled, the code gone', async ({ page, buyer, seller, world }) => {
    const item = await world.listItem(seller, { title: 'Works history cancel', price: 120 });
    await world.fund(buyer, 300);
    const start = await world.balance(buyer);
    const order = await world.buy(buyer, item.id);
    await loginUI(page, buyer);
    await page.goto(HISTORY, { waitUntil: 'load', timeout: 60_000 });
    await ready(page);
    const card = page.locator(`[data-order="${order.id}"]`);

    await card.locator('[data-order-cancel]').click();
    const dialog = page.locator('[data-order-cancel-dialog]');
    await expect(dialog).toContainText(`${Number(order.amount).toFixed(2)}`);
    await dialog.getByRole('button', { name: 'Keep it' }).click();
    await expect(dialog).toBeHidden();
    expect((await db().order.findUniqueOrThrow({ where: { id: order.id } })).status).toBe('HELD');

    await card.locator('[data-order-cancel]').click();
    await dialog.getByRole('button', { name: 'Cancel the order' }).click();
    await expect(card).toHaveAttribute('data-status', 'CANCELLED', { timeout: 30_000 });
    // The gated code-display shows a cancelled order's code as a closed ticket ("Cancelled. The code no longer opens a locker.").
    await expect(card.locator('[data-state="closed"]')).toContainText('Cancelled. The code no longer opens a locker.');
    await expect(card.locator('[data-order-cancel]')).toHaveCount(0);
    expect((await db().order.findUniqueOrThrow({ where: { id: order.id } })).status).toBe('CANCELLED');
    expect(await world.balance(buyer)).toBeCloseTo(start, 2);
  });

  test('Cancel order is refused once the locker was opened: the dialog says so and nothing moves', async ({ page, buyer, seller, world }) => {
    const item = await world.listItem(seller, { title: 'Works history opened', price: 120 });
    await world.fund(buyer, 300);
    const order = await world.buy(buyer, item.id);
    await db().lockerOpening.create({ data: { slotId: item.slotId, role: 'BUYER', userId: buyer.id, orderId: order.id, itemId: item.id, delivered: true } });
    const held = await world.balance(buyer);
    await loginUI(page, buyer);
    await page.goto(HISTORY, { waitUntil: 'load', timeout: 60_000 });
    await ready(page);
    await page.locator(`[data-order="${order.id}"] [data-order-cancel]`).click();
    const dialog = page.locator('[data-order-cancel-dialog]');
    await dialog.getByRole('button', { name: 'Cancel the order' }).click();
    await expect(dialog).toContainText(/ask for a refund/i);
    expect((await db().order.findUniqueOrThrow({ where: { id: order.id } })).status).toBe('HELD');
    expect(await world.balance(buyer)).toBeCloseTo(held, 2);
  });
  // Phase 5E E11.15 (docs/decisions/pickup-clock-and-collection.md): the order clock runs from the pickup.
  test('E11.15: pick up by the 48 h deadline; after a real pickup, report a problem by the window end, no Cancel, All good completes and pays the seller once', async ({ page, api, buyer, seller, world }) => {
    const item = await world.listItem(seller, { title: 'Works history pickup', price: 100 });
    await world.fund(buyer, 300);
    const order = await world.buy(buyer, item.id);
    const fresh = await db().order.findUniqueOrThrow({ where: { id: order.id } });

    await loginUI(page, buyer);
    await page.goto(HISTORY, { waitUntil: 'load', timeout: 60_000 });
    await ready(page);
    const card = page.locator(`[data-order="${order.id}"]`);
    await expect(card.locator('[data-order-clock]')).toHaveAttribute('data-order-clock', 'pickup');
    await expect(card.locator('[data-order-clock]')).toContainText(`Pick up by ${deadline(fresh.holdEndsAt)}`);
    await expect(card.locator('[data-order-confirm]')).toHaveCount(0);

    // A real pickup: the kiosk code with a board connected, so the unlock is delivered (pickup-clock.spec proves the API side).
    const board = await fakeBoard(item.slotId);
    try {
      const res = await api.post('/api/orders/verify-personal-code', { data: { code: fresh.personalCode, open: true } });
      expect((await res.json()).unlocked).toBe(true);
    } finally {
      await board.close();
    }
    const picked = await db().order.findUniqueOrThrow({ where: { id: order.id } });
    expect(picked.pickedUpAt).not.toBeNull();

    await page.reload();
    await ready(page);
    await expect(card.locator('[data-order-clock]')).toHaveAttribute('data-order-clock', 'inspect');
    await expect(card.locator('[data-order-status]')).toHaveText(/Picked up/);
    await expect(card.locator('[data-order-clock]')).toContainText(`Report a problem by ${deadline(picked.holdEndsAt)}`);
    await expect(card.locator('[data-order-cancel]')).toHaveCount(0);
    await expect(card.locator('[data-order-refund]')).toBeVisible();
    expect(await card.locator('details.order-code').evaluate((d) => (d as HTMLDetailsElement).open)).toBe(false);

    // The seller sees when the payout lands.
    const seen = await page.context().browser()!.newContext();
    const sellerPage = await seen.newPage();
    try {
      await loginUI(sellerPage, seller);
      await sellerPage.goto(`${HISTORY}?tab=sales`, { waitUntil: 'load', timeout: 60_000 });
      await ready(sellerPage);
      const sale = sellerPage.locator(`[data-order="${order.id}"]`);
      await expect(sale.locator('[data-order-money]')).toContainText(`reaches your wallet ${deadline(picked.holdEndsAt)}`);
      await expect(sale.locator('[data-order-clock]')).toContainText(`The buyer can report a problem until ${deadline(picked.holdEndsAt)}`);
    } finally {
      await seen.close();
    }

    // All good: Not yet changes nothing; confirmed, the sale completes and the seller is paid once.
    const sellerBefore = await world.balance(seller);
    await card.locator('[data-order-confirm]').click();
    const dialog = page.locator('[data-order-confirm-dialog]');
    await dialog.getByRole('button', { name: 'Not yet' }).click();
    await expect(dialog).toBeHidden();
    expect((await db().order.findUniqueOrThrow({ where: { id: order.id } })).status).toBe('HELD');

    await card.locator('[data-order-confirm]').click();
    await dialog.getByRole('button', { name: 'Yes, complete the sale' }).click();
    await expect(card).toHaveAttribute('data-status', 'COMPLETED', { timeout: 30_000 });
    await expect(card.locator('[data-order-review]')).toBeVisible();
    await expect(card.locator('[data-order-confirm]')).toHaveCount(0);
    expect((await db().order.findUniqueOrThrow({ where: { id: order.id } })).status).toBe('COMPLETED');
    const evs = (await db().orderEvent.findMany({ where: { orderId: order.id } })).map((e: any) => e.event as string);
    expect(evs.filter((e: string) => e === 'BUYER_CONFIRMED')).toHaveLength(1);
    expect(await world.balance(seller)).toBeCloseTo(sellerBefore + 100, 2);
    // A second confirm (a stale tab) is refused and pays nothing more.
    expect((await api.post(`/api/orders/${order.id}/confirm`, { headers: buyer.headers })).status()).toBe(409);
    expect(await world.balance(seller)).toBeCloseTo(sellerBefore + 100, 2);
  });

  test('E11.15: not picked up by the deadline: the buyer reads it was cancelled and paid back, the seller that it is back on sale', async ({ page, buyer, seller, world }) => {
    const item = await world.listItem(seller, { title: 'Works history uncollected', price: 90 });
    await world.fund(buyer, 300);
    const start = await world.balance(buyer);
    const order = await world.buy(buyer, item.id);
    await db().order.update({ where: { id: order.id }, data: { holdEndsAt: new Date(Date.now() - 60_000) } });
    // One pass of the hold release; the dev API's own 5-minute pass may settle it first, which is just as real.
    await releaseOnce();
    await expect.poll(async () => (await db().order.findUniqueOrThrow({ where: { id: order.id } })).status, { timeout: 30_000 }).toBe('CANCELLED');
    expect(await world.balance(buyer)).toBeCloseTo(start, 2);

    await loginUI(page, buyer);
    await page.goto(HISTORY, { waitUntil: 'load', timeout: 60_000 });
    await ready(page);
    const card = page.locator(`[data-order="${order.id}"]`);
    await expect(card).toHaveAttribute('data-status', 'CANCELLED');
    await expect(card.locator('[data-order-clock]')).toHaveAttribute('data-order-clock', 'not-collected');
    await expect(card.locator('[data-order-clock]')).toContainText(`${Number(order.amount).toFixed(2)} went back to your wallet`);

    await page.context().clearCookies();
    await loginUI(page, seller);
    await page.goto(`${HISTORY}?tab=sales`, { waitUntil: 'load', timeout: 60_000 });
    await ready(page);
    await expect(page.locator(`[data-order="${order.id}"] [data-order-money]`)).toContainText('Not picked up in time');
  });

  // ── Phase 5E E11.16 / E11.23 (Batch D): report a problem on an order (both sides) and the seller's answer to a refund request ──
  async function openReport(page: Page, orderId: string, reason: RegExp | string, text: string) {
    const card = page.locator(`[data-order="${orderId}"]`);
    await card.locator('[data-report-open]').click();
    const dialog = page.locator('[data-report-dialog]');
    // Validation first: nothing chosen, then too little said; nothing is sent.
    await dialog.getByRole('button', { name: 'Send report' }).click();
    await expect(dialog.getByText('Choose what went wrong.')).toBeVisible();
    await dialog.locator('[data-report-reason]').getByText(reason).first().click();
    await dialog.locator('textarea[name="text"]').fill('short');
    await dialog.getByRole('button', { name: 'Send report' }).click();
    await expect(dialog.getByText('Say what happened (at least 10 characters).')).toBeVisible();
    expect(await db().problemReport.count({ where: { orderId } })).toBe(0);
    await dialog.locator('textarea[name="text"]').fill(text);
    await dialog.getByRole('button', { name: 'Send report' }).click();
    await expect(dialog).toBeHidden();
    return card;
  }

  test('E11.16: the buyer reports a problem: validated, saved, the line shows it, and the admin\'s answer comes back', async ({ page, api, buyer, seller, world }) => {
    const item = await world.listItem(seller, { title: 'Works report item', price: 100 });
    await world.fund(buyer, 300);
    const order = await world.buy(buyer, item.id);
    await loginUI(page, buyer);
    await page.goto(HISTORY, { waitUntil: 'load', timeout: 60_000 });
    await ready(page);
    const card = await openReport(page, order.id, /Wrong or damaged/, 'The strap was torn when I opened the locker');
    await expect(card.locator('[data-report-line="OPEN"]')).toContainText('Wrong or damaged item');
    // One open report per side: the button is gone while it waits.
    await expect(card.locator('[data-report-open]')).toBeHidden();
    const row = await db().problemReport.findFirstOrThrow({ where: { orderId: order.id } });
    expect(row).toMatchObject({ reporterId: buyer.id, side: 'BUYER', reason: 'WRONG_OR_DAMAGED_ITEM', status: 'OPEN' });

    const decided = await api.post(`/api/problem-reports/${row.id}/decide`, { headers: await world.asAdmin(), data: { outcome: 'DISMISS', note: 'The clip shows it was fine' } });
    expect(decided.status(), await decided.text()).toBe(200);
    await page.reload({ waitUntil: 'load' });
    await ready(page);
    await expect(card.locator('[data-report-line="DISMISSED"]')).toContainText('The clip shows it was fine');
    await expect(card.locator('[data-report-open]')).toBeVisible();
  });

  test('E11.16: the seller reports the buyer from Sales (with a photo), and the other side sees nothing of it', async ({ page, buyer, seller, world }) => {
    const item = await world.listItem(seller, { title: 'Works seller report', price: 100 });
    await world.fund(buyer, 300);
    const order = await world.buy(buyer, item.id);
    await loginUI(page, seller);
    await page.goto(`${HISTORY}?tab=sales`, { waitUntil: 'load', timeout: 60_000 });
    await ready(page);
    const card = page.locator(`[data-order="${order.id}"]`);
    await card.locator('[data-report-open]').click();
    const dialog = page.locator('[data-report-dialog="seller"]');
    await dialog.locator('[data-report-reason]').getByText(/did not show/).first().click();
    await dialog.locator('textarea[name="text"]').fill('The buyer never came for it and the locker is blocked');
    await dialog.locator('[data-report-media-input]').setInputFiles({
      name: 'proof.png',
      mimeType: 'image/png',
      buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64'),
    });
    await dialog.getByRole('button', { name: 'Send report' }).click();
    await expect(dialog).toBeHidden();
    await expect(card.locator('[data-report-line="OPEN"]')).toContainText('Did not show');
    const row = await db().problemReport.findFirstOrThrow({ where: { orderId: order.id }, include: { media: true } });
    expect(row).toMatchObject({ reporterId: seller.id, side: 'SELLER', reason: 'DID_NOT_SHOW' });
    expect(row.media).toHaveLength(1);

    await page.context().clearCookies();
    await loginUI(page, buyer);
    await page.goto(HISTORY, { waitUntil: 'load', timeout: 60_000 });
    await ready(page);
    await expect(page.locator(`[data-order="${order.id}"] [data-report-line]`)).toHaveCount(0);
  });

  test('E11.23: the seller contests a refund request with a note and a photo, and agrees to another; each is answered once', async ({ page, buyer, seller, world }) => {
    await world.fund(buyer, 600);
    const make = async (title: string) => {
      const item = await world.listItem(seller, { title, price: 80 });
      const order = await world.buy(buyer, item.id);
      return { order, refund: await world.requestRefund(buyer, order.id, 'The item is not as described in the listing') };
    };
    const a = await make('Works contest item');
    await loginUI(page, seller);
    await page.goto(`${HISTORY}?tab=sales`, { waitUntil: 'load', timeout: 60_000 });
    await ready(page);
    const card = page.locator(`[data-order="${a.order.id}"]`);
    await card.locator('[data-seller-contest]').click();
    const dialog = page.locator('[data-seller-contest-dialog]');
    await dialog.getByRole('button', { name: 'Send' }).click();
    await expect(dialog.getByText('Tell the admin why (at least 10 characters).')).toBeVisible();
    expect((await db().refund.findUniqueOrThrow({ where: { id: a.refund.id } })).sellerResponse).toBeNull();
    await dialog.locator('textarea[name="note"]').fill('The item matches the listing and its photos exactly');
    await dialog.locator('[data-seller-media-input]').setInputFiles({
      name: 'mine.png',
      mimeType: 'image/png',
      buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64'),
    });
    await dialog.getByRole('button', { name: 'Send' }).click();
    await expect(card.locator('[data-seller-answer="CONTEST"]')).toContainText('You contested this refund');
    const row = await db().refund.findUniqueOrThrow({ where: { id: a.refund.id }, include: { evidence: true } });
    expect(row).toMatchObject({ sellerResponse: 'CONTEST', sellerNote: 'The item matches the listing and its photos exactly' });
    expect(row.evidence.filter((e: any) => e.uploadedById === seller.id)).toHaveLength(1);
    // Once: the buttons are gone.
    await expect(card.locator('[data-seller-contest]')).toBeHidden();

    const b = await make('Works agree item');
    await page.reload({ waitUntil: 'load' });
    await ready(page);
    const cardB = page.locator(`[data-order="${b.order.id}"]`);
    await cardB.locator('[data-seller-agree]').click();
    await page.locator('[data-seller-agree-dialog]').getByRole('button', { name: 'Yes, I agree' }).click();
    await expect(cardB.locator('[data-seller-answer="ACCEPT"]')).toContainText('You agreed to this refund');
    expect((await db().refund.findUniqueOrThrow({ where: { id: b.refund.id } })).sellerResponse).toBe('ACCEPT');
    // Agreeing never moves money: the admin still decides.
    expect((await db().order.findUniqueOrThrow({ where: { id: b.order.id } })).status).toBe('REFUND_REQUESTED');
  });
});
