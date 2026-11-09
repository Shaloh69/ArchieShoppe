import { readFileSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Locator, Page } from '@playwright/test';
import { API_URL, db, expect, test, type Account } from '../_works';

/**
 * elements/avatar works check (design/references/elements/avatar/NOTES.md): an avatar is
 * decorative beside a name, an image when it stands alone, a group is one image naming its people;
 * initials from every name in the DB and the edge cases; sizes and circles; contrast; each state;
 * and the real ones: a photo uploaded through "Change photo" (one request, the DB row, served
 * same-origin, a wrong type refused before any request), a photo URL that 404s falling back to the
 * initials, a rename changing them, and a real seller with their reviewers matching the DB.
 */

const UPLOADS = resolve(__dirname, '../../../../server/uploads');
const PORTRAIT = resolve(__dirname, '../../../fixtures/avatar/upload-portrait.png');

async function open(page: Page, query = '') {
  await page.goto(`/harness/elements/avatar${query}`, { waitUntil: 'load', timeout: 60_000 });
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

/** Signs the page in as this account (the harness reads the session through silentRefresh). */
async function signIn(page: Page, who: Account) {
  const login = await page.request.post(`${API_URL}/api/auth/login`, { data: { email: who.email, password: who.password } });
  expect(login.status()).toBe(200);
}

/** Opens the live account cell signed in as `who`, waiting for its first read of /api/auth/me. */
async function openMe(page: Page, who: Account) {
  await signIn(page, who);
  await open(page, '?live=me');
  const cell = page.locator('[data-live-me]');
  await expect(cell).toHaveAttribute('data-live-me', 'ready', { timeout: 15_000 });
  return cell;
}

/** Deletes an uploaded avatar file the test made (local disk storage only; nothing else). */
function removeUpload(url: string | null | undefined) {
  if (!url?.startsWith('/media/profiles/')) return;
  rmSync(resolve(UPLOADS, url.slice('/media/'.length)), { force: true });
}

test('decorative beside a name, an image alone; a group is one image naming its people', async ({ page }) => {
  await open(page);
  const plain = page.locator('[data-state-of="none"]');
  await expect(plain).toHaveAttribute('aria-hidden', 'true');
  expect(await plain.getAttribute('role')).toBeNull();
  await expect(page.locator('[data-state-of="loaded"] img')).toHaveAttribute('alt', '');
  await expect(page.getByRole('img', { name: 'Élise Ñuñez', exact: true })).toHaveAttribute('data-state-of', 'labelled');

  await expect(page.locator('[data-stack="paper-1-2"]')).toHaveAttribute('aria-label', 'Reviewed by Ana Villanueva and Karl C.');
  await expect(page.locator('[data-stack="paper-1-3"]')).toHaveAttribute('aria-label', 'Reviewed by Ana Villanueva, Karl C. and Rhea V.');
  await expect(page.locator('[data-stack="paper-1-5"]')).toHaveAttribute('aria-label', 'Reviewed by Ana Villanueva, Karl C., Rhea V. and 2 others');
  await expect(page.locator('[data-stack="paper-1-12"]')).toHaveAttribute('aria-label', 'Saved by Ana Villanueva, Karl C., Rhea V. and 9 others');
  // At most three faces, then the rest counted; inside, every avatar is hidden (the stack speaks).
  const five = page.locator('[data-stack="paper-1-5"]');
  await expect(five.locator('.avatar:not(.avatar-more)')).toHaveCount(3);
  await expect(five.locator('.avatar-more')).toHaveText('+2');
  await expect(page.locator('[data-stack="paper-1-12"] .avatar-more')).toHaveText('+9');
  await expect(page.locator('[data-stack="paper-1-3"] .avatar-more')).toHaveCount(0);
  // selfId marks the viewer in a group: Karl C. (p2) is ink.
  await expect(five.locator('.avatar').nth(1)).toHaveAttribute('data-self', '');

  // The control carries the name; the avatar inside it is hidden.
  await expect(page.getByRole('button', { name: 'Your account, Shem Joshua M. Dumpor' })).toBeVisible();
  await expect(page.locator('[data-rest="change-busy"]')).toBeDisabled();
  await expect(page.locator('[data-rest="change-busy"] .avatar')).toHaveAttribute('aria-busy', 'true');
});

test('initials: the first and last word\'s first letter, for every name in the DB and the edge cases', async ({ page }) => {
  await open(page);
  const cases: [string, string][] = [
    ['Shem Joshua M. Dumpor', 'SD'],
    ['Karl C.', 'KC'],
    ['System Admin', 'SA'],
    ['Item Creation Audit', 'IA'],
    ['Admin', 'A'],
    ['  ana   reyes  ', 'AR'],
    ['Élise Ñuñez', 'ÉÑ'],
    ['J.R. Santos', 'JS'],
    ['(Ana) 2nd Reyes', 'AR'],
    ['🙂 123', ''],
    ['', ''],
  ];
  // data-harness-ready is in the server HTML; __avatarInitials is set by an effect after hydration (lost that race 2026-11-09).
  await page.waitForFunction(() => typeof (window as any).__avatarInitials === 'function', null, { timeout: 30_000 });
  const got = await page.evaluate((names) => names.map((n) => (window as any).__avatarInitials(n)), cases.map(([n]) => n));
  expect(got).toEqual(cases.map(([, want]) => want));

  const names: string[] = (await db().user.findMany({ distinct: ['fullName'], select: { fullName: true } })).map((u: any) => u.fullName);
  expect(names.length).toBeGreaterThan(10);
  const out: string[] = await page.evaluate((list) => list.map((n) => (window as any).__avatarInitials(n)), names);
  out.forEach((ini, i) => {
    expect([...ini].length, `"${names[i]}" → "${ini}"`).toBeGreaterThanOrEqual(1);
    expect([...ini].length, `"${names[i]}" → "${ini}"`).toBeLessThanOrEqual(2);
    expect(ini, names[i]).toBe(ini.toLocaleUpperCase());
  });
});

test('sizes: 24, 32, 40, 64 and 96 px circles; never squashed beside a long name at phone width', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page);
  const want = { xs: 24, sm: 32, md: 40, lg: 64, xl: 96 };
  for (const row of ['photo', 'two initials', 'one initial', 'no letters']) {
    for (const [size, px] of Object.entries(want)) {
      const av = page.locator(`[data-size-row="${row}"] [data-sized="${size}"]`);
      const box = (await av.boundingBox())!;
      expect([box.width, box.height], `${row} ${size}`).toEqual([px, px]);
      expect(Number.parseFloat(await style(av, 'border-top-left-radius')), `${row} ${size} is round`).toBeGreaterThanOrEqual(px / 2);
    }
  }
  const long = (await page.locator('[data-line="long"] .avatar').boundingBox())!;
  expect([long.width, long.height]).toEqual([40, 40]);
  const name = (await page.locator('[data-line="long"] .person-line-name').boundingBox())!;
  expect(name.height, 'the long name wrapped instead').toBeGreaterThan(30);
});

test('contrast: initials on manila, on ink and "+N" all 4.5:1 or better', async ({ page }) => {
  await open(page);
  const pairs: [string, Locator][] = [
    ['manila', page.locator('[data-state-of="none"]')],
    ['self', page.locator('[data-size-row="self"] .avatar').first()],
    ['more', page.locator('[data-stack="paper-3-5"] .avatar-more')],
  ];
  for (const [what, av] of pairs) {
    const [fg, bg] = await rgba(page, [await style(av, 'color'), await style(av, 'background-color')]);
    expect(contrast(fg, bg), what).toBeGreaterThanOrEqual(4.5);
  }
  // "+N" keeps a visible circle on paper-3: its ground or edge differs from the paper.
  const more = page.locator('[data-stack="paper-3-5"] .avatar-more');
  expect(await style(more, 'box-shadow')).toContain('inset');
});

test('states: loading shows the initials, a loaded photo covers them, a broken one leaves them, no letters is the figure', async ({ page }) => {
  await open(page);
  await expect(page.locator('[data-state-of="loading"]')).toHaveAttribute('data-state', 'loading');
  await expect(page.locator('[data-state-of="loading"] .avatar-initials')).toHaveText('AV');
  await expect(page.locator('[data-state-of="loading"] img')).toHaveCSS('opacity', '0');

  const loaded = page.locator('[data-state-of="loaded"]');
  await expect(loaded).toHaveAttribute('data-state', 'loaded');
  expect(await loaded.locator('img').evaluate((i: HTMLImageElement) => i.naturalWidth)).toBe(600);
  await expect(loaded.locator('img')).toHaveCSS('opacity', '1');

  const broken = page.locator('[data-state-of="broken"]');
  await expect(broken).toHaveAttribute('data-state', 'broken');
  await expect(broken.locator('img')).toHaveCount(0);
  await expect(broken).toHaveText('PS');

  const nameless = page.locator('[data-state-of="nameless"]');
  await expect(nameless).toHaveAttribute('data-state', 'nameless');
  await expect(nameless.locator('svg')).toHaveAttribute('data-icon', 'person');
});

test.describe('real', () => {
  test('upload: "Change photo" sends one request; the photo shows, the DB row has it, it is served same-origin; a GIF is refused first', async ({ page, buyer }) => {
    const posts: string[] = [];
    page.on('request', (r) => {
      if (r.method() === 'POST' && r.url().includes('/api/users/me/avatar')) posts.push(r.url());
    });
    const cell = await openMe(page, buyer);
    const avatar = cell.locator('[data-live-change] .avatar');
    await expect(avatar).toHaveAttribute('data-state', 'none');
    await expect(avatar).toHaveText('WB');
    await expect(avatar).toHaveAttribute('data-self', '');
    await expect(cell.locator('[data-live-person] .person-line-name')).toHaveText('Works Buyer');

    // A wrong type never leaves the browser.
    await cell.locator('[data-live-file]').setInputFiles({ name: 'spin.gif', mimeType: 'image/gif', buffer: Buffer.from('GIF89a') });
    await expect(cell.locator('[data-live-message]')).toHaveText('Choose a JPG, PNG or WebP photo.');
    await expect(cell.locator('[data-live-message]')).toHaveAttribute('data-live-message', 'error');
    expect(posts).toHaveLength(0);

    let url: string | null = null;
    try {
      // Through the control, as a person does it: the button opens the chooser.
      const chooser = page.waitForEvent('filechooser');
      await page.getByRole('button', { name: 'Change photo, Works Buyer' }).click();
      await (await chooser).setFiles(PORTRAIT);
      await expect(cell.locator('[data-live-message]')).toHaveText('Photo updated.', { timeout: 20_000 });
      expect(posts).toHaveLength(1);

      url = (await db().user.findUnique({ where: { id: buyer.id } })).avatarUrl;
      expect(url).toMatch(/^\/media\/profiles\/[0-9a-f]{24}\.png$/);
      await expect(avatar).toHaveAttribute('data-state', 'loaded');
      const img = avatar.locator('img');
      await expect(img).toHaveAttribute('src', url!);
      expect(await img.evaluate((i: HTMLImageElement) => [i.naturalWidth, i.naturalHeight])).toEqual([600, 600]);
      // Same-origin, through the shop's /media rewrite, byte for byte the file chosen.
      const served = await page.request.get(url!);
      expect(served.status()).toBe(200);
      expect(Buffer.compare(await served.body(), readFileSync(PORTRAIT))).toBe(0);
      // And it survives a fresh read of the account.
      await cell.getByRole('button', { name: 'Check again' }).click();
      await expect(cell).toHaveAttribute('data-live-reads', '2');
      await expect(avatar).toHaveAttribute('data-state', 'loaded');
    } finally {
      removeUpload(url);
    }
  });

  test('broken: a photo URL that 404s falls back to the initials, never a broken image', async ({ page, api, buyer }) => {
    const missing = 'http://localhost:3000/media/profiles/works-avatar-missing.png';
    const res = await api.patch('/api/users/me', { headers: buyer.headers, data: { avatarUrl: missing } });
    expect(res.status(), await res.text()).toBe(200);
    expect((await db().user.findUnique({ where: { id: buyer.id } })).avatarUrl).toBe(missing);

    const cell = await openMe(page, buyer);
    const avatar = cell.locator('[data-live-change] .avatar');
    await expect(avatar).toHaveAttribute('data-state', 'broken');
    await expect(avatar.locator('img')).toHaveCount(0);
    await expect(avatar).toHaveText('WB');
  });

  test('renamed: the initials follow the name the API serves', async ({ page, api, buyer }) => {
    const cell = await openMe(page, buyer);
    const avatar = cell.locator('[data-live-change] .avatar');
    await expect(avatar).toHaveText('WB');

    const res = await api.patch('/api/users/me', { headers: buyer.headers, data: { fullName: 'Élise Ñuñez' } });
    expect(res.status(), await res.text()).toBe(200);
    expect((await db().user.findUnique({ where: { id: buyer.id } })).fullName).toBe('Élise Ñuñez');
    await cell.getByRole('button', { name: 'Check again' }).click();
    await expect(cell).toHaveAttribute('data-live-reads', '2');
    await expect(avatar).toHaveText('ÉÑ');
    await expect(cell.locator('[data-live-person] .person-line-name')).toHaveText('Élise Ñuñez');
    await expect(page.getByRole('button', { name: 'Change photo, Élise Ñuñez' })).toBeVisible();
  });

  test('a real seller: name and initials, the review count and average, and the first three reviewers, as the DB has them', async ({ page }) => {
    const [top] = await db().review.groupBy({ by: ['sellerId'], _count: { id: true }, orderBy: { _count: { id: 'desc' } }, take: 1 });
    expect(top, 'the local DB has reviews').toBeTruthy();
    const seller = await db().user.findUnique({ where: { id: top.sellerId } });
    const item = await db().item.findFirst({ where: { sellerId: seller.id }, select: { id: true } });
    expect(item, 'the seller has an item').toBeTruthy();
    // The API's own query: newest first.
    const reviews = await db().review.findMany({ where: { sellerId: seller.id }, orderBy: { createdAt: 'desc' }, include: { reviewer: { select: { fullName: true } } } });
    const avg = reviews.reduce((s: number, r: any) => s + r.rating, 0) / reviews.length;

    await open(page, `?live=seller&item=${item.id}`);
    const cell = page.locator('[data-live-seller]');
    await expect(cell).toHaveAttribute('data-live-seller', 'ready', { timeout: 15_000 });
    const line = cell.locator('[data-live-person]');
    await expect(line.locator('.person-line-name')).toHaveText(seller.fullName);
    await expect(line.locator('.avatar')).toHaveText(await page.evaluate((n) => (window as any).__avatarInitials(n), seller.fullName));
    await expect(cell.locator('[data-live-detail]')).toHaveText(`${avg.toFixed(1)} ★ · ${reviews.length} ${reviews.length === 1 ? 'review' : 'reviews'}`);

    const first = reviews.slice(0, 3).map((r: any) => r.reviewer.fullName);
    const rest = reviews.length - first.length;
    const parts = rest > 0 ? [...first, `${rest} ${rest === 1 ? 'other' : 'others'}`] : first;
    const named = parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}` : parts[0];
    await expect(cell.locator('[data-live-stack]')).toHaveAttribute('aria-label', `Reviewed by ${named}`);
    await expect(cell.locator('[data-live-stack] .avatar:not(.avatar-more)')).toHaveCount(first.length);
  });
});
