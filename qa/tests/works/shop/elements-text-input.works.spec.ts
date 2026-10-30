import type { Locator, Page } from '@playwright/test';
import { db, expect, purgeUsers, test } from '../_works';

/**
 * shop/elements/text-input works check (design/references/shop/elements/text-input/NOTES.md):
 * heights equal to the button's, the label, hint, error and count wired to the control, contrast
 * of every text and of the edge, the focused edge and ring, the ₱ amount, the password's Show /
 * Hide and its return to hidden on submit, search's clear and Escape, the text area's count that
 * never cuts text off, and the real ones: a register form whose refusals come back from the API
 * onto their own fields and whose success is a User row, and a search whose count is the DB's.
 */

async function open(page: Page, query = '') {
  await page.goto(`/harness/elements/text-input${query}`, { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-harness-ready]').waitFor();
}

/** The field's box: the control's parent. */
const box = (control: Locator) => control.locator('xpath=..');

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

const token = (page: Page, t: string) => page.evaluate((n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim(), t);
const color = (el: Locator, prop = 'color', pseudo?: string) =>
  el.evaluate((n, [p, ps]) => getComputedStyle(n, ps ?? null).getPropertyValue(p!), [prop, pseudo] as const);

test('heights equal the button at each size; 10 px corner; 16 px text at sm and md', async ({ page }) => {
  await open(page);
  for (const [size, height] of [['sm', 36], ['md', 44], ['lg', 52]] as const) {
    const field = (await box(page.locator(`[data-size-field="${size}"]`)).boundingBox())!;
    const button = (await page.locator(`[data-size-button="${size}"]`).boundingBox())!;
    expect(field.height, `${size} field height`).toBe(height);
    expect(field.height, `${size} field vs button`).toBe(button.height);
    expect(field.y + field.height, `${size} bottoms line up`).toBeCloseTo(button.y + button.height, 0);
    expect(await box(page.locator(`[data-size-field="${size}"]`)).evaluate((n) => getComputedStyle(n).borderTopLeftRadius)).toBe('10px');
    if (size !== 'lg') expect(await page.locator(`[data-size-field="${size}"]`).evaluate((n) => getComputedStyle(n).fontSize)).toBe('16px');
  }
});

test('label, hint, error and count are wired to the control; a label click focuses it', async ({ page }) => {
  await open(page);
  const plain = page.locator('[data-rest="text"]');
  await expect(plain).toHaveAccessibleName('Title');
  await page.locator(`label[for="${await plain.getAttribute('id')}"]`).click();
  await expect(plain).toBeFocused();

  const hinted = page.locator('[data-cell="hint"]');
  await expect(hinted).toHaveAccessibleName('Course (optional)');
  await expect(hinted).toHaveAccessibleDescription('As it appears on your school ID');
  await expect(hinted).not.toHaveAttribute('required', '');

  const wrong = page.locator('[data-rest="error"]');
  await expect(wrong).toHaveAttribute('aria-invalid', 'true');
  await expect(wrong).toHaveAccessibleDescription('Error: Enter a title of at least 3 characters');
  await expect(wrong).toHaveAttribute('required', '');

  const area = page.locator('[data-rest="area"]');
  await expect(area).toHaveAccessibleDescription('What was wrong with the item when you picked it up? You can enter up to 500 characters');

  const hidden = page.locator('[data-cell="search-lg"]');
  await expect(hidden).toHaveAccessibleName('Search the shop');
  await expect(page.locator(`label[for="${await hidden.getAttribute('id')}"]`)).toHaveClass(/sr-only/);
});

test('contrast: label, value, placeholder, hint, error and count >= 4.5:1, the edge >= 3:1, on paper-1 and paper-2', async ({ page }) => {
  await open(page);
  const grounds = await rgba(page, [await token(page, '--color-paper-1'), await token(page, '--color-paper-2')]);
  const plain = page.locator('[data-rest="text"]');
  const hinted = page.locator('[data-cell="hint"]');
  const texts: [string, string][] = [
    ['label', await color(page.locator(`label[for="${await plain.getAttribute('id')}"]`))],
    ['value', await color(page.locator('[data-cell="filled"]'))],
    ['placeholder', await color(plain, 'color', '::placeholder')],
    ['hint', await color(page.locator(`#${await hinted.getAttribute('id')}-hint`))],
    ['error', await color(page.locator('[data-field-error]').first())],
    ['count', await color(page.locator('[data-count="under"]'))],
    ['count over', await color(page.locator('[data-count="over"]'))],
    ['prefix', await color(page.locator('[data-segment="start"]').first())],
  ];
  const edge = await color(box(plain), 'border-top-color');
  const [edgeRgb] = await rgba(page, [edge]);
  const [wantEdge] = await rgba(page, [await token(page, '--color-paper-8')]);
  expect(edgeRgb, 'edge is paper-8').toEqual(wantEdge);
  for (const [name, c] of texts) {
    const [rgb] = await rgba(page, [c]);
    for (const [i, g] of grounds.entries()) expect(contrast(rgb, g), `${name} on paper-${i + 1}`).toBeGreaterThanOrEqual(4.5);
  }
  // The prefix sits on its own paper-3 segment.
  const [seg, segText] = await rgba(page, [await color(page.locator('[data-segment="start"]').first(), 'background-color'), texts[7][1]]);
  expect(contrast(segText, seg), 'prefix on its segment').toBeGreaterThanOrEqual(4.5);
  for (const [i, g] of grounds.entries()) expect(contrast(edgeRgb, g), `edge on paper-${i + 1}`).toBeGreaterThanOrEqual(3);
  const [errEdge] = await rgba(page, [await color(box(page.locator('[data-rest="error"]')), 'border-top-color')]);
  for (const [i, g] of grounds.entries()) expect(contrast(errEdge, g), `error edge on paper-${i + 1}`).toBeGreaterThanOrEqual(3);
});

test('hover darkens the edge; focus by key or click is the 2 px ink edge, and the ring', async ({ page }) => {
  await open(page);
  const field = page.locator('[data-rest="text"]');
  const b = box(field);
  const [ink, paper10] = await rgba(page, [await token(page, '--color-paper-12'), await token(page, '--color-paper-10')]);
  await field.hover();
  expect((await rgba(page, [await color(b, 'border-top-color')]))[0], 'hover edge').toEqual(paper10);
  await page.mouse.move(0, 0);

  for (const how of ['click', 'key'] as const) {
    if (how === 'click') await field.click();
    else {
      await page.locator('[data-cell="filled"]').focus();
      await page.keyboard.press('Shift+Tab');
    }
    await expect(field).toBeFocused();
    await expect.poll(async () => (await rgba(page, [await color(b, 'border-top-color')]))[0], `${how} edge`).toEqual(ink);
    expect(await b.evaluate((n) => getComputedStyle(n).boxShadow), `${how} inner edge`).toMatch(/inset/);
    const ring = await b.evaluate((n) => ({ style: getComputedStyle(n).outlineStyle, width: getComputedStyle(n).outlineWidth, offset: getComputedStyle(n).outlineOffset }));
    expect(ring, `${how} ring`).toEqual({ style: 'solid', width: '2px', offset: '2px' });
    await field.blur();
  }
  // Focus on the Show button rings the button, not the field.
  const toggle = page.locator('[data-rest="password"] ~ [data-toggle]');
  await toggle.focus();
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Tab');
  await expect(toggle).toBeFocused();
  expect(await box(page.locator('[data-rest="password"]')).evaluate((n) => getComputedStyle(n).outlineStyle)).toBe('none');
});

test('disabled cannot be focused or typed in', async ({ page }) => {
  await open(page);
  const off = page.locator('[data-cell="disabled"]');
  await expect(off).toBeDisabled();
  await off.focus().catch(() => {});
  await expect(off).not.toBeFocused();
  await expect(off).toHaveValue('Juan dela Cruz');
});

test('amount: the number pad, the ₱ outside the value, a wheel changes nothing', async ({ page }) => {
  await open(page);
  const amount = page.locator('[data-rest="amount"]');
  await expect(amount).toHaveAttribute('inputmode', 'numeric');
  await expect(amount).toHaveAttribute('type', 'text');
  await expect(page.locator('[data-segment="start"]').first()).toHaveAttribute('aria-hidden', 'true');
  await amount.fill('500');
  await expect(amount).toHaveValue('500');
  await amount.hover();
  await page.mouse.wheel(0, 300);
  await page.mouse.wheel(0, -300);
  await expect(amount).toHaveValue('500');
  await expect(amount).toHaveAccessibleName('Amount in pesos');
});

test('password: Show reveals and keeps focus, says so, and the form sends it hidden', async ({ page }) => {
  await open(page);
  const pw = page.locator('[data-rest="password"]');
  const toggle = box(pw).locator('[data-toggle]');
  const said = box(pw).locator('[data-said]');
  await expect(pw).toHaveAttribute('type', 'password');
  await expect(toggle).toHaveAccessibleName('Show password');
  await expect(toggle).toHaveAttribute('aria-controls', (await pw.getAttribute('id'))!);

  await toggle.click();
  await expect(pw).toHaveAttribute('type', 'text');
  await expect(toggle).toHaveText('Hide');
  await expect(toggle).toHaveAccessibleName('Hide password');
  await expect(toggle).toBeFocused();
  await expect(said).toHaveText('Your password is visible');
  await toggle.press('Enter');
  await expect(pw).toHaveAttribute('type', 'password');
  await expect(said).toHaveText('Your password is hidden');

  // Shown, then the form is sent: it goes back to a password field.
  const sp = page.locator('[data-submit-password]');
  await box(sp).locator('[data-toggle]').click();
  await expect(sp).toHaveAttribute('type', 'text');
  await page.locator('[data-submit]').click();
  await expect(page.locator('[data-sent]')).toHaveText('1');
  await expect(sp).toHaveAttribute('type', 'password');
  await expect(box(sp).locator('[data-toggle]')).toHaveText('Show');
});

test('search: a searchbox; clear and Escape empty it and keep focus', async ({ page }) => {
  await open(page);
  const search = page.getByRole('searchbox').and(page.locator('[data-rest="search"]'));
  await expect(search).toHaveAccessibleName('Search the shop');
  await expect(search).toHaveAttribute('enterkeyhint', 'search');
  const clear = box(search).locator('[data-clear]');
  await expect(clear).toHaveCount(0);
  await search.fill('denim');
  await expect(clear).toBeVisible();
  await expect(clear).toHaveAccessibleName('Clear search');
  await clear.click();
  await expect(search).toHaveValue('');
  await expect(search).toBeFocused();
  await expect(clear).toHaveCount(0);
  await search.pressSequentially('jacket');
  await search.press('Escape');
  await expect(search).toHaveValue('');
  await expect(search).toBeFocused();
  // A field that starts filled shows clear at once.
  await expect(box(page.locator('[data-cell="search-filled"]')).locator('[data-clear]')).toBeVisible();
});

test('text area: the count follows typing, over the limit it says so and is invalid, nothing is cut', async ({ page }) => {
  await open(page);
  const area = page.locator('[data-rest="area"]');
  const count = area.locator('xpath=../following-sibling::p[@aria-hidden="true"]');
  await expect(count).toHaveText('You have 500 characters remaining');
  await area.pressSequentially('Torn lining');
  await expect(count).toHaveText('You have 489 characters remaining');
  await expect(area.locator('xpath=../following-sibling::span[@data-said]')).toHaveText('You have 489 characters remaining', { timeout: 3000 });
  await expect(area).not.toHaveAttribute('aria-invalid', 'true');

  const over = page.locator('[data-cell="area-over"]');
  const text = await over.inputValue();
  expect(text.length).toBeGreaterThan(60);
  await expect(page.locator('[data-count="over"]')).toHaveText(`You have ${text.length - 60} characters too many`);
  await expect(over).toHaveAttribute('aria-invalid', 'true');
  await over.press('Control+End'); // End alone stops at the end of the wrapped line
  await over.pressSequentially(' More.');
  await expect(over).toHaveValue(`${text} More.`); // no maxlength: nothing is cut off
  await expect(page.locator('[data-count="over"]')).toHaveText(`You have ${text.length + 6 - 60} characters too many`);

  // It grows with the text, from three lines.
  const before = (await area.boundingBox())!.height;
  await area.fill('one\ntwo\nthree\nfour\nfive');
  expect((await area.boundingBox())!.height).toBeGreaterThan(before);
});

test('real: register refusals come back from the API onto their fields; success is one User row', async ({ page }) => {
  const email = `works-ti-${Date.now()}@uclm.edu.ph`;
  try {
    await open(page, '?live=1');
    const name = page.locator('[data-live="fullName"]');
    const mail = page.locator('[data-live="email"]');
    const pw = page.locator('[data-live="password"]');
    const submit = page.locator('[data-live-submit]');

    await name.fill('Works Tester');
    await mail.fill(email);
    await pw.fill('short12'); // 7: the API's rule is 8
    const first = page.waitForResponse((r) => r.url().endsWith('/api/auth/register'));
    await submit.click();
    expect((await first).status()).toBe(400);
    await expect(pw).toHaveAttribute('aria-invalid', 'true');
    await expect(pw).toHaveAccessibleDescription('At least 8 characters Error: Password must be at least 8 characters');
    await expect(pw).toBeFocused();
    await expect(mail).not.toHaveAttribute('aria-invalid', 'true');
    expect(await db().user.count({ where: { email } })).toBe(0);

    await pw.fill('campus-locker-8');
    const second = page.waitForResponse((r) => r.url().endsWith('/api/auth/register'));
    await submit.click();
    expect((await second).status()).toBe(201);
    const created = page.locator('[data-live-created]');
    await expect(created).toBeVisible();
    await expect(pw).not.toHaveAttribute('aria-invalid', 'true');
    const rows = await db().user.findMany({ where: { email } });
    expect(rows, 'User rows with that email').toHaveLength(1);
    expect(await created.getAttribute('data-live-created')).toBe(rows[0].id);
    expect(rows[0].role).toBe('BUYER');

    const third = page.waitForResponse((r) => r.url().endsWith('/api/auth/register'));
    await submit.click();
    expect((await third).status()).toBe(409);
    await expect(mail).toHaveAttribute('aria-invalid', 'true');
    await expect(mail).toHaveAccessibleDescription(/Error: Email already in use$/);
    await expect(mail).toBeFocused();
    expect(await db().user.count({ where: { email } })).toBe(1);
  } finally {
    const left = await db().user.findMany({ where: { email }, select: { id: true } });
    await purgeUsers(left.map((u: { id: string }) => u.id));
  }
});

test('real: the search count is the DB count of active items matching the term', async ({ page }) => {
  const item = await db().item.findFirst({ where: { status: 'ACTIVE' }, select: { title: true }, orderBy: { createdAt: 'asc' } });
  test.skip(!item, 'no active item in the local DB to search for');
  const term = item!.title.split(/\s+/).find((w: string) => w.length >= 4) ?? item!.title;
  const want = await db().item.count({ where: { status: 'ACTIVE', OR: [{ title: { contains: term } }, { description: { contains: term } }] } });

  await open(page, '?live=1');
  const search = page.locator('[data-live="search"]');
  await search.fill(term);
  const res = page.waitForResponse((r) => r.url().includes('/api/items?') && r.url().includes('search='));
  await search.press('Enter');
  expect((await res).status()).toBe(200);
  const shown = page.locator('[data-live-total]');
  await expect(shown).toHaveAttribute('data-live-term', term);
  expect(Number(await shown.getAttribute('data-live-total')), `items matching "${term}"`).toBe(want);
  expect(want).toBeGreaterThan(0);
});
