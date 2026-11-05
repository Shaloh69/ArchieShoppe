import type { Page } from '@playwright/test';
import { expect, test } from '../_works';

/**
 * motion/list-entrance works check (design/references/motion/list-entrance/NOTES.md). The live cell
 * (?live=browse&search=<unique>&limit=1) loads two real listed items from the API one page at a time through Stagger
 * (the local DB has two free locker slots, so two items). 1 enter: the first page's card enters at 0 ms, a 220 ms
 * le-enter; 2 append: "Show more" (the API's page 2) adds the second, which alone animates, from 0 ms, the first does not
 * move again; 3 relayout: rows re-enter both from 0 and 45 ms in order; 4 the fixed list of 12 staggers 0..315 ms and
 * caps at the 8th; 5 reduced motion: no animation.
 */

test.describe.configure({ mode: 'serial', timeout: 180_000 });

/** The shop is served in QA mode (html[data-qa-mode="1"] freezes motion): strip it from the first frame. */
async function motionOn(page: Page) {
  await page.addInitScript(() => {
    const strip = () => document.documentElement?.removeAttribute('data-qa-mode');
    new MutationObserver(strip).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-qa-mode'] });
    strip();
  });
}

const items = (page: Page, list = '[data-live-list]') => page.locator(`${list} .stagger-item`);
const styleOf = (page: Page, list?: string) =>
  items(page, list).evaluateAll((els) => els.map((e) => ({ id: e.getAttribute('data-stagger-item'), slot: e.getAttribute('data-stagger-slot'), delay: getComputedStyle(e).animationDelay, name: getComputedStyle(e).animationName, duration: getComputedStyle(e).animationDuration })));
const running = (page: Page) =>
  items(page).evaluateAll((els) => els.map((e) => e.getAnimations().some((a) => (a as CSSAnimation).animationName === 'le-enter' && a.playState !== 'finished')));

test.describe('list entrance', () => {
  test('enter, append, relayout against the real paged API', async ({ page, seller, world }) => {
    const tag = `LE${Date.now().toString(36)}`;
    for (const n of [1, 2]) await world.listItem(seller, { title: `${tag} item ${n}` });
    await motionOn(page);
    await page.goto(`/harness/motion/list-entrance?live=browse&search=${tag}&limit=1`, { waitUntil: 'load', timeout: 60_000 });
    await expect(page.locator('[data-live-browse="1"]')).toBeVisible({ timeout: 30_000 });

    // 1 enter
    const one = await styleOf(page);
    expect(one).toEqual([expect.objectContaining({ slot: '0', delay: '0s', name: 'le-enter', duration: '0.22s' })]);
    await page.waitForTimeout(500);
    expect(await running(page)).toEqual([false]);

    // 2 append: only the new item animates, from 0; the first does not move again
    await page.locator('[data-show-more]').click();
    await expect(page.locator('[data-live-browse="2"]')).toBeVisible({ timeout: 15_000 });
    const two = await styleOf(page);
    expect(two[0].id).toBe(one[0].id);
    expect(two[1]).toEqual(expect.objectContaining({ slot: '0', delay: '0s', name: 'le-enter' }));
    expect(await running(page)).toEqual([false, true]);
    await expect(page.locator('[data-show-more]')).toHaveCount(0); // the API has no page 3 for this search

    // 3 relayout: rows re-enter both from 0, in order
    await page.waitForTimeout(400);
    await page.locator('[data-layout-switch] input[value="row"]').check({ force: true });
    await expect(page.locator('[data-live-list]')).toHaveAttribute('data-stagger', 'row');
    const rows = await styleOf(page);
    expect(rows.map((r) => [r.slot, r.delay])).toEqual([['0', '0s'], ['1', '0.045s']]);
    expect(await running(page)).toEqual([true, true]);
    await expect(page.locator('[data-live-list] .item-card[data-layout="row"]')).toHaveCount(2);
  });

  test('the fixed list of 12 staggers 0..315 ms and caps at the 8th', async ({ page }) => {
    await motionOn(page);
    await page.goto('/harness/motion/list-entrance', { waitUntil: 'load', timeout: 60_000 });
    await items(page, '[data-fixed-list]').first().waitFor();
    const all = await styleOf(page, '[data-fixed-list]');
    expect(all.map((x) => Number(x.slot))).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 7, 7, 7, 7]);
    expect(all.map((x) => x.delay)).toEqual(['0s', '0.045s', '0.09s', '0.135s', '0.18s', '0.225s', '0.27s', '0.315s', '0.315s', '0.315s', '0.315s', '0.315s']);
  });

  test('reduced motion: nothing animates', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await motionOn(page);
    await page.goto('/harness/motion/list-entrance', { waitUntil: 'load', timeout: 60_000 });
    await items(page, '[data-fixed-list]').first().waitFor();
    expect(new Set((await styleOf(page, '[data-fixed-list]')).map((x) => x.name))).toEqual(new Set(['none']));
  });
});
