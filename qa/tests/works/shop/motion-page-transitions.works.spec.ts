import type { Page } from '@playwright/test';
import { expect, test } from '../_works';

/**
 * motion/page-transitions works check (design/references/motion/page-transitions/NOTES.md). The live cell
 * (?live=routes&path=<route>) wraps a stand-in page in the real PageTransition; its links are real app-router links.
 * 1 top level → top level: fade-through, one pt-fade of 210 ms; 2 into a child: forward (pt-forward), back: back
 * (pt-back); 3 a search-only change: none, the same element, no animation; 4 after each route change the heading has
 * focus and the window is at the top; 5 reduced motion: none everywhere, focus and scroll still move; 6 first draw: none.
 */

test.describe.configure({ mode: 'serial', timeout: 120_000 });

const page_ = (page: Page) => page.locator('[data-transition-root] > [data-transition]');

async function open(page: Page, motion = true) {
  await page.goto('/harness/motion/page-transitions?live=routes&path=%2Fbrowse', { waitUntil: 'load', timeout: 60_000 });
  await expect(page.locator('[data-stand-in="/browse"]')).toBeVisible({ timeout: 30_000 });
  if (motion) await page.evaluate(() => document.documentElement.removeAttribute('data-qa-mode'));
}

/** The animation on the page element right after it mounts: name and duration. */
const anim = (page: Page) =>
  page_(page).evaluate((e) => e.getAnimations().map((a) => `${(a as CSSAnimation).animationName}:${(a.effect as KeyframeEffect).getTiming().duration}`));

async function go(page: Page, path: string) {
  await page.evaluate(() => window.scrollTo(0, 600));
  await page.locator(`[data-route-link="${path}"]`).click();
  await expect(page.locator(`[data-stand-in="${path}"]`)).toBeVisible({ timeout: 15_000 });
}

test.describe('page transitions', () => {
  test('first draw: none', async ({ page }) => {
    await open(page);
    await expect(page_(page)).toHaveAttribute('data-transition', 'none');
  });

  test('top level → top level fades through; into a child forward; back to the parent back', async ({ page }) => {
    await open(page);
    await go(page, '/saved');
    await expect(page_(page)).toHaveAttribute('data-transition', 'fade-through');
    expect(await anim(page)).toEqual(['pt-fade:210']);

    await go(page, '/browse');
    await expect(page_(page)).toHaveAttribute('data-transition', 'fade-through');
    await go(page, '/browse/item');
    await expect(page_(page)).toHaveAttribute('data-transition', 'forward');
    expect(await anim(page)).toEqual(['pt-forward:240']);

    await page.goBack();
    await expect(page.locator('[data-stand-in="/browse"]')).toBeVisible({ timeout: 15_000 });
    await expect(page_(page)).toHaveAttribute('data-transition', 'back');
    expect(await anim(page)).toEqual(['pt-back:240']);
  });

  test('a search-only change does not move or re-mount the page', async ({ page }) => {
    await open(page);
    await page.evaluate(() => ((document.querySelector('[data-transition-root] > [data-transition]') as any).__mark = 'same'));
    await page.locator('[data-route-link="/browse?sort=price"]').click();
    await expect(page.locator('[data-stand-in="/browse?sort=price"]')).toBeVisible({ timeout: 15_000 });
    await expect(page_(page)).toHaveAttribute('data-transition', 'none');
    expect(await page_(page).evaluate((e) => (e as any).__mark)).toBe('same'); // not re-mounted
    expect(await anim(page)).toEqual([]);
  });

  test('every route change puts focus on the heading and the window at the top', async ({ page }) => {
    await open(page);
    for (const p of ['/saved', '/browse/item']) {
      await go(page, p);
      await expect(page.getByRole('heading', { level: 1, name: p })).toBeFocused();
      await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
    }
  });

  test('reduced motion: no transition anywhere; focus and scroll still move', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await open(page);
    await go(page, '/saved');
    await expect(page_(page)).toHaveAttribute('data-transition', 'none');
    expect(await anim(page)).toEqual([]);
    await expect(page.getByRole('heading', { level: 1, name: '/saved' })).toBeFocused();
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  });
});
