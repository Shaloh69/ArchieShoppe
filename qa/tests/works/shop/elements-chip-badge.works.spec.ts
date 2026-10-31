import type { Locator, Page } from '@playwright/test';
import { API_URL, db, expect, test } from '../_works';

/**
 * shop/elements/chip-badge works check (design/references/shop/elements/chip-badge/NOTES.md):
 * chips are pressed buttons named by label and count, in a group named by its visible label; a
 * 36 px chip takes a 44 px target; keyboard presses and rings; a focused chip off a scrolling
 * row's edge is scrolled into view; a badge's "99+" is heard as the real count and 0 draws
 * nothing; contrast; and the real ones: category chips whose counts and results are the DB's,
 * with an applied filter removed back to all, and a saved-items count that follows the wishlist.
 */

async function open(page: Page, query = '') {
  await page.goto(`/harness/elements/chip-badge${query}`, { waitUntil: 'load', timeout: 60_000 });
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

test('chips are pressed buttons named by label and count, in a group named by its label', async ({ page }) => {
  await open(page);
  const rest = page.locator('[data-rest="chip"]');
  await expect(rest).toHaveRole('button');
  await expect(rest).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('[data-rest="chip-pressed"]')).toHaveAccessibleName('Tech 7');
  await expect(page.locator('[data-rest="chip-pressed"]')).toHaveAttribute('aria-pressed', 'true');
  // The harness repeats labels further down: every lookup is scoped to its cell.
  const wrap = page.locator('[data-cell="wrap"]');
  await expect(wrap).toHaveRole('group');
  await expect(page.locator('[data-cell="wrap"]')).toHaveAccessibleName('Category');
  await expect(wrap.getByRole('button', { name: 'Accessories 0' })).toBeDisabled();
  await expect(page.locator('[data-rest="remove"]')).toHaveAccessibleName('Remove filter: Shoes');
  // Pressed swaps the icon for the check: a shape, not colour alone.
  await expect(page.locator('[data-cell="icon"] [data-chip-check]')).toHaveCount(0);
  await expect(page.locator('[data-rest="chip-pressed"] [data-chip-check]')).toHaveCount(1);
});

test('a chip draws 36 px and takes 44: pressed from 4 px above and below its edge', async ({ page }) => {
  await open(page);
  const chip = page.locator('[data-rest="chip"]');
  const box = (await chip.boundingBox())!;
  expect(box.height).toBe(36);
  await page.mouse.click(box.x + box.width / 2, box.y - 3.5);
  await expect(chip).toHaveAttribute('aria-pressed', 'true');
  await page.mouse.click(box.x + box.width / 2, box.y + box.height + 3.5);
  await expect(chip).toHaveAttribute('aria-pressed', 'false');
  // Multi-select: each chip on its own.
  const multi = page.locator('[data-cell="multi"]');
  await multi.getByRole('button', { name: 'Fair' }).click();
  await expect(multi.locator('[aria-pressed="true"]')).toHaveCount(3);
  // A disabled chip cannot be pressed.
  await page.locator('[data-cell="disabled"]').click({ force: true });
  await expect(page.locator('[data-cell="disabled"]')).toHaveAttribute('aria-pressed', 'false');
});

test('keyboard: Space and Enter press, the ring shows, a chip off the row\'s edge scrolls into view', async ({ page }) => {
  await open(page);
  const chip = page.locator('[data-rest="chip"]');
  await chip.focus();
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Tab');
  await expect(chip).toBeFocused();
  expect(await style(chip, 'outline-style'), 'the ring on keyboard focus').toBe('solid');
  await page.keyboard.press('Space');
  await expect(chip).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Enter');
  await expect(chip).toHaveAttribute('aria-pressed', 'false');

  const row = page.locator('[data-cell="scroll"] .chip-row');
  const last = page.locator('[data-cell="scroll"]').getByRole('button', { name: 'Lab gowns' });
  const rowBox = (await row.boundingBox())!;
  expect((await last.boundingBox())!.x, 'starts past the edge').toBeGreaterThan(rowBox.x + rowBox.width);
  await last.focus();
  await expect.poll(async () => row.evaluate((n) => n.scrollLeft)).toBeGreaterThan(0);
  const shown = (await last.boundingBox())!;
  expect(shown.x + shown.width).toBeLessThanOrEqual(rowBox.x + rowBox.width + 0.5);
});

test('a badge: "99+" is heard as the real count, 0 draws nothing unless asked', async ({ page }) => {
  await open(page);
  for (const tone of ['ink', 'tag', 'outline']) {
    const capped = page.locator(`[data-badge="${tone}-120"]`);
    await expect(capped.locator('[aria-hidden]')).toHaveText('99+');
    await expect(capped.locator('.sr-only')).toHaveText('120');
    await expect(page.locator(`[data-badge="${tone}-99"] [aria-hidden]`)).toHaveText('99');
    await expect(page.locator(`[data-badge="${tone}-0"]`)).toHaveCount(0);
    await expect(page.locator(`[data-badge="${tone}-zero"] [aria-hidden]`)).toHaveText('0');
  }
  // One digit is a circle (shadcn ref-06).
  const one = (await page.locator('[data-badge="ink-1"]').boundingBox())!;
  expect(Math.round(one.width)).toBe(Math.round(one.height));
  await expect(page.locator('[data-cell="after-label"]').getByText('3 saved items')).toHaveCount(1);
});

test('contrast: chip label 4.5:1 and edge 3:1 on each paper; pressed label and every badge 4.5:1', async ({ page }) => {
  await open(page);
  for (const paper of ['paper-1', 'paper-2', 'paper-3']) {
    const scope = page.locator(`[data-paper="${paper}"]`);
    const ground = (await rgba(page, [await style(scope, 'background-color')]))[0];
    const chip = scope.getByRole('button', { name: 'Clothing 4' });
    const [edge, label] = await rgba(page, [await style(chip, 'border-top-color'), await style(chip, 'color')]);
    expect(contrast(edge, ground), `${paper} chip edge`).toBeGreaterThanOrEqual(3);
    expect(contrast(label, ground), `${paper} chip label`).toBeGreaterThanOrEqual(4.5);
    const pressed = scope.getByRole('button', { name: 'Shoes 2' });
    const [fill, text] = await rgba(page, [await style(pressed, 'background-color'), await style(pressed, 'color')]);
    expect(contrast(text, fill), `${paper} pressed label`).toBeGreaterThanOrEqual(4.5);
  }
  for (const tone of ['ink', 'tag', 'outline']) {
    const badge = page.locator(`[data-badge="${tone}-12"]`);
    const [fill, text] = await rgba(page, [await style(badge, 'background-color'), await style(badge, 'color')]);
    expect(contrast(text, fill), `${tone} badge`).toBeGreaterThanOrEqual(4.5);
  }
  const counts = page.locator('[data-rest="chip-pressed"] .chip-count');
  const [cFill, cText] = await rgba(page, [await style(counts, 'background-color'), await style(counts, 'color')]);
  expect(contrast(cText, cFill), 'a pressed chip\'s count').toBeGreaterThanOrEqual(4.5);
});

test.describe('real', () => {
  // Each check lists an item and takes a locker slot; the local DB has two free: one at a time.
  test.describe.configure({ mode: 'serial' });

  test('category chips: each count is the DB\'s, a filter shows the DB\'s results, × goes back to all', async ({ page, seller, world }) => {
    await world.listItem(seller, { title: 'Works chip shoes', category: 'Shoes' });
    await open(page, '?live=categories');
    const cell = page.locator('[data-live-categories]');
    await expect(cell).toHaveAttribute('data-live-categories', 'ready', { timeout: 15_000 });

    const active = await db().item.count({ where: { status: 'ACTIVE' } });
    await expect(page.locator('[data-live-chip="all"] .chip-count')).toHaveText(String(active));
    await expect(page.locator('[data-live-chip="all"]')).toHaveAttribute('aria-pressed', 'true');
    for (const c of ['Clothing', 'Accessories', 'Shoes', 'Tech']) {
      const n = await db().item.count({ where: { status: 'ACTIVE', category: c } });
      const chip = page.locator(`[data-live-chip="${c}"]`);
      await expect(chip.locator('.chip-count'), c).toHaveText(String(n));
      if (n === 0) await expect(chip, `${c} has nothing for sale`).toBeDisabled();
      else await expect(chip).toBeEnabled();
    }

    const shoes = page.locator('[data-live-chip="Shoes"]');
    await shoes.click();
    await expect(shoes).toHaveAttribute('aria-pressed', 'true');
    const results = page.locator('[data-live-results]');
    await expect(results).toHaveAttribute('data-live-results-key', 'Shoes');
    const shoesCount = await db().item.count({ where: { status: 'ACTIVE', category: 'Shoes' } });
    expect(shoesCount).toBeGreaterThanOrEqual(1);
    await expect(results).toHaveAttribute('data-live-results', String(shoesCount));

    await cell.getByRole('button', { name: 'Remove filter: Shoes' }).click();
    await expect(results).toHaveAttribute('data-live-results-key', 'all');
    await expect(results).toHaveAttribute('data-live-results', String(await db().item.count({ where: { status: 'ACTIVE' } })));
    await expect(shoes).toHaveAttribute('aria-pressed', 'false');
    await expect(shoes, 'focus back on the chip the filter came from').toBeFocused();
    await expect(page.locator('[data-live-applied]')).toHaveCount(0);
  });

  test('saved count: the heart\'s badge follows the buyer\'s wishlist rows, removed and saved again', async ({ page, buyer, seller, world, api }) => {
    const item = await world.listItem(seller, { title: 'Works chip saved' });
    const saved = await api.post(`/api/wishlist/${item.id}`, { headers: buyer.headers });
    expect(saved.status(), await saved.text()).toBe(200);
    const rows = () => db().wishlist.count({ where: { userId: buyer.id, item: { status: 'ACTIVE' } } });
    expect(await rows()).toBe(1);
    const login = await page.request.post(`${API_URL}/api/auth/login`, { data: { email: buyer.email, password: buyer.password } });
    expect(login.status()).toBe(200);

    await open(page, '?live=saved');
    const cell = page.locator('[data-live-saved]');
    await expect(cell).toHaveAttribute('data-live-saved', 'ready', { timeout: 15_000 });
    const badge = page.locator('[data-live="badge"]');
    await expect(badge.locator('[aria-hidden]')).toHaveText('1');
    await expect(badge.locator('.sr-only')).toHaveText('1 saved item');

    const row = page.locator(`[data-live-row="${item.id}"]`);
    await row.getByRole('button', { name: 'Remove from saved' }).click();
    await expect(cell).toHaveAttribute('data-live-count', '0');
    await expect(badge, 'nothing drawn at 0').toHaveCount(0);
    expect(await rows()).toBe(0);

    await row.getByRole('button', { name: 'Save again' }).click();
    await expect(cell).toHaveAttribute('data-live-count', '1');
    await expect(badge.locator('[aria-hidden]')).toHaveText('1');
    expect(await rows()).toBe(1);
  });
});
