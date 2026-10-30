import type { Locator, Page } from '@playwright/test';
import { API_URL, db, expect, test } from '../_works';

/**
 * shop/elements/select works check (design/references/shop/elements/select/NOTES.md): the label,
 * hint and error wired to a real <select>, heights equal to the text field's and the button's,
 * contrast of every text and of the edge, keyboard (open, move, choose, Escape) and mouse, a
 * required select left on "Choose…" refused, and the real ones: a sell form whose category and
 * condition land in the items row as the API's values, and a sort and a category select whose
 * results are the DB's.
 */

async function open(page: Page, query = '') {
  await page.goto(`/harness/elements/select${query}`, { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-harness-ready]').waitFor();
}

/** The field's box: the select's parent. */
const box = (control: Locator) => control.locator('xpath=..');
const isOpen = (select: Locator) => select.evaluate((n) => n.matches(':open'));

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

const style = (el: Locator, prop: string, pseudo?: string) =>
  el.evaluate((n, [p, ps]) => getComputedStyle(n, ps ?? null).getPropertyValue(p!), [prop, pseudo] as const);

test('label, hint and error are wired to a real select', async ({ page }) => {
  await open(page);
  const chosen = page.locator('[data-rest="chosen"]');
  expect(await chosen.evaluate((n) => n.tagName)).toBe('SELECT');
  await expect(page.getByRole('combobox', { name: 'Year level (optional)' })).toHaveAccessibleDescription('As it appears on your school ID');
  const error = page.locator('[data-rest="error"]');
  await expect(error).toHaveAccessibleName('Condition');
  await expect(error).toHaveAccessibleDescription('Error: Choose the condition');
  await expect(error).toHaveAttribute('aria-invalid', 'true');
  // Clicking the label focuses the select (and does not open it).
  await page.locator(`label[for="${await chosen.getAttribute('id')}"]`).click();
  await expect(chosen).toBeFocused();
  // "Choose…" is not a choice: it is hidden from the list and the select starts on it.
  const placeholder = page.locator('[data-rest="placeholder"]');
  await expect(placeholder).toHaveValue('');
  expect(await placeholder.evaluate((n: HTMLSelectElement) => [n.options[0].hidden, n.options[0].disabled, n.validity.valueMissing])).toEqual([true, true, true]);
  await expect(page.locator('[data-cell="disabled"]')).toBeDisabled();
});

test('heights equal the text field and the button at each size; 10 px corner; 16 px text', async ({ page }) => {
  await open(page);
  for (const [size, height] of [['sm', 36], ['md', 44], ['lg', 52]] as const) {
    const select = (await box(page.locator(`[data-size-select="${size}"]`)).boundingBox())!;
    const field = (await box(page.locator(`[data-size-field="${size}"]`)).boundingBox())!;
    const button = (await page.locator(`[data-size-button="${size}"]`).boundingBox())!;
    expect(select.height, `${size} select height`).toBe(height);
    expect(select.height, `${size} vs text field`).toBe(field.height);
    expect(select.height, `${size} vs button`).toBe(button.height);
    expect(select.y + select.height, `${size} bottoms line up`).toBeCloseTo(button.y + button.height, 0);
    expect(await style(box(page.locator(`[data-size-select="${size}"]`)), 'border-top-left-radius')).toBe('10px');
    if (size !== 'lg') expect(await style(page.locator(`[data-size-select="${size}"]`), 'font-size')).toBe('16px');
  }
});

test('contrast: label, value, placeholder hint, error and rows 4.5:1; the edge 3:1', async ({ page }) => {
  await open(page);
  const chosen = page.locator('[data-rest="chosen"]');
  const field = (await rgba(page, [await style(box(chosen), 'background-color')]))[0];
  const label = page.locator(`label[for="${await chosen.getAttribute('id')}"]`);
  const [labelC, valueC, edgeC] = await rgba(page, [await style(label, 'color'), await style(chosen, 'color'), await style(box(chosen), 'border-top-color')]);
  expect(contrast(labelC, field), 'label').toBeGreaterThanOrEqual(4.5);
  expect(contrast(valueC, field), 'value').toBeGreaterThanOrEqual(4.5);
  expect(contrast(edgeC, field), 'edge').toBeGreaterThanOrEqual(3);
  const [placeholderC] = await rgba(page, [await style(page.locator('[data-rest="placeholder"]'), 'color')]);
  // A placeholder is not information (the label is), but it still reads: 3:1 at least.
  expect(contrast(placeholderC, field), 'placeholder').toBeGreaterThanOrEqual(3);
  const [hintC] = await rgba(page, [await style(page.getByText('As it appears on your school ID'), 'color')]);
  expect(contrast(hintC, field), 'hint').toBeGreaterThanOrEqual(4.5);
  const [errorC] = await rgba(page, [await style(page.locator('[data-field-error]').first(), 'color')]);
  expect(contrast(errorC, field), 'error').toBeGreaterThanOrEqual(4.5);

  // Rows in the open list, on the card and on the hover tint; the disabled row is not information.
  const select = page.locator('[data-rest="open"]');
  await select.click();
  await expect.poll(() => isOpen(select)).toBe(true);
  const card = (await rgba(page, [await style(select, 'background-color', '::picker(select)')]))[0];
  const row = select.getByRole('option', { name: 'Sold' });
  await row.hover();
  const [rowC, tint] = await rgba(page, [await style(row, 'color'), await style(row, 'background-color')]);
  expect(contrast(rowC, card), 'row on card').toBeGreaterThanOrEqual(4.5);
  expect(contrast(rowC, tint), 'row on its tint').toBeGreaterThanOrEqual(4.5);
});

test('keyboard: Tab rings it, Enter opens below it, arrows move, Enter chooses, Escape keeps the old value', async ({ page }) => {
  await open(page);
  const select = page.locator('[data-rest="open"]');
  await select.scrollIntoViewIfNeeded();
  await select.focus();
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Tab');
  await expect(select).toBeFocused();
  expect(await style(box(select), 'outline-style'), 'the ring on keyboard focus').toBe('solid');

  await page.keyboard.press('Enter');
  await expect.poll(() => isOpen(select)).toBe(true);
  // The list opens below the field, its left edge on the field's, at least as wide: its rows sit
  // inside the card's 1 px edge and 4 px padding.
  const field = (await box(select).boundingBox())!;
  const row = (await select.getByRole('option', { name: 'All listings' }).boundingBox())!;
  expect(row.y, 'below the field').toBeGreaterThanOrEqual(field.y + field.height + 4);
  expect(row.x - 5, 'left edge on the field').toBeCloseTo(field.x, 0);
  expect(row.width + 10, 'at least as wide').toBeGreaterThanOrEqual(field.width);
  await expect(select.getByRole('option', { name: 'For sale' })).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(select.getByRole('option', { name: 'Waiting for drop-off' })).toBeFocused();
  // The disabled row is skipped.
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await expect(select.getByRole('option', { name: 'Sold' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect.poll(() => isOpen(select)).toBe(false);
  await expect(select).toHaveValue('SOLD');
  await expect(select).toBeFocused();

  await page.keyboard.press('Enter');
  await expect.poll(() => isOpen(select)).toBe(true);
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('Escape');
  await expect.poll(() => isOpen(select)).toBe(false);
  await expect(select).toHaveValue('SOLD');
  await expect(select).toBeFocused();
});

test('mouse: a click opens it, a click on a row chooses it, the field reads the row', async ({ page }) => {
  await open(page);
  const select = page.locator('[data-list="condition"]');
  await select.click();
  await expect.poll(() => isOpen(select)).toBe(true);
  await select.getByRole('option', { name: 'Fair' }).click();
  await expect.poll(() => isOpen(select)).toBe(false);
  await expect(select).toHaveValue('FAIR');
  expect(await select.evaluate((n: HTMLSelectElement) => n.selectedOptions[0].textContent)).toBe('Fair');
  // What the closed field draws is the chosen row's label.
  await expect(select).toHaveAccessibleName('Condition');
  await expect(page.getByRole('combobox', { name: 'Condition' }).filter({ has: page.locator('option:checked', { hasText: 'Fair' }) })).toHaveCount(1);
});

test('the shop’s lists carry the API’s values, not its words', async ({ page }) => {
  await open(page);
  const values = (sel: string) => page.locator(sel).evaluate((n: HTMLSelectElement) => Array.from(n.options).map((o) => o.value));
  expect(await values('[data-list="condition"]')).toEqual(['NEW', 'LIKE_NEW', 'GOOD', 'FAIR']);
  expect(await values('[data-list="cashout"]')).toEqual(['GCASH', 'MAYA', 'BANK']);
  expect(await values('[data-list="sort"]')).toEqual(['newest', 'price_asc', 'price_desc']);
});

test('real: a sell form refuses "Choose…", then lists with the chosen category and condition', async ({ page, seller, world, api }) => {
  const plans = await (await api.get('/api/lockers/plans')).json();
  const cheapest = [...(Array.isArray(plans) ? plans : plans.plans)].sort((a: any, b: any) => Number(a.price) - Number(b.price))[0];
  await world.fund(seller, Number(cheapest.price));
  const login = await page.request.post(`${API_URL}/api/auth/login`, { data: { email: seller.email, password: seller.password } });
  expect(login.status()).toBe(200);

  let posts = 0;
  page.on('request', (r) => {
    if (r.method() === 'POST' && new URL(r.url()).pathname === '/api/items') posts++;
  });
  await open(page, '?live=sell');
  await expect(page.locator('[data-live-sell="ready"]')).toBeVisible({ timeout: 15_000 });
  const category = page.locator('[data-live="category"]');
  const condition = page.locator('[data-live="condition"]');

  // Nothing chosen: both refused, the first focused, nothing sent.
  await page.locator('[data-live-submit]').click();
  await expect(category).toHaveAttribute('aria-invalid', 'true');
  await expect(condition).toHaveAccessibleDescription(/Error: Choose the condition/);
  await expect(category).toBeFocused();
  expect(posts, 'POST /api/items before a choice').toBe(0);

  // Category by keyboard, condition by mouse.
  await page.keyboard.press('Enter');
  await expect.poll(() => isOpen(category)).toBe(true);
  // On "Choose…" (hidden), the list opens with the keyboard on the first real row.
  await expect(category.getByRole('option', { name: 'Clothing' })).toBeFocused();
  for (let i = 0; i < 2; i++) await page.keyboard.press('ArrowDown');
  await expect(category.getByRole('option', { name: 'Shoes' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(category).toHaveValue('Shoes');
  await condition.click();
  await condition.getByRole('option', { name: 'Like new' }).click();
  await expect(condition).toHaveValue('LIKE_NEW');

  await page.locator('[data-live-submit]').click();
  const listed = page.locator('[data-live-listed]');
  await expect(listed).toBeVisible({ timeout: 20_000 });
  expect(posts, 'POST /api/items').toBe(1);
  await expect(category).not.toHaveAttribute('aria-invalid', 'true');

  const rows = await db().item.findMany({ where: { sellerId: seller.id } });
  expect(rows).toHaveLength(1);
  expect(rows[0].id).toBe(await listed.getAttribute('data-live-listed'));
  expect(rows[0].category).toBe('Shoes');
  expect(rows[0].condition).toBe('LIKE_NEW');
});

test('real: sort and category selects show what the DB holds, in its order', async ({ page, seller, world }) => {
  // One listing: the local DB has two free slots (S-01 is held by an old SOLD row) and the sell
  // test takes the other. The DB's own ACTIVE items give the sort something to order against.
  await world.listItem(seller, { title: 'Works select slides', price: 120, category: 'Shoes' });

  await open(page, '?live=browse');
  const browse = page.locator('[data-live-browse]');
  await expect(browse).toHaveAttribute('data-live-browse', 'newest|all', { timeout: 15_000 });

  await page.locator('[data-live="sort"]').selectOption('price_asc');
  await expect(browse).toHaveAttribute('data-live-browse', 'price_asc|all');
  const shown = (await page.locator('[data-live-price]').evaluateAll((n) => n.map((e) => Number(e.getAttribute('data-live-price')))));
  const expected = (await db().item.findMany({ where: { status: 'ACTIVE' }, orderBy: { price: 'asc' }, take: 20, select: { price: true } })).map((r: any) => Number(r.price));
  expect(shown, 'prices shown, low to high').toEqual(expected);
  expect(shown).toEqual([...shown].sort((a, b) => a - b));
  expect(shown.length, 'something to sort').toBeGreaterThanOrEqual(2);

  // Category by keyboard on the real select.
  const category = page.locator('[data-live="browse-category"]');
  await category.focus();
  await page.keyboard.press('Enter');
  await category.getByRole('option', { name: 'Shoes' }).click();
  await expect(browse).toHaveAttribute('data-live-browse', 'price_asc|Shoes');
  const total = Number(await page.locator('[data-live-total]').getAttribute('data-live-total'));
  expect(total, 'Shoes for sale').toBe(await db().item.count({ where: { status: 'ACTIVE', category: 'Shoes' } }));
  expect(total).toBeGreaterThanOrEqual(1);
  const prices = await page.locator('[data-live-price]').evaluateAll((n) => n.map((e) => Number(e.getAttribute('data-live-price'))));
  expect(prices).toEqual([...prices].sort((a, b) => a - b));
});
