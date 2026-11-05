import type { Page } from '@playwright/test';
import { expect, test } from '../_works';

/**
 * motion/toast-motion works check (design/references/motion/toast-motion/NOTES.md). The live cell (?live=stack) has the
 * real Toaster. 1 leave: closing the middle of three removes it from the toasts at once while a leaving copy runs toast-out
 * (180 ms), aria-hidden and inert, then goes; 2 reflow: the toast below slides up (a 200 ms transform animation), the one
 * above does not; 3 arrive stays the gated toast-in; 4 auto-dismiss leaves the same way; 5 reduced motion: no copy, no
 * reflow.
 */

test.describe.configure({ mode: 'serial', timeout: 120_000 });

async function motionOn(page: Page) {
  await page.addInitScript(() => {
    const strip = () => document.documentElement?.removeAttribute('data-qa-mode');
    new MutationObserver(strip).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-qa-mode'] });
    strip();
  });
}
const region = (page: Page) => page.locator('[data-toaster]');
const live = (page: Page) => region(page).locator('li[data-toast]');
const leaving = (page: Page) => region(page).locator('li[data-toast-leaving]');

async function threeUp(page: Page) {
  await page.goto('/harness/motion/toast-motion?live=stack', { waitUntil: 'load', timeout: 60_000 });
  await page.locator('[data-live-stack]').waitFor();
  for (const k of ['a', 'b', 'c']) await page.locator(`[data-show="${k}"]`).click();
  await expect(live(page)).toHaveCount(3);
  await page.waitForTimeout(400); // arrivals done
}

test.describe('toast motion', () => {
  test('arrive, leave, reflow', async ({ page }) => {
    await motionOn(page);
    await page.goto('/harness/motion/toast-motion?live=stack', { waitUntil: 'load', timeout: 60_000 });
    await page.locator('[data-live-stack]').waitFor();
    await page.locator('[data-show="a"]').click();
    expect(await live(page).first().evaluate((li) => li.getAnimations().map((a) => (a as CSSAnimation).animationName))).toContain('toast-in');
    await page.locator('[data-show="b"]').click();
    await page.locator('[data-show="c"]').click();
    await expect(live(page)).toHaveCount(3);
    await page.waitForTimeout(400);

    const titles = await live(page).locator('.toast-title').allInnerTexts();
    const before = await live(page).evaluateAll((lis) => lis.map((li) => ({ id: li.getAttribute('data-toast'), top: Math.round(li.getBoundingClientRect().top) })));
    const middle = live(page).nth(1);
    await middle.locator('[data-toast-close]').click();
    expect(titles).toEqual(['Saved', 'Removed from Saved', 'Top-up sent for approval']);

    // the store dropped it at once; a leaving copy runs for 180 ms
    await expect(live(page)).toHaveCount(2);
    await expect(leaving(page)).toHaveCount(1);
    const copy = leaving(page).first();
    await expect(copy).toHaveAttribute('aria-hidden', 'true');
    expect(await copy.evaluate((li) => li.hasAttribute('inert'))).toBe(true);
    expect(await copy.locator('.toast-title').innerText()).toBe(titles[1]);
    expect(await copy.evaluate((li) => li.getAnimations().map((a) => `${(a as CSSAnimation).animationName}:${(a.effect as KeyframeEffect).getTiming().duration}`))).toEqual(['toast-out:180']);
    await expect(leaving(page)).toHaveCount(0, { timeout: 1_000 });

    // every toast whose place changed slid there (a 200 ms transform animation); one whose place did not, did not
    const after = await live(page).evaluateAll((lis) =>
      lis.map((li) => ({ id: li.getAttribute('data-toast'), top: Math.round(li.getBoundingClientRect().top), slid: li.getAnimations().some((a) => !(a as CSSAnimation).animationName && (a.effect as KeyframeEffect).getTiming().duration === 200) })),
    );
    for (const t of after) {
      const was = before.find((b) => b.id === t.id)!;
      expect(t.slid, `${t.id} moved ${was.top} → ${t.top}`).toBe(Math.abs(was.top - t.top) > 1);
    }
    expect(after.some((t) => t.slid)).toBe(true);
  });

  test('auto-dismiss leaves the same way', async ({ page }) => {
    await motionOn(page);
    await page.goto('/harness/motion/toast-motion?live=stack', { waitUntil: 'load', timeout: 60_000 });
    await page.locator('[data-live-stack]').waitFor();
    await page.locator('[data-show="short"]').click();
    await expect(live(page)).toHaveCount(1);
    await expect(leaving(page)).toHaveCount(1, { timeout: 3_000 });
    await expect(live(page)).toHaveCount(0);
    await expect(leaving(page)).toHaveCount(0, { timeout: 1_000 });
  });

  test('reduced motion: gone at once, nothing slides', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await motionOn(page);
    await threeUp(page);
    await live(page).nth(1).locator('[data-toast-close]').click();
    await expect(live(page)).toHaveCount(2);
    expect(await leaving(page).count()).toBe(0);
    const moving = await live(page).evaluateAll((lis) => lis.some((li) => li.getAnimations().some((a) => !(a as CSSAnimation).animationName)));
    expect(moving).toBe(false);
  });
});
