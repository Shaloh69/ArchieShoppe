import { expect, test } from '../_works';

/**
 * pages/shop-error works check, against the preview (design/references/pages/shop-error/NOTES.md).
 * 1 a runtime error shows one sentence and a reference, and keeps the raw message inside a closed Details; 2 the stale-bundle view
 * offers Reload and no Go home; 3 Try again is a real button (busy once pressed).
 */

const VIEW = (v: string) => `${process.env.ERROR_PATH ?? '/harness/pages/shop-error'}?view=${v}`;

test.describe('error', () => {
  test('a runtime error: a sentence, a reference, the message inside Details', async ({ page }) => {
    await page.goto(VIEW('error'), { waitUntil: 'load', timeout: 60_000 });
    await expect(page.locator('[data-oops="error"]')).toBeVisible();
    await expect(page.locator('[data-oops-ref]')).toHaveAttribute('data-oops-ref', '3817264509');
    const details = page.locator('.oops-details');
    expect(await details.evaluate((d) => (d as HTMLDetailsElement).open)).toBe(false);
    await details.locator('summary').click();
    await expect(page.locator('[data-oops-message]')).toContainText('Cannot read properties');
    expect(await page.locator('main').innerText()).not.toMatch(/stack|at Object/i);
  });

  test('the stale-bundle view offers Reload and no Go home', async ({ page }) => {
    await page.addInitScript(() => sessionStorage.setItem('chunk_reload', '1'));
    await page.goto(VIEW('update'), { waitUntil: 'load', timeout: 60_000 });
    await expect(page.locator('[data-oops="update"]')).toBeVisible();
    await expect(page.locator('[data-oops-retry]')).toHaveText('Reload page');
    await expect(page.locator('[data-oops-home]')).toHaveCount(0);
  });

  test('Try again is a button and goes busy', async ({ page }) => {
    await page.goto(VIEW('error'), { waitUntil: 'load', timeout: 60_000 });
    const retry = page.locator('[data-oops-retry]');
    await expect(retry).toBeEnabled();
    await retry.click();
    await expect(retry).toHaveAttribute('aria-busy', 'true');
  });
});
