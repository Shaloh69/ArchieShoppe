import type { Locator, Page } from '@playwright/test';
import { API_URL, db, expect, test } from '../_works';

/**
 * shop/elements/checkbox-radio-switch works check (design/references/shop/elements/
 * checkbox-radio-switch/NOTES.md): groups named by their legend, controls by their label and
 * described by hint and error, the whole row the target, keyboard (radio arrows, Space), mixed
 * and switch semantics, contrast, and the real ones: a register whose role radio makes a SELLER
 * row, a plan card whose listing carries that plan, its end date and exactly its price out of the
 * wallet, a condition filter whose total is the DB's, and a switch that shows removed listings.
 */

async function open(page: Page, query = '') {
  await page.goto(`/harness/elements/checkbox-radio-switch${query}`, { waitUntil: 'load', timeout: 60_000 });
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

const style = (el: Locator, prop: string, pseudo?: string) =>
  el.evaluate((n, [p, ps]) => getComputedStyle(n, ps ?? null).getPropertyValue(p!), [prop, pseudo] as const);
const row = (control: Locator) => control.locator('xpath=ancestor::label[1]');

test('groups, names, descriptions, mixed and switch semantics', async ({ page }) => {
  await open(page);
  const conditionError = page.getByRole('group', { name: 'Condition' }).filter({ has: page.getByText('Choose at least one condition') });
  await expect(conditionError).toHaveAccessibleDescription(/Choose all you would take Error: Choose at least one condition/);
  const brandNew = conditionError.getByRole('checkbox', { name: 'Brand new' });
  await expect(brandNew).toHaveAccessibleDescription('Never used, tags or box still on Error: Choose at least one condition');
  await expect(page.locator('[data-cell="box-mixed"]')).toBeChecked({ indeterminate: true });
  await expect(page.locator('[data-cell="box-mixed"]')).toHaveAccessibleName('All of Tech');
  const sw = page.locator('[data-rest="switch"]');
  await expect(sw).toHaveRole('switch');
  await expect(sw).toHaveAccessibleName('Show removed listings');
  await expect(sw).not.toBeChecked();
  const plans = page.getByRole('group', { name: 'How long is the locker yours?' });
  await expect(plans.getByRole('radio', { name: '2 Weeks' })).toBeChecked();
  await expect(plans.getByRole('radio', { name: '1 Month' })).toHaveAccessibleDescription('30 days in a locker · ₱549');
});

test('the whole row is the target, at least 44 px tall; a card too', async ({ page }) => {
  await open(page);
  const box = page.locator('[data-rest="box"]');
  expect((await row(box).boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await page.getByText('Only items in a locker now').first().click();
  await expect(box).toBeChecked();
  const sw = page.locator('[data-rest="switch"]');
  expect((await row(sw).boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await row(sw).click({ position: { x: 200, y: 20 } });
  await expect(sw).toBeChecked();
  const plans = page.getByRole('group', { name: 'How long is the locker yours?' });
  await plans.getByText('90 days in a locker').click();
  await expect(plans.getByRole('radio', { name: '3 Months' })).toBeChecked();
  await expect(page.locator('[data-cell="box-disabled"]')).toBeDisabled();
  await page.getByText('Notify me when it drops in price').first().click({ force: true });
  await expect(page.locator('[data-cell="box-disabled"]')).not.toBeChecked();
});

test('keyboard: Tab enters a radio group on its checked radio, arrows choose and skip disabled, Space toggles', async ({ page }) => {
  await open(page);
  const group = page.locator('[data-rest="radio"]');
  const likeNew = group.getByRole('radio', { name: 'Like new' });
  await likeNew.focus();
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Tab');
  await expect(likeNew).toBeFocused();
  expect(await style(likeNew, 'outline-style'), 'the ring on keyboard focus').toBe('solid');
  await page.keyboard.press('ArrowDown');
  await expect(group.getByRole('radio', { name: 'Good' })).toBeChecked();
  // Fair is disabled: the next arrow wraps to the first.
  await page.keyboard.press('ArrowDown');
  await expect(group.getByRole('radio', { name: 'Brand new' })).toBeChecked();
  await expect(group.getByRole('radio', { name: 'Fair' })).not.toBeChecked();
  // One Tab leaves the group.
  await page.keyboard.press('Tab');
  expect(await page.evaluate(() => (document.activeElement as HTMLInputElement)?.name)).not.toBe('condition-rest');

  const box = page.locator('[data-rest="box"]');
  await box.focus();
  await page.keyboard.press('Space');
  await expect(box).toBeChecked();
  const sw = page.locator('[data-rest="switch"]');
  await sw.focus();
  await page.keyboard.press('Space');
  await expect(sw).toBeChecked();
  // A card rings itself, not its corner radio.
  const card = page.locator('[data-rest="cards"] input:checked');
  await card.focus();
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Tab');
  await expect(card).toBeFocused();
  expect(await style(row(card), 'outline-style')).toBe('solid');
  expect(await style(card, 'outline-style')).toBe('none');
});

test('contrast: edges 3:1 on paper-1 and paper-2; labels, hints 4.5:1; the check on its fill', async ({ page }) => {
  await open(page);
  for (const paper of ['paper-1', 'paper-2']) {
    const scope = page.locator(`[data-paper="${paper}"]`);
    const ground = (await rgba(page, [await style(scope, 'background-color')]))[0];
    const box = scope.getByRole('checkbox').first();
    const [edge, label] = await rgba(page, [await style(box, 'border-top-color'), await style(scope.getByText('Only items in a locker now').first(), 'color')]);
    expect(contrast(edge, ground), `${paper} box edge`).toBeGreaterThanOrEqual(3);
    expect(contrast(label, ground), `${paper} label`).toBeGreaterThanOrEqual(4.5);
    const radio = scope.getByRole('radio', { name: 'Price: low to high' });
    expect(contrast((await rgba(page, [await style(radio, 'border-top-color')]))[0], ground), `${paper} radio edge`).toBeGreaterThanOrEqual(3);
    const sw = scope.getByRole('switch');
    // The switch is on here: its ink track against the paper.
    expect(contrast((await rgba(page, [await style(sw, 'background-color')]))[0], ground), `${paper} switch track`).toBeGreaterThanOrEqual(3);
  }
  const checked = page.locator('[data-cell="box-checked"]');
  const [fill, mark] = await rgba(page, [await style(checked, 'background-color'), await style(checked, 'background-color', '::before')]);
  expect(contrast(mark, fill), 'check on its fill').toBeGreaterThanOrEqual(4.5);
  const [hint, ground] = await rgba(page, [await style(page.getByText('Some of its sub-categories are chosen'), 'color'), await style(page.locator('[data-paper="paper-1"]'), 'background-color')]);
  expect(contrast(hint, ground), 'hint').toBeGreaterThanOrEqual(4.5);
});

test.describe('real', () => {
  // The listing checks take locker slots; the local DB has two free: one check at a time.
  test.describe.configure({ mode: 'serial' });

  test('register: the role radio, chosen by arrow keys, makes a SELLER row', async ({ page, created }) => {
    await open(page, '?live=register');
    const email = `works-choice-${Date.now()}@demo.uclm.edu.ph`;
    await page.locator('[data-live="email"]').fill(email);
    // The live cell's group, not the harness's own "I want to" further down.
    const role = page.locator('[data-live="role"]');
    // Nothing chosen: refused on the group, nothing sent.
    await page.locator('[data-live-submit]').click();
    await expect(role.getByRole('radio', { name: 'Sell' })).toHaveAccessibleDescription(/Error: Choose whether you want to buy or sell/);
    expect(await db().user.count({ where: { email } })).toBe(0);

    await page.locator('[data-live="password"]').focus();
    await page.keyboard.press('Tab'); // the Show button
    await page.keyboard.press('Tab'); // into the group, on its first radio
    await expect(role.getByRole('radio', { name: 'Buy' })).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(role.getByRole('radio', { name: 'Sell' })).toBeChecked();
    await page.locator('[data-live-submit]').click();
    const done = page.locator('[data-live-created]');
    await expect(done).toBeVisible({ timeout: 15_000 });
    const id = (await done.getAttribute('data-live-created'))!;
    created.push(id);
    const user = await db().user.findUnique({ where: { id } });
    expect(user.email).toBe(email);
    expect(user.role).toBe('SELLER');
  });

  test('plan: the card chosen is the plan paid for, its end date, and exactly its price', async ({ page, seller, world, api }) => {
    const plans = (await (await api.get('/api/lockers/plans')).json()).plans as { id: string; planKey: string; name: string; durationDays: number; price: string }[];
    const two = plans.find((p) => p.planKey === 'WEEKLY_2')!;
    await world.fund(seller, Number(two.price) + 100);
    const before = await world.balance(seller);
    const login = await page.request.post(`${API_URL}/api/auth/login`, { data: { email: seller.email, password: seller.password } });
    expect(login.status()).toBe(200);

    await open(page, '?live=plan');
    await expect(page.locator('[data-live-plan="ready"]')).toBeVisible({ timeout: 15_000 });
    const group = page.locator('[data-live="plan"]');
    await group.getByText(`${two.durationDays} days in a locker`).click();
    await expect(group.getByRole('radio', { name: two.name })).toBeChecked();
    const sent = Date.now();
    await page.locator('[data-live-submit]').click();
    const listed = page.locator('[data-live-listed]');
    await expect(listed).toBeVisible({ timeout: 20_000 });

    const item = await db().item.findUnique({ where: { id: (await listed.getAttribute('data-live-listed'))! } });
    expect(item.sellerId).toBe(seller.id);
    expect(item.subscriptionPlanId).toBe(two.id);
    const days = (new Date(item.subscriptionEndsAt).getTime() - sent) / 86_400_000;
    expect(days, 'ends the plan\'s days on').toBeGreaterThan(two.durationDays - 0.01);
    expect(days).toBeLessThan(two.durationDays + 0.01);
    expect(await world.balance(seller), 'wallet: exactly the plan\'s price out').toBeCloseTo(before - Number(two.price), 2);
  });

  test('filter: Like new and Good show the DB\'s count of those for sale', async ({ page, seller, world }) => {
    await world.listItem(seller, { title: 'Works choice filter item' }); // condition GOOD, activated
    await open(page, '?live=filter');
    await page.locator('[data-live-condition="LIKE_NEW"]').check();
    const section = page.locator('[data-live-filter]');
    // Good by its row's text: the whole row is the target.
    await section.getByText('Good', { exact: true }).click();
    await expect(section).toHaveAttribute('data-live-filter', 'GOOD,LIKE_NEW');
    const shown = Number(await page.locator('[data-live-total]').getAttribute('data-live-total'));
    const expected = await db().item.count({ where: { status: 'ACTIVE', condition: { in: ['LIKE_NEW', 'GOOD'] } } });
    expect(shown).toBe(expected);
    expect(shown).toBeGreaterThanOrEqual(1);
    await page.locator('[data-live-condition="GOOD"]').uncheck();
    await expect(section).toHaveAttribute('data-live-filter', 'LIKE_NEW');
    expect(Number(await page.locator('[data-live-total]').getAttribute('data-live-total'))).toBe(await db().item.count({ where: { status: 'ACTIVE', condition: 'LIKE_NEW' } }));
  });

  test('switch: "Show removed listings" shows the DB\'s rows for the seller, off and on', async ({ page, seller, world, api }) => {
    const gone = await world.listItem(seller, { title: 'Works choice removed' });
    const del = await api.delete(`/api/items/${gone.id}`, { headers: seller.headers });
    expect(del.status(), await del.text()).toBe(200);
    await world.listItem(seller, { title: 'Works choice active' });
    const login = await page.request.post(`${API_URL}/api/auth/login`, { data: { email: seller.email, password: seller.password } });
    expect(login.status()).toBe(200);

    await open(page, '?live=listings');
    const cell = page.locator('[data-live-listings]');
    await expect(cell).toHaveAttribute('data-live-listings', 'ready', { timeout: 15_000 });
    const notRemoved = await db().item.count({ where: { sellerId: seller.id, status: { not: 'REMOVED' } } });
    const all = await db().item.count({ where: { sellerId: seller.id } });
    expect([notRemoved, all]).toEqual([1, 2]);
    await expect(cell).toHaveAttribute('data-live-shown', String(notRemoved));
    await cell.getByRole('switch', { name: 'Show removed listings' }).click();
    await expect(cell).toHaveAttribute('data-live-shown', String(all));
    await expect(page.locator('[data-live-row="REMOVED"]')).toHaveCount(1);
  });
});
